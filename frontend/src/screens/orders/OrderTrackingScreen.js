import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect, useIsFocused } from "@react-navigation/native";
import { useHeaderHeight } from "@react-navigation/elements";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Action } from "../../components/common/FormScreen";
import OrderRating from "../../components/orders/OrderRating";
import { colors } from "../../constants/theme";
import {
  cancelOrder,
  getOrder,
  getOrderItems,
  getOrderRating,
  syncDelivery,
} from "../../services/orderService";
import { formatCampusDateTime, formatCurrency } from "../../utils/formatters";
import { deliverySteps, orderStatuses } from "../../utils/orders";

const OrderTrackingScreen = ({ route }) => {
  const { orderId, justPlaced } = route.params || {};
  const focused = useIsFocused();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const [order, setOrder] = useState(null);
  const [items, setItems] = useState([]);
  const [rating, setRating] = useState(null);
  const [loading, setLoading] = useState(Boolean(orderId));
  const [error, setError] = useState("");
  const [trackingError, setTrackingError] = useState("");
  const [reload, setReload] = useState(0);
  const [cancelling, setCancelling] = useState(false);
  const cancelInFlight = useRef(false);

  useFocusEffect(
    useCallback(() => {
      if (!orderId) return;
      let active = true;
      setLoading(true);
      setError("");
      setTrackingError("");
      async function load() {
        try {
          await syncDelivery(orderId);
          const [record, lines, savedRating] = await Promise.all([
            getOrder(orderId),
            getOrderItems(orderId),
            getOrderRating(orderId),
          ]);
          if (!active) return;
          setOrder(record);
          setItems(lines);
          setRating(savedRating);
        } catch (cause) {
          if (active) setError(cause.message);
        } finally {
          if (active) setLoading(false);
        }
      }
      load();
      return () => {
        active = false;
      };
    }, [orderId, reload])
  );

  const currentStep = deliverySteps.indexOf(order?.status);
  const tracking = currentStep >= 0 && currentStep < deliverySteps.length - 1;
  useEffect(() => {
    if (!focused || !orderId || !tracking || loading) return;
    let active = true;
    let checking = false;
    const timer = setInterval(async () => {
      if (checking || cancelInFlight.current) return;
      checking = true;
      try {
        const update = await syncDelivery(orderId);
        if (active && !cancelInFlight.current) {
          setOrder((current) => {
            if (current?.id !== orderId || current.status === "cancelled")
              return current;
            return {
              ...current,
              status: update.status,
              courier_name: update.courierName,
              delivered_at: update.deliveredAt,
            };
          });
          setTrackingError("");
        }
      } catch (cause) {
        if (active && !cancelInFlight.current) setTrackingError(cause.message);
      } finally {
        checking = false;
      }
    }, 3000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [focused, loading, orderId, tracking]);

  const cancel = async () => {
    if (cancelInFlight.current) return;
    cancelInFlight.current = true;
    setCancelling(true);
    setError("");
    try {
      const result = await cancelOrder(orderId);
      setOrder((record) => ({ ...record, status: result.status }));
      setTrackingError("");
    } catch (cause) {
      setError(cause.message);
    } finally {
      cancelInFlight.current = false;
      setCancelling(false);
    }
  };

  const confirmCancellation = () => {
    const message =
      order.payment_method === "wallet"
        ? "Your payment will be returned to your demo wallet."
        : "Your delivery will be cancelled.";
    Alert.alert("Cancel order?", message, [
      { text: "Keep order", style: "cancel" },
      { text: "Cancel order", style: "destructive", onPress: cancel },
    ]);
  };

  const building = order?.expand?.building;
  const slot = order?.expand?.slot;
  const eta = formatCampusDateTime(order?.estimated_delivery_at);
  const deliveredAt = formatCampusDateTime(order?.delivered_at);
  const rows = [
    ...(currentStep >= 0
      ? [
          { key: "timeline", heading: "Demo delivery timeline" },
          ...deliverySteps.map((step, position) => ({
            key: step,
            step,
            position,
          })),
        ]
      : []),
    ...(items.length
      ? [
          { key: "items", heading: "Order items" },
          ...items.map((item) => ({ key: item.id, item })),
        ]
      : []),
  ];

  const renderRow = ({ item: row }) => {
    if (row.heading)
      return (
        <Text accessibilityRole="header" style={styles.sectionTitle}>
          {row.heading}
        </Text>
      );
    if (row.step) {
      const isCurrent = row.position === currentStep;
      const completed =
        row.position < currentStep ||
        (isCurrent && order.status === "delivered");
      const label = orderStatuses[row.step];
      return (
        <View
          accessible
          accessibilityLabel={`${label}${isCurrent ? ", current status" : completed ? ", complete" : ""}`}
          style={styles.step}
        >
          <Text
            accessible={false}
            style={[
              styles.marker,
              (completed || isCurrent) && styles.markerActive,
            ]}
          >
            {completed ? "✓" : isCurrent ? "●" : "○"}
          </Text>
          <Text style={[styles.detail, isCurrent && styles.current]}>
            {label}
          </Text>
        </View>
      );
    }
    const line = row.item;
    const spec = line.printing_spec_json;
    return (
      <View style={styles.item}>
        <View style={styles.itemInfo}>
          <Text style={styles.itemName}>
            {line.name_snapshot} ×{line.quantity}
          </Text>
          {line.item_type === "printing" && !!spec && (
            <Text style={styles.detail}>
              {spec.pages} pages × {spec.copies} copies · {spec.color} ·{" "}
              {spec.sides} · {spec.binding}
            </Text>
          )}
        </View>
        <Text style={styles.itemName}>
          {formatCurrency(line.line_total_cents)}
        </Text>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={headerHeight}
    >
      <FlatList
        data={rows}
        keyExtractor={(row) => row.key}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          {
            paddingLeft: 20 + insets.left,
            paddingRight: 20 + insets.right,
            paddingBottom: 24 + insets.bottom,
          },
        ]}
        ListHeaderComponent={
          <View style={styles.header}>
            {loading && <Text style={styles.detail}>Loading order…</Text>}
            {!orderId && (
              <Text style={styles.detail}>
                Choose an order to view its status.
              </Text>
            )}
            {!!error && (
              <Text accessibilityRole="alert" style={styles.error}>
                {error}
              </Text>
            )}
            {!!trackingError && (
              <Text accessibilityRole="alert" style={styles.error}>
                {trackingError}
              </Text>
            )}
            {order && (
              <View style={styles.summary}>
                {justPlaced && order.status !== "cancelled" && (
                  <Text style={styles.confirmed}>Order placed</Text>
                )}
                <Text
                  accessibilityRole="header"
                  accessibilityLiveRegion="polite"
                  style={styles.status}
                >
                  {orderStatuses[order.status]}
                </Text>
                <Text style={styles.itemName}>
                  {order.expand?.store?.name || "Campus store"}
                </Text>
                <Text style={styles.detail}>Order {order.id}</Text>
                <Text style={styles.detail}>
                  {building?.name || "Campus building"} · Room {order.room}
                </Text>
                <Text style={styles.detail}>
                  {eta
                    ? `Scheduled for ${eta} Beirut time`
                    : order.delivery_date}
                  {slot && ` · ${slot.start_time}–${slot.end_time}`}
                </Text>
                {!!order.courier_name && (
                  <Text style={styles.detail}>
                    Courier {order.courier_name}
                  </Text>
                )}
                {order.status === "delivered" && !!deliveredAt && (
                  <Text style={styles.detail}>
                    Demo delivery recorded {deliveredAt}
                  </Text>
                )}
                <Text style={styles.total}>
                  {formatCurrency(order.total_cents)} ·{" "}
                  {order.payment_method === "wallet"
                    ? "Wallet"
                    : "Simulated cash"}
                </Text>
                {order.status === "cancelled" &&
                  order.payment_method === "wallet" && (
                    <Text style={styles.detail}>
                      Refunded to your demo wallet.
                    </Text>
                  )}
              </View>
            )}
            {order?.status === "received" && (
              <Action
                title={cancelling ? "Cancelling…" : "Cancel order"}
                variant="destructive"
                compact
                disabled={cancelling || loading}
                onPress={confirmCancellation}
              />
            )}
          </View>
        }
        renderItem={renderRow}
        ListFooterComponent={
          <View style={styles.footer}>
            {order?.status === "delivered" && !loading && (
              <OrderRating
                key={order.id}
                orderId={order.id}
                rating={rating}
                onSaved={setRating}
              />
            )}
            {!!orderId && !loading && (
              <Action
                title="Refresh order"
                variant="text"
                compact
                disabled={cancelling}
                onPress={() => setReload((count) => count + 1)}
              />
            )}
          </View>
        }
      />
    </KeyboardAvoidingView>
  );
};

export default OrderTrackingScreen;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: {
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
    paddingTop: 20,
  },
  header: { gap: 12 },
  summary: {
    backgroundColor: colors.pale,
    borderRadius: 12,
    padding: 16,
    gap: 6,
  },
  confirmed: { color: colors.primary, fontWeight: "600" },
  status: { color: colors.primary, fontWeight: "700", fontSize: 24 },
  sectionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
    marginTop: 20,
    marginBottom: 6,
  },
  detail: { color: colors.muted, lineHeight: 20 },
  total: { color: colors.text, fontWeight: "700", fontSize: 16 },
  step: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 5,
  },
  marker: { width: 24, textAlign: "center", fontSize: 18, color: colors.muted },
  markerActive: { color: colors.primary },
  current: { color: colors.primary, fontWeight: "700" },
  item: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  itemInfo: { flex: 1 },
  itemName: { color: colors.text, fontWeight: "600" },
  error: { color: colors.error, lineHeight: 20 },
  footer: { gap: 12, marginTop: 16 },
});
