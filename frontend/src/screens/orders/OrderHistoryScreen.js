import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { Alert, FlatList, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import DropdownSelect from "../../components/common/DropdownSelect";
import { Action } from "../../components/common/FormScreen";
import { createThemedStyles } from "../../hooks/useThemedStyles";
import useCart from "../../hooks/useCart";
import { getMyOrders } from "../../services/orderService";
import { formatCampusDateTime, formatCurrency } from "../../utils/formatters";
import { filterOrders, orderStatuses } from "../../utils/orders";

const statuses = ["All statuses", ...Object.values(orderStatuses)];

const OrderHistoryScreen = ({ navigation }) => {
  const { styles } = useStyles();
  const insets = useSafeAreaInsets();
  const { reorder } = useCart();
  const [orders, setOrders] = useState([]);
  const [store, setStore] = useState("All stores");
  const [status, setStatus] = useState("All statuses");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [reordering, setReordering] = useState("");
  const reorderInFlight = useRef(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      setError("");
      getMyOrders()
        .then((records) => {
          if (!active) return;
          const storeNames = records.map(
            (record) => record.expand?.store?.name
          );
          setStore((selected) =>
            storeNames.includes(selected) ? selected : "All stores"
          );
          setOrders(records);
        })
        .catch((cause) => {
          if (active) setError(cause.message);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [reload])
  );

  const storeNames = orders
    .map((order) => order.expand?.store?.name)
    .filter(Boolean);
  const stores = ["All stores", ...new Set(storeNames.sort())];
  const visible = filterOrders(orders, store, status);
  const refresh = () => setReload((count) => count + 1);

  const handleReorder = async (order) => {
    if (reorderInFlight.current) return;
    reorderInFlight.current = true;
    setReordering(order.id);
    try {
      if ((await reorder(order.id, order.store)) && navigation.isFocused()) {
        navigation.navigate("Cart");
      }
    } catch (cause) {
      Alert.alert("Couldn't reorder", cause.message);
    } finally {
      reorderInFlight.current = false;
      setReordering("");
    }
  };

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingLeft: 20 + insets.left, paddingRight: 20 + insets.right },
      ]}
      data={visible}
      keyExtractor={(order) => order.id}
      refreshing={loading && orders.length > 0}
      onRefresh={refresh}
      ListHeaderComponent={
        <View style={styles.header}>
          {orders.length > 0 && (
            <View style={styles.filters}>
              <View style={styles.filter}>
                <DropdownSelect
                  label="Store"
                  options={stores}
                  value={store}
                  onChange={setStore}
                />
              </View>
              <View style={styles.filter}>
                <DropdownSelect
                  label="Status"
                  options={statuses}
                  value={status}
                  onChange={setStatus}
                />
              </View>
            </View>
          )}
          {!!error && (
            <>
              <Text accessibilityRole="alert" style={styles.error}>
                {error}
              </Text>
              <Action
                title="Refresh orders"
                variant="secondary"
                compact
                onPress={refresh}
              />
            </>
          )}
        </View>
      }
      ListEmptyComponent={
        !error && (
          <Text style={styles.empty}>
            {loading
              ? "Loading orders…"
              : orders.length
                ? "No orders match these filters."
                : "Your orders will appear here."}
          </Text>
        )
      }
      renderItem={({ item }) => (
        <View style={styles.order}>
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Opens order details"
            onPress={() =>
              navigation.navigate("OrderTracking", { orderId: item.id })
            }
            style={({ pressed }) => [
              styles.orderDetails,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.summaryRow}>
              <Text style={styles.storeName}>
                {item.expand?.store?.name || "Campus store"}
              </Text>
              <Text style={styles.total}>
                {formatCurrency(item.total_cents)}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.date}>
                {formatCampusDateTime(item.created)}
              </Text>
              <Text style={styles.status}>{orderStatuses[item.status]}</Text>
            </View>
            <Text style={styles.link}>View order ›</Text>
          </Pressable>
          <View style={styles.reorder}>
            <Action
              title={reordering === item.id ? "Checking items…" : "Reorder"}
              accessibilityLabel={`Reorder from ${item.expand?.store?.name || "campus store"}`}
              variant="secondary"
              compact
              disabled={Boolean(reordering)}
              onPress={() => handleReorder(item)}
            />
          </View>
        </View>
      )}
    />
  );
};

export default OrderHistoryScreen;

const useStyles = createThemedStyles((colors) => ({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
    paddingVertical: 20,
    gap: 12,
  },
  header: {
    gap: 12,
  },
  filters: {
    flexDirection: "row",
    gap: 12,
  },
  filter: {
    flex: 1,
  },
  order: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: 12,
    overflow: "hidden",
  },
  orderDetails: {
    padding: 14,
    gap: 8,
  },
  pressed: {
    backgroundColor: colors.pale,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    gap: 12,
  },
  storeName: {
    flexShrink: 1,
    color: colors.text,
    fontSize: 17,
    fontWeight: "700",
  },
  total: {
    color: colors.text,
    fontWeight: "700",
  },
  date: {
    flexShrink: 1,
    color: colors.muted,
  },
  status: {
    flexShrink: 1,
    color: colors.primary,
    fontWeight: "600",
    textAlign: "right",
  },
  reorder: {
    alignItems: "flex-end",
    paddingHorizontal: 14,
    paddingBottom: 12,
  },
  link: {
    color: colors.primary,
    fontWeight: "600",
  },
  empty: {
    color: colors.muted,
    textAlign: "center",
    paddingVertical: 24,
  },
  error: {
    color: colors.error,
  },
}));
