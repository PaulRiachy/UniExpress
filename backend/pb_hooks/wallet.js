const { checkFields, matches, requestPattern, findOne, insert } = require(
  __hooks + "/request.js"
);
const topUpAmounts = [500, 1000, 2000];
const topUpBalanceLimit = 10000;
const descriptions = {
  demo_topup: "Demo wallet top-up",
  payment: "Campus order payment",
  refund: "Cancelled campus order refund",
};

function findWallet(app, user) {
  return findOne(app, "wallets", "user = {:user}", { user });
}

function recordChange(
  app,
  wallet,
  user,
  kind,
  amount,
  order = "",
  requestId = ""
) {
  const balance =
    wallet.getInt("balance_cents") + (kind === "payment" ? -amount : amount);
  wallet.set("balance_cents", balance);
  app.save(wallet);
  insert(app, "wallet_transactions", {
    user,
    wallet: wallet.id,
    order,
    kind,
    amount_cents: amount,
    balance_after_cents: balance,
    description: descriptions[kind],
    request_id: requestId,
  });
  return balance;
}

function topUp(app, user, body) {
  checkFields(body, ["amountCents", "requestId"]);
  const { amountCents, requestId } = body;
  if (
    !topUpAmounts.includes(amountCents) ||
    !matches(requestId, requestPattern)
  ) {
    throw new BadRequestError("Choose a demo top-up of $5, $10, or $20.");
  }
  let result;
  app.runInTransaction((tx) => {
    let wallet = findWallet(tx, user);
    const prior = findOne(
      tx,
      "wallet_transactions",
      "user = {:user} && kind = 'demo_topup' && request_id = {:requestId}",
      { user, requestId }
    );
    if (prior) {
      if (prior.getInt("amount_cents") !== amountCents) {
        throw new BadRequestError(
          "That top-up request was already used for a different amount."
        );
      }
      result = { balanceCents: wallet.getInt("balance_cents") };
      return;
    }
    if (
      (wallet?.getInt("balance_cents") ?? 0) + amountCents >
      topUpBalanceLimit
    ) {
      throw new BadRequestError(
        "A demo top-up cannot take your balance above $100."
      );
    }
    wallet = wallet || insert(tx, "wallets", { user, balance_cents: 0 });
    result = {
      balanceCents: recordChange(
        tx,
        wallet,
        user,
        "demo_topup",
        amountCents,
        "",
        requestId
      ),
    };
  });
  return result;
}

module.exports = { findWallet, recordChange, topUp };
