import { StyleSheet, Text, View } from "react-native";

import { colors } from "../../constants/theme";
import { getLineTotal } from "../../utils/cart.js";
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
  const isPrintJob = item.type === "printing";

  return (
    <View style={styles.item}>
      <View style={styles.summary}>
        <CatalogImage name={item.name} placeholderIcon />
        <View style={styles.info}>
          <Text accessibilityRole="header" style={styles.title}>
            {item.name}
          </Text>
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
        </View>
        <View style={styles.price}>
          <Text style={styles.total}>{formatCurrency(getLineTotal(item))}</Text>
          <Text style={styles.totalLabel}>Est. total</Text>
        </View>
      </View>
      <View style={styles.controls}>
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
        <Action
          title="Remove"
          accessibilityLabel={`Remove ${item.name}`}
          variant="destructive"
          compact
          onPress={() => onRemove(item.id)}
        />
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

const styles = StyleSheet.create({
  item: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 8,
  },
  summary: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  info: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  detail: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 19,
  },
  price: {
    maxWidth: "40%",
    alignItems: "flex-end",
    gap: 2,
  },
  total: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: "700",
    textAlign: "right",
  },
  totalLabel: {
    color: colors.muted,
    fontSize: 12,
    textAlign: "right",
  },
  controls: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 10,
  },
  error: {
    color: colors.error,
    lineHeight: 20,
  },
});
