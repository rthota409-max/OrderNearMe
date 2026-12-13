export const RATING_REASON_CHIPS = [
  "Late payment",
  "Delayed response",
  "No-show",
  "Communication issue",
];

/**
 * Validates a user's post-group rating submission.
 * @param {object} params
 * @param {string} params.fromUserId
 * @param {boolean} params.isHost
 * @param {string} params.hostUid
 * @param {Record<string, { stars: number, reason?: string }>} params.ratingsByUser
 */
export function validateRatingsSubmission({
  fromUserId,
  isHost,
  hostUid,
  ratingsByUser = {},
}) {
  const entries = [];

  for (const [toUserId, value] of Object.entries(ratingsByUser)) {
    if (!value || !value.stars) continue;

    if (toUserId === fromUserId) {
      return {
        valid: false,
        error: "You cannot rate yourself.",
        entries: [],
      };
    }

    const stars = Number(value.stars);
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
      return {
        valid: false,
        error: "Ratings must be between 1 and 5 stars.",
        entries: [],
      };
    }

    const reason = (value.reason || "").trim();
    if (stars < 5 && reason.length === 0) {
      return {
        valid: false,
        error: "Please provide a reason for any rating below 5★.",
        entries: [],
      };
    }

    entries.push({
      toUserId,
      stars,
      reason: reason.slice(0, 240),
    });
  }

  if (!isHost) {
    const ratedHost = entries.some((e) => e.toUserId === hostUid);
    if (!ratedHost) {
      return {
        valid: false,
        error: "Please rate the Host before submitting.",
        entries: [],
      };
    }
  }

  return {
    valid: true,
    error: null,
    entries,
  };
}
