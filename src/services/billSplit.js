/**
 * Proportionally splits taxes/fees and coupon discounts across group members
 * by each member's cart percentage, reconciling any ₹1 rounding difference on the host.
 */
export function calculateBillSplit({
  members = [],
  totalTaxesAndFees = 0,
  totalCouponDiscount = 0,
  hostUid = "",
  hostUpiId = "",
}) {
  const taxes = Math.max(0, Number(totalTaxesAndFees) || 0);
  const discount = Math.max(0, Number(totalCouponDiscount) || 0);

  const normalizedMembers = members.map((m) => ({
    uid: m.uid,
    name: m.name || "Member",
    role: m.role || (m.uid === hostUid ? "creator" : "member"),
    cart: Math.max(0, Number(m.amount) || 0),
  }));

  const totalCart = normalizedMembers.reduce((sum, m) => sum + m.cart, 0);
  const grandTotal = Math.max(0, Math.round(totalCart + taxes - discount));

  const items = normalizedMembers.map((m) => {
    const isHost = m.role === "creator" || m.uid === hostUid;
    const shareRatio =
      totalCart > 0
        ? m.cart / totalCart
        : normalizedMembers.length > 0
        ? 1 / normalizedMembers.length
        : 0;
    const sharePercent = Math.round(shareRatio * 100);
    const taxShare = Math.round(taxes * shareRatio);
    const discountShare = Math.round(discount * shareRatio);
    const rawPayable = Math.max(
      0,
      m.cart + taxes * shareRatio - discount * shareRatio
    );
    const finalPayable = Math.max(0, Math.round(rawPayable));

    return {
      ...m,
      isHost,
      shareRatio,
      sharePercent,
      taxShare,
      discountShare,
      finalPayable,
      paid: isHost ? true : false,
    };
  });

  // Reconcile any ₹1 rounding difference onto the host's share
  if (items.length > 0) {
    const sumRounded = items.reduce((sum, it) => sum + it.finalPayable, 0);
    const diff = grandTotal - sumRounded;
    if (diff !== 0) {
      const hostIndex = items.findIndex((it) => it.isHost);
      const targetIndex = hostIndex >= 0 ? hostIndex : 0;
      items[targetIndex].finalPayable = Math.max(
        0,
        items[targetIndex].finalPayable + diff
      );
    }
  }

  return {
    splitId: `${Date.now()}`,
    hostUpiId: (hostUpiId || "").trim(),
    totalCart: Math.round(totalCart),
    taxes: Math.round(taxes),
    discount: Math.round(discount),
    grandTotal,
    items,
  };
}

export function formatBillSplitMessage(split, isUpdated = false) {
  const title = isUpdated ? "Updated Bill Split" : "Bill Split";
  const hostItem = split.items.find((it) => it.isHost) || split.items[0];
  const otherItems = split.items.filter((it) => it !== hostItem);

  const lines = [
    title,
    `Cart Total: ₹${split.totalCart} | + Taxes & Fees: ₹${split.taxes} | - Coupon: ₹${split.discount}`,
    `Grand Total: ₹${split.grandTotal}`,
    "",
  ];

  if (hostItem) {
    lines.push(`${hostItem.name} (Host): ₹${hostItem.finalPayable}`);
  }

  if (otherItems.length > 0) {
    lines.push("");
    lines.push("Amount to Pay Host:");
    for (const m of otherItems) {
      lines.push(
        `${m.name} → Pay Host ₹${m.finalPayable} (Cart ₹${m.cart} + ₹${m.taxShare} fees - ₹${m.discountShare} coupon · ${m.sharePercent}%)`
      );
    }
  }

  return lines.join("\n");
}
