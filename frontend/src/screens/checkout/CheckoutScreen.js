import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect, usePreventRemove } from "@react-navigation/native";
import { Keyboard, StyleSheet, Text, View } from "react-native";

import FormScreen, { Action } from "../../components/common/FormScreen";
import { colors } from "../../constants/theme";
import useCart from "../../hooks/useCart";
import { getStoreById } from "../../services/catalogService";
import { getBuildings, getDeliverySlots } from "../../services/deliveryService";
import { checkout } from "../../services/orderService";
import { getPricingPolicy } from "../../services/pricingService";
import { getBalance } from "../../services/walletService";
import { getStoreStatus } from "../../utils/campusTime";
import { checkoutItems, getDeliveryDates } from "../../utils/checkout";
import { formatCurrency } from "../../utils/formatters";

const payments = { Wallet: "wallet", "Simulated cash": "cash" };
const fields = [
  { key: "building", label: "Building", dropdown: true },
  { key: "room", label: "Room number", maxLength: 32 },
  { key: "date", label: "Delivery date", dropdown: true },
  { key: "slot", label: "Class break", dropdown: true },
  {
    key: "payment",
    label: "Payment method",
    options: Object.keys(payments),
    dropdown: true,
  },
];
const buildingLabel = (building) => `${building.code} · ${building.name}`;
const slotLabel = (slot) => {
  const range = `${slot.start_time}–${slot.end_time}`;
  return slot.label === `${slot.start_time}-${slot.end_time}`
    ? range
    : `${slot.label} · ${range}`;
};

