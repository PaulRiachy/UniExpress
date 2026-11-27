import { FlatList, Pressable, Text, View } from "react-native";

import { createThemedStyles } from "../../hooks/useThemedStyles";
import { formatProductOptions } from "../../utils/catalog";
import { formatCampusDateTime, formatCurrency } from "../../utils/formatters";
import { orderStatuses } from "../../utils/orders";
import { Action } from "../common/FormScreen";

const OrderCard = ({
  order,
  reordering,
  reorderDisabled,
  onPress,
  onReorder,
}) => {
  const { styles } = useStyles();
  const storeName = order.expand?.store?.name;
  const configuredItems = (order.expand?.order_items_via_order ?? [])
    .map((item) => ({
      ...item,
      choices: formatProductOptions(item.selected_options_json),
    }))
    .filter((item) => item.choices);

  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Opens order details"
        onPress={onPress}
        style={({ pressed }) => [styles.details, pressed && styles.pressed]}
      >
        <View style={styles.summaryRow}>
          <Text style={styles.storeName}>{storeName || "Campus store"}</Text>
          <Text style={styles.total}>{formatCurrency(order.total_cents)}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.date}>{formatCampusDateTime(order.created)}</Text>
          <Text style={styles.status}>{orderStatuses[order.status]}</Text>
        </View>
        {configuredItems.length > 0 && (
          <FlatList
            data={configuredItems}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
            renderItem={({ item }) => (
              <Text style={styles.date}>
                {item.quantity} × {item.name_snapshot} · {item.choices}
              </Text>
            )}
          />
        )}
        <Text style={styles.link}>View order ›</Text>
      </Pressable>
      <View style={styles.reorder}>
        <Action
          title={reordering ? "Checking items…" : "Reorder"}
          accessibilityLabel={`Reorder from ${storeName || "campus store"}`}
          variant="secondary"
          compact
          disabled={reorderDisabled}
          onPress={onReorder}
        />
      </View>
    </View>
  );
};

export default OrderCard;

const useStyles = createThemedStyles((colors) => ({
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: 12,
    overflow: "hidden",
  },
  details: {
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
}));
