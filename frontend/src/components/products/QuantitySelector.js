import { useEffect, useRef, useState } from "react";
import { Pressable, Text, View, StyleSheet } from "react-native";
import { createThemedStyles } from "../../hooks/useThemedStyles";
import { clampQuantity, MAX_PRODUCT_QUANTITY } from "../../utils/catalog.js";

const holdDelay = 350;
const repeatDelay = 90;

const QuantitySelector = ({ value, onChange, disabled, compact = false }) => {
  const { colors, styles } = useStyles();
  const [previewQuantity, setPreviewQuantity] = useState(null);
  const hold = useRef(null);
  const displayQuantity = previewQuantity ?? value;

  useEffect(() => {
    return () => {
      clearInterval(hold.current?.timer);
      hold.current = null;
    };
  }, []);

  useEffect(() => {
    if (disabled && hold.current && !hold.current.finishing) {
      clearInterval(hold.current.timer);
      hold.current = null;
      setPreviewQuantity(null);
    }
  }, [disabled]);

  function startHold(step) {
    if (hold.current) return;

    const press = { step, quantity: value, timer: null, finishing: false };
    hold.current = press;
    const repeat = () => {
      press.quantity = clampQuantity(press.quantity + step);
      setPreviewQuantity(press.quantity);
      if (press.quantity === 1 || press.quantity === MAX_PRODUCT_QUANTITY) {
        clearInterval(press.timer);
      }
    };
    press.timer = setInterval(repeat, repeatDelay);
    repeat();
  }

  async function finishHold(step) {
    const press = hold.current;
    if (!press || press.step !== step || press.finishing) return;

    clearInterval(press.timer);
    press.finishing = true;
    try {
      if (!disabled && press.quantity !== value) {
        await onChange(press.quantity);
      }
    } finally {
      if (hold.current === press) {
        hold.current = null;
        setPreviewQuantity(null);
      }
    }
  }

  function button(label, title, step, blocked) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: !!blocked }}
        disabled={blocked}
        delayLongPress={holdDelay}
        onLongPress={() => {
          if (!blocked) startHold(step);
        }}
        onPressOut={() => finishHold(step)}
        onPress={() => {
          if (!blocked && !hold.current) onChange(clampQuantity(value + step));
        }}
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
        {button("Decrease quantity", "−", -1, disabled || value <= 1)}
        <Text
          accessibilityLiveRegion="polite"
          accessibilityLabel={`Quantity ${displayQuantity}`}
          style={[styles.value, compact && styles.compactValue]}
        >
          {displayQuantity}
        </Text>
        {button(
          "Increase quantity",
          "+",
          1,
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

const useStyles = createThemedStyles((colors) => ({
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
    backgroundColor: colors.neutralSurface,
    borderColor: colors.border,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
  },
  button: {
    minHeight: 48,
    minWidth: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    backgroundColor: colors.primaryFill,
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
    color: colors.onPrimary,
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
}));
