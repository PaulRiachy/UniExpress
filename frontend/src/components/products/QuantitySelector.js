import { Pressable, Text, View, StyleSheet } from "react-native";
import { colors } from "../../constants/theme";
import { clampQuantity, MAX_PRODUCT_QUANTITY } from "../../utils/catalog.js";

const QuantitySelector = ({ value, onChange, disabled, compact = false }) => {
  function button(label, title, next, blocked) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: !!blocked }}
        disabled={blocked}
        onPress={() => onChange(clampQuantity(next))}
        style={({ pressed }) => [
          styles.button,
          compact && styles.compactButton,
          blocked && styles.disabled,
          pressed && (compact ? styles.compactPressed : styles.pressed),
        ]}
      >
        <Text
          style={[
            styles.symbol,
            compact && styles.compactSymbol,
            blocked && { color: colors.muted },
          ]}
        >
          {title}
        </Text>
      </Pressable>
    );
  }
  return (
    <View style={!compact && styles.container}>
      {!compact && <Text style={styles.label}>Quantity</Text>}
      <View style={[styles.controls, compact && styles.compactControls]}>
        {button("Decrease quantity", "−", value - 1, disabled || value <= 1)}
        <Text
          accessibilityLiveRegion="polite"
          accessibilityLabel={`Quantity ${value}`}
          style={[styles.value, compact && styles.compactValue]}
        >
          {value}
        </Text>
        {button(
          "Increase quantity",
          "+",
          value + 1,
          disabled || value >= MAX_PRODUCT_QUANTITY
        )}
      </View>
      {!compact && (
        <Text style={styles.hint}>1–{MAX_PRODUCT_QUANTITY} per item</Text>
      )}
    </View>
  );
};

export default QuantitySelector;

const styles = StyleSheet.create({
  container: {
    gap: 10,
    marginVertical: 20,
  },
  label: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "600",
  },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
  },
  compactControls: {
    gap: 0,
    backgroundColor: colors.pale,
    borderRadius: 10,
  },
  button: {
    minHeight: 48,
    minWidth: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    backgroundColor: colors.primary,
  },
  compactButton: {
    minHeight: 36,
    minWidth: 44,
    backgroundColor: "transparent",
  },
  pressed: {
    backgroundColor: colors.primaryPressed,
  },
  compactPressed: {
    backgroundColor: colors.gray,
  },
  disabled: {
    backgroundColor: colors.gray,
  },
  symbol: {
    fontSize: 24,
    color: colors.white,
    fontWeight: "700",
  },
  compactSymbol: {
    color: colors.primary,
    fontSize: 18,
  },
  value: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "600",
    minWidth: 28,
    textAlign: "center",
  },
  compactValue: {
    fontSize: 16,
    lineHeight: 20,
  },
  hint: {
    color: colors.muted,
    fontSize: 13,
  },
});
