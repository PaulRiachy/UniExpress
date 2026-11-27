import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect, usePreventRemove } from "@react-navigation/native";
import { FlatList, Keyboard, Text, View } from "react-native";

import FormScreen, { Action } from "../../components/common/FormScreen";
import { createThemedStyles } from "../../hooks/useThemedStyles";
import useCart from "../../hooks/useCart";
import { getStoreById } from "../../services/catalogService";
import {
  getBuildings,
  getDeliverySlots,
  getSavedLocations,
} from "../../services/deliveryService";
import { checkout } from "../../services/orderService";
import { getPricingPolicy } from "../../services/pricingService";
import { getBalance } from "../../services/walletService";
import { getStoreStatus } from "../../utils/campusTime";
import { formatProductOptions } from "../../utils/catalog";
import {
  checkoutItems,
  getDeliveryDates,
  getDeliveryFee,
} from "../../utils/checkout";
import { formatCurrency } from "../../utils/formatters";

const payments = { Wallet: "wallet", Cash: "cash" };
const emptySavedLocations = { records: [], error: "" };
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
  const { styles } = useStyles();
  const { items, subtotalCents, clearCart, checkoutRequestId } = useCart();
  const storeId = items[0]?.storeId;
  const [data, setData] = useState(null);
  const [savedLocations, setSavedLocations] = useState(emptySavedLocations);
  const [loadError, setLoadError] = useState("");
  const [reload, setReload] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const [values, setValues] = useState({ room: "", payment: "Cash" });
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
      setSavedLocations(emptySavedLocations);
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
      Promise.resolve()
        .then(getSavedLocations)
        .then((records) => {
          if (active) setSavedLocations({ records, error: "" });
        })
        .catch(() => {
          if (active) {
            setSavedLocations({
              records: [],
              error:
                "Could not load saved locations. Choose a building and enter a room below.",
            });
          }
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
  const locationOptions = savedLocations.records.flatMap((location) => {
    const savedBuilding = data?.buildings.find(
      (entry) => entry.id === location.building
    );
    const room = location.room?.trim();
    if (
      !savedBuilding ||
      !room ||
      Array.from(room).length > 32 ||
      /[\x00-\x1f\x7f]/.test(room)
    ) {
      return [];
    }
    return [
      {
        value: location.id,
        label: `${location.label} · ${savedBuilding.code} · Room ${room}`,
        building: buildingLabel(savedBuilding),
        room,
      },
    ];
  });
  const selectedLocation = locationOptions.find(
    (location) =>
      location.value === values.savedLocation &&
      location.building === values.building &&
      location.room === values.room
  );
  const fee = data ? getDeliveryFee(subtotalCents, data.policy) : 0;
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
  if (locationOptions.length || savedLocations.error) {
    form.unshift({
      key: "savedLocation",
      label: "Saved location (optional)",
      dropdown: true,
      options: locationOptions,
    });
  }
  const selection = {
    ...values,
    savedLocation: selectedLocation?.value,
    date: date?.label,
    slot: slot && slotLabel(slot),
  };

  const changeField = (key, value) => {
    setError("");
    if (key === "savedLocation") {
      const location = locationOptions.find((entry) => entry.value === value);
      if (location) {
        setValues((old) => ({
          ...old,
          savedLocation: location.value,
          building: location.building,
          room: location.room,
        }));
      }
      return;
    }
    setValues((old) => ({
      ...old,
      [key]: value,
      ...(key === "date" ? { slot: "" } : {}),
      ...(key === "building" || key === "room" ? { savedLocation: "" } : {}),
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
      fieldErrors={{ savedLocation: savedLocations.error }}
      error={error}
      busy={submitting || Boolean(retryInput)}
    >
      {data && (
        <View style={styles.summary}>
          <Text style={styles.store}>{data.store.name}</Text>
          <FlatList
            data={items}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
            contentContainerStyle={styles.items}
            renderItem={({ item }) => {
              const choices = formatProductOptions(item.options);
              return (
                <View>
                  <Text style={styles.itemName}>
                    {item.quantity} × {item.name}
                  </Text>
                  {!!choices && <Text style={styles.detail}>{choices}</Text>}
                </View>
              );
            }}
          />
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

const useStyles = createThemedStyles((colors) => ({
  summary: {
    backgroundColor: colors.pale,
    borderRadius: 12,
    padding: 16,
    gap: 6,
  },
  store: { color: colors.text, fontSize: 16, fontWeight: "700" },
  items: { gap: 6, marginVertical: 6 },
  itemName: { color: colors.text, fontWeight: "600" },
  detail: { color: colors.muted, lineHeight: 20 },
  total: { color: colors.primary, fontSize: 20, fontWeight: "700" },
  error: { color: colors.error, lineHeight: 20 },
}));
