import { Modal, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { createThemedStyles } from "../../hooks/useThemedStyles";
import { formatProductOptions } from "../../utils/catalog";

const ModalAction = ({ title, onPress, primary = false }) => {
  const { styles } = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        primary && styles.primaryButton,
        pressed && (primary ? styles.primaryPressed : styles.secondaryPressed),
      ]}
    >
      <Text style={[styles.buttonText, primary && styles.primaryText]}>
        {title}
      </Text>
    </Pressable>
  );
};

const AddedToCartModal = ({ item, continueTitle, onContinue, onGoToCart }) => {
  const { styles } = useStyles();
  const choices = formatProductOptions(item?.options);
  return (
    <Modal
      visible={Boolean(item)}
      transparent
      animationType="fade"
      onRequestClose={onContinue}
    >
      <SafeAreaView style={styles.overlay}>
        <View
          style={styles.dialog}
          accessibilityViewIsModal
          onAccessibilityEscape={onContinue}
        >
          <Text accessibilityRole="header" style={styles.title}>
            Added to cart
          </Text>
          {item && (
            <Text style={styles.summary}>
              {item.name} x{item.quantity} added
            </Text>
          )}
          {!!choices && <Text style={styles.summary}>{choices}</Text>}
          <View style={styles.actions}>
            <ModalAction title={continueTitle} onPress={onContinue} />
            <ModalAction title="Go to cart" onPress={onGoToCart} primary />
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
};

export default AddedToCartModal;

const useStyles = createThemedStyles((colors) => ({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: colors.scrim,
  },
  dialog: {
    width: "100%",
    maxWidth: 400,
    padding: 20,
    borderRadius: 16,
    backgroundColor: colors.surface,
    gap: 12,
  },
  title: {
    textAlign: "center",
    color: colors.text,
    fontSize: 22,
    fontWeight: "700",
  },
  summary: {
    textAlign: "center",
    color: colors.muted,
    fontSize: 16,
    lineHeight: 22,
  },
  actions: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
  },
  button: {
    flexShrink: 1,
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  primaryButton: {
    backgroundColor: colors.primaryFill,
    borderColor: colors.primaryFill,
  },
  primaryPressed: {
    opacity: 0.9,
  },
  secondaryPressed: {
    backgroundColor: colors.pale,
  },
  buttonText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center",
  },
  primaryText: {
    color: colors.onPrimary,
  },
}));
