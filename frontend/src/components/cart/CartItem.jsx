import { Ionicons } from "@react-native-vector-icons/ionicons";
import { Pressable, Text, View } from "react-native";

import { createThemedStyles } from "../../hooks/useThemedStyles";
import { getLineTotal } from "../../utils/cart.js";
import { formatProductOptions } from "../../utils/catalog.js";
import { formatCurrency } from "../../utils/formatters.js";
import CatalogImage from "../common/CatalogImage";
import { Action } from "../common/FormScreen";
import QuantitySelector from "../products/QuantitySelector";

const CartItem = ({
  item,
  onChangeQuantity,
  onEditPrint,
  onRemove,
  updating,
  error,
}) => {
  const { colors, styles } = useStyles();
  const isPrintJob = item.type === "printing";
  const choices = formatProductOptions(item.options);

  return (
    <View style={styles.item}>
      <View style={styles.summary}>
        <CatalogImage
          uri={item.image}
          name={item.name}
          style={styles.thumbnail}
          placeholderIcon
        />
        <View style={styles.info}>
          <View style={styles.heading}>
            <Text accessibilityRole="header" style={styles.title}>
              {item.name}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remove ${item.name}${choices ? `, ${choices}` : ""}`}
              hitSlop={6}
              onPress={() => onRemove(item.id)}
              style={({ pressed }) => [
                styles.remove,
                pressed && styles.removePressed,
              ]}
            >
              <Ionicons
                name="trash-outline"
                size={17}
                color={colors.error}
                accessible={false}
              />
            </Pressable>
          </View>
          {!!choices && <Text style={styles.detail}>{choices}</Text>}
          {isPrintJob ? (
            <>
              <Text style={styles.detail}>
                {item.printSpec.pages} pages × {item.printSpec.copies}{" "}
                {item.printSpec.copies === 1 ? "copy" : "copies"}
              </Text>
              <Text style={styles.detail}>
                {item.printSpec.color} · {item.printSpec.sides} · Binding:{" "}
                {item.printSpec.binding}
              </Text>
            </>
          ) : (
            <Text style={styles.detail}>
              {formatCurrency(item.unitPriceCents)} each
            </Text>
          )}
          <View style={styles.controls}>
            <View style={styles.price}>
              <Text style={styles.totalLabel}>Est. total</Text>
              <Text style={styles.total}>
                {formatCurrency(getLineTotal(item))}
              </Text>
            </View>
            {isPrintJob ? (
              <Action
                title="Edit print job"
                variant="secondary"
                compact
                onPress={() => onEditPrint(item)}
              />
            ) : (
              <QuantitySelector
                compact
                value={item.quantity}
                onChange={(quantity) => onChangeQuantity(item.id, quantity)}
                disabled={updating}
              />
            )}
          </View>
        </View>
      </View>
      {updating && (
        <Text accessibilityLiveRegion="polite" style={styles.detail}>
          Checking availability…
        </Text>
      )}
      {!!error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}
    </View>
  );
};

export default CartItem;

const useStyles = createThemedStyles((colors) => ({
  item: {
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.surface,
    gap: 8,
  },
  summary: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  thumbnail: {
    width: 84,
    height: 84,
  },
  info: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  heading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  title: {
    flex: 1,
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  remove: {
    minWidth: 32,
    minHeight: 32,
    alignItems: "center",
    justifyContent: "center",
    borderColor: colors.error,
    borderWidth: 1,
    borderRadius: 10,
  },
  removePressed: {
    opacity: 0.65,
  },
  detail: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 19,
  },
  price: {
    gap: 2,
  },
  total: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: "700",
  },
  totalLabel: {
    color: colors.muted,
    fontSize: 12,
  },
  controls: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  error: {
    color: colors.error,
    lineHeight: 20,
  },
}));
