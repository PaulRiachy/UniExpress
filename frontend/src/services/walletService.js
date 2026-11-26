import pocketbase from "./pocketbase.js";
import { getCurrentUser } from "./authService.js";
import { serviceRequest } from "./serviceRequest.js";

function requireUser() {
  const user = getCurrentUser();
  if (!user || !pocketbase) throw new Error("Please sign in again.");
  return user;
}

export async function getBalance() {
  const user = requireUser();
  const result = await serviceRequest((options) =>
    pocketbase.collection("wallets").getList(1, 1, {
      ...options,
      filter: pocketbase.filter("user = {:userId}", { userId: user.id }),
      fields: "id,user,balance_cents",
    })
  );
  if (getCurrentUser()?.id !== user.id)
    throw new Error("Please sign in again.");
  const wallet = result.items[0];
  if (!wallet) return null;
  if (
    wallet.user !== user.id ||
    !Number.isSafeInteger(wallet.balance_cents) ||
    wallet.balance_cents < 0
  ) {
    throw new Error("Wallet balance is unavailable. Please try again.");
  }
  return wallet.balance_cents;
}

export function getWalletTransactions() {
  requireUser();
  return serviceRequest((options) =>
    pocketbase.collection("wallet_transactions").getList(1, 20, {
      ...options,
      sort: "-created,-id",
      expand: "order.store",
    })
  );
}

export function demoTopUp(amountCents, requestId) {
  requireUser();
  return serviceRequest(
    (options) =>
      pocketbase.send("/api/uniexpress/wallet/demo-topup", {
        ...options,
        method: "POST",
        body: { amountCents, requestId },
      }),
    { trustedMessage: true }
  );
}
