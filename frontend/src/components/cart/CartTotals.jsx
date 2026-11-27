import { Text, View } from "react-native";

import { createThemedStyles } from "../../hooks/useThemedStyles";
import { MAX_PRINT_PAGES } from "../../utils/calculations.js";
import { formatCurrency } from "../../utils/formatters.js";

const CartTotals = ({ subtotalCents, printedPages }) => {
  const { styles } = useStyles();
  return (
    <View style={styles.summary}>
      <Text accessibilityRole="header" style={styles.label}>
        Estimated subtotal
      </Text>
      <Text accessibilityLiveRegion="polite" style={styles.amount}>
        {formatCurrency(subtotalCents)}
      </Text>
      {printedPages > 0 && (
        <Text style={styles.detail}>
          {printedPages} of {MAX_PRINT_PAGES} printed pages
        </Text>
      )}
      <Text style={styles.detail}>
        Delivery fees and final prices are confirmed at checkout.
      </Text>
    </View>
  );
};

export default CartTotals;

const useStyles = createThemedStyles((colors) => ({
  summary: {
    backgroundColor: colors.pale,
    borderRadius: 12,
    padding: 16,
    gap: 8,
  },
  label: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  amount: {
    color: colors.primary,
    fontSize: 24,
    fontWeight: "700",
  },
  detail: {
    color: colors.muted,
    lineHeight: 20,
  },
}));