const CheckoutScreen = ({ navigation }) => {
  const { items, subtotalCents, clearCart, checkoutRequestId } = useCart();
  const storeId = items[0]?.storeId;
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [reload, setReload] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const [values, setValues] = useState({ room: "", payment: "Simulated cash" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [retryInput, setRetryInput] = useState(null);
  const [placedOrderId, setPlacedOrderId] = useState("");
  const requestInFlight = useRef(false);

  usePreventRemove(submitting, () => {});

  useFocusEffect(
    useCallback(() => {
      if (!storeId) return;
      let active = true;
      setData(null);
      setLoadError("");
      setNow(new Date());
      const timer = setInterval(() => setNow(new Date()), 10000);
      Promise.all([
        getStoreById(storeId),
        getBuildings(),
        getDeliverySlots(),
        getPricingPolicy(),
        getBalance()
          .then((balance) => balance ?? 0)
          .catch(() => null),
      ])
        .then(([store, buildings, slots, policy, balance]) => {
          if (active) setData({ store, buildings, slots, policy, balance });
        })
        .catch((cause) => {
          if (active) setLoadError(cause.message);
        });
      return () => {
        active = false;
        clearInterval(timer);
      };
    }, [storeId, reload])
  );

  useEffect(() => {
    if (placedOrderId && !submitting) {
      navigation.replace("OrderTracking", {
        orderId: placedOrderId,
        justPlaced: true,
      });
    }
  }, [navigation, placedOrderId, submitting]);

  const dates = data ? getDeliveryDates(data.store, data.slots, now) : [];
  const date = dates.find((entry) => entry.label === values.date);
  const slot = date?.slots.find((entry) => slotLabel(entry) === values.slot);
  const building = data?.buildings.find(
    (entry) => buildingLabel(entry) === values.building
  );
  const fee =
    data && subtotalCents < data.policy.free_delivery_threshold_cents
      ? data.policy.delivery_fee_cents
      : 0;
  const estimate = subtotalCents + fee;
  const underMinimum = data && subtotalCents < data.policy.minimum_order_cents;
  const storeStatus = data && getStoreStatus(data.store, now);
  const choices = {
    building: data?.buildings.map(buildingLabel) || [],
    date: dates.map((entry) => entry.label),
    slot: date ? data.slots.map(slotLabel) : [],
  };
  const unavailableSlots = date
    ? data.slots.filter((entry) => !date.slots.includes(entry)).map(slotLabel)
    : [];
  const form = fields.map((field) => ({
    ...field,
    options: choices[field.key] || field.options,
    disabledOptions: field.key === "slot" ? unavailableSlots : undefined,
  }));
  const selection = {
    ...values,
    date: date?.label,
    slot: slot && slotLabel(slot),
  };

  const changeField = (key, value) => {
    setError("");
    setValues((old) => ({
      ...old,
      [key]: value,
      ...(key === "date" ? { slot: "" } : {}),
    }));
  };

  const placeOrder = async () => {
    if (requestInFlight.current) return;
    let input = retryInput;
    if (!input) {
      const room = values.room.trim();
      if (!storeId || !building || !date || !slot || !room || underMinimum) {
        setError(
          "Choose a building and available class break, and enter a room number."
        );
        return;
      }
      const details = {
        storeId,
        items: checkoutItems(items),
        buildingId: building.id,
        room,
        slotId: slot.id,
        deliveryDate: date.date,
        paymentMethod: payments[values.payment],
      };
      input = { ...details, requestId: checkoutRequestId(details) };
    }
    Keyboard.dismiss();
    requestInFlight.current = true;
    setSubmitting(true);
    setError("");
    try {
      const order = await checkout(input);
      setPlacedOrderId(order.orderId);
      clearCart();
    } catch (cause) {
      const canRetry = cause.status === 0 || cause.status >= 500;
      setRetryInput(canRetry ? input : null);
      setError(
        canRetry
          ? `${cause.message} Retry to check the same order.`
          : cause.message
      );
    } finally {
      requestInFlight.current = false;
      setSubmitting(false);
    }
  };

  if (placedOrderId) return null;
  if (!storeId || (!data && !retryInput)) {
    return (
      <FormScreen title="Checkout" error={loadError}>
        {!storeId && <Text style={styles.detail}>Your cart is empty.</Text>}
        {storeId && !loadError && (
          <Text style={styles.detail}>Loading delivery options…</Text>
        )}
        {!!loadError && (
          <Action
            title="Retry"
            onPress={() => setReload((count) => count + 1)}
          />
        )}
      </FormScreen>
    );
  }

  return (
    <FormScreen
      title="Checkout"
      fields={form}
      values={selection}
      onChange={changeField}
      error={error}
      busy={submitting || Boolean(retryInput)}
    >
      {data && (
        <View style={styles.summary}>
          <Text style={styles.store}>{data.store.name}</Text>
          <Text style={styles.detail}>
            Subtotal {formatCurrency(subtotalCents)}
          </Text>
          <Text style={styles.detail}>Delivery {formatCurrency(fee)}</Text>
          <Text style={styles.total}>
            Estimated total {formatCurrency(estimate)}
          </Text>
          {underMinimum && (
            <Text style={styles.error}>
              Minimum subtotal {formatCurrency(data.policy.minimum_order_cents)}
              . Add items in your cart.
            </Text>
          )}
          {values.payment === "Wallet" && (
            <Text style={styles.detail}>
              Wallet balance{" "}
              {data.balance === null
                ? "unavailable"
                : formatCurrency(data.balance)}
            </Text>
          )}
        </View>
      )}
      {storeStatus && !storeStatus.isOpen && (
        <Text style={styles.error}>{storeStatus.message}</Text>
      )}
      {storeStatus?.isOpen && !dates.length && (
        <Text style={styles.error}>
          There are no eligible class breaks within the next seven days.
        </Text>
      )}
      {!!dates.length && (
        <Text style={styles.detail}>Class breaks shown in Beirut time.</Text>
      )}
      {values.payment === "Wallet" && !retryInput && (
        <Action
          title="Open wallet"
          variant="secondary"
          disabled={submitting}
          onPress={() => navigation.navigate("Wallet")}
        />
      )}
      <Action
        title={
          submitting
            ? "Placing order…"
            : retryInput
              ? "Retry order"
              : "Place order"
        }
        disabled={
          submitting ||
          (!retryInput &&
            (!date ||
              !slot ||
              !values.room.trim() ||
              !building ||
              underMinimum))
        }
        onPress={placeOrder}
      />
    </FormScreen>
  );
};

export default CheckoutScreen;

const styles = StyleSheet.create({
  summary: {
    backgroundColor: colors.pale,
    borderRadius: 12,
    padding: 16,
    gap: 6,
  },
  store: { color: colors.text, fontSize: 16, fontWeight: "700" },
  detail: { color: colors.muted, lineHeight: 20 },
  total: { color: colors.primary, fontSize: 20, fontWeight: "700" },
  error: { color: colors.error, lineHeight: 20 },
});
