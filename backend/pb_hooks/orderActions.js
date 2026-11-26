const {
  checkFields,
  findOne,
  findOwnedOrder,
  idPattern,
  insert,
  matches,
  positiveCount,
} = require(__hooks + "/request.js");

const steps = ["received", "preparing", "on_the_way", "delivered"];
const demoCourier = "Nour (demo)";

function advanceDelivery(app, order, now) {
  const status = order.getString("status");
  if (status === "cancelled" || status === "delivered") return;

  const created = Date.parse(order.getString("created").replace(" ", "T"));
  if (!Number.isFinite(created)) return;
  const age = now - created;
  let nextStep = 0;
  if (age >= 15000) nextStep = 1;
  if (age >= 21000) nextStep = 2;
  if (age >= 27000) nextStep = 3;

  const nextStatus = steps[Math.max(nextStep, steps.indexOf(status))];
  const courier = order.getString("courier_name") || demoCourier;
  if (nextStatus === status && courier === order.getString("courier_name"))
    return;
  order.set("status", nextStatus);
  order.set("courier_name", courier);
  if (nextStatus === "delivered")
    order.set("delivered_at", new Date(now).toISOString());
  app.save(order);
}

function syncDelivery(app, user, body) {
  checkFields(body, ["orderId"]);
  const { orderId } = body;
  if (orderId !== "" && !matches(orderId, idPattern)) {
    throw new BadRequestError("Choose a valid order.");
  }
  let result = {};
  app.runInTransaction((tx) => {
    const now = Date.now();
    if (orderId) {
      const order = findOwnedOrder(tx, user, orderId);
      advanceDelivery(tx, order, now);
      result = {
        orderId: order.id,
        status: order.getString("status"),
        courierName: order.getString("courier_name"),
        deliveredAt: order.getString("delivered_at"),
      };
      return;
    }
    const pending = tx.findRecordsByFilter(
      "orders",
      "user = {:user} && (status = 'received' || status = 'preparing' || status = 'on_the_way')",
      "",
      0,
      0,
      { user }
    );
    for (const order of pending) advanceDelivery(tx, order, now);
  });
  return result;
}

function rateOrder(app, user, orderId, body) {
  checkFields(
    body,
    body?.comment === undefined ? ["stars"] : ["stars", "comment"]
  );
  const { stars, comment = "" } = body;
  if (!positiveCount(stars, 5))
    throw new BadRequestError("Choose a whole rating from 1 to 5 stars.");
  if (typeof comment !== "string" || Array.from(comment).length > 1000) {
    throw new BadRequestError("Enter a comment of up to 1,000 characters.");
  }
  const text = comment.trim();
  let result;
  app.runInTransaction((tx) => {
    const order = findOwnedOrder(tx, user, orderId);
    if (order.getString("status") !== "delivered") {
      throw new BadRequestError(
        "You can rate the order once it has been delivered."
      );
    }
    const prior = findOne(tx, "ratings", "order = {:orderId}", { orderId });
    if (
      prior &&
      (prior.getInt("stars") !== stars || prior.getString("comment") !== text)
    ) {
      throw new BadRequestError("This order already has a rating.");
    }
    const rating =
      prior ||
      insert(tx, "ratings", { order: orderId, user, stars, comment: text });
    result = { id: rating.id, stars, comment: text };
  });
  return result;
}

module.exports = { syncDelivery, rateOrder };
