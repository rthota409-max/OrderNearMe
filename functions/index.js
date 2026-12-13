const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const admin = require("firebase-admin");

admin.initializeApp();

/**
 * Triggered whenever a new notification document is created in `notifications/{notifId}`.
 * Dispatches real background/screen-off FCM push notifications to the recipient's saved tokens
 * and cleans up any expired/invalid tokens automatically.
 */
exports.sendPushOnNotification = onDocumentCreated(
  "notifications/{notifId}",
  async (event) => {
    const snap = event.data;
    if (!snap) return;

    const notif = snap.data() || {};
    const recipientId = notif.recipientId;
    if (!recipientId || notif.senderId === recipientId) return;

    const db = admin.firestore();
    const userRef = db.collection("users").doc(recipientId);
    const userSnap = await userRef.get();
    if (!userSnap.exists) return;

    const userData = userSnap.data() || {};
    if (userData.notificationsEnabled === false) return;

    const tokens = Array.isArray(userData.fcmTokens)
      ? userData.fcmTokens.filter((t) => typeof t === "string" && t.length > 0)
      : [];
    if (tokens.length === 0) return;

    const title = String(notif.title || "OrderNearMe");
    const body = String(notif.body || "");
    const deepLink = String(notif.deepLink || "/");
    const tag = String(notif.tag || event.params.notifId);

    const response = await admin.messaging().sendEachForMulticast({
      tokens,
      notification: {
        title,
        body,
      },
      data: {
        title,
        body,
        deepLink,
        tag,
        type: String(notif.type || "general"),
        requireInteraction: notif.requireInteraction ? "true" : "false",
      },
      android: {
        priority: notif.requireInteraction ? "high" : "normal",
        notification: {
          tag,
          clickAction: "FLUTTER_NOTIFICATION_CLICK",
        },
      },
      webpush: {
        headers: {
          Urgency: notif.requireInteraction ? "high" : "normal",
        },
        notification: {
          title,
          body,
          tag,
          icon: "/icons/icon-192.png",
          badge: "/icons/icon-192.png",
          requireInteraction: Boolean(notif.requireInteraction),
        },
        fcmOptions: {
          link: deepLink,
        },
      },
    });

    const invalidTokens = [];
    response.responses.forEach((res, idx) => {
      if (!res.success && res.error) {
        const code = res.error.code;
        if (
          code === "messaging/invalid-registration-token" ||
          code === "messaging/registration-token-not-registered"
        ) {
          invalidTokens.push(tokens[idx]);
        }
      }
    });

    if (invalidTokens.length > 0) {
      await userRef.update({
        fcmTokens: admin.firestore.FieldValue.arrayRemove(...invalidTokens),
      });
    }
  }
);
