import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { colors } from "../../constants/theme";
import { formatCurrency } from "../../utils/formatters.js";
import { Action } from "../common/FormScreen";

const CampusSummary = ({ balance, slots, nextSlot, onRetry }) => {
  let walletValue = "Not initialized";
  let walletHint = "Your wallet is not set up yet.";

  if (balance.error) {
    walletValue = "Balance unavailable";
    walletHint = balance.error;
  } else if (balance.value !== null) {
    walletValue = formatCurrency(balance.value);
    walletHint = "Simulated campus balance";
  }

  let slotValue = "No later slot today";
  if (slots.error) {
    slotValue = "Slots unavailable";
  } else if (nextSlot) {
    slotValue = `${nextSlot.start_time}–${nextSlot.end_time}`;
  }

  return (
    <View style={styles.banner}>
      <View style={styles.bannerItem}>
        <Text style={styles.label}>Campus wallet</Text>
        {balance.loading ? (
          <ActivityIndicator
            color={colors.primary}
            accessibilityLabel="Loading wallet"
          />
        ) : (
          <Text style={styles.value}>{walletValue}</Text>
        )}
        <Text style={styles.hint}>
          {balance.loading ? "Reading your balance…" : walletHint}
        </Text>
      </View>

      <View style={styles.bannerItem}>
        <Text style={styles.label}>Next class break</Text>
        {slots.loading ? (
          <ActivityIndicator
            color={colors.primary}
            accessibilityLabel="Loading delivery slots"
          />
        ) : (
          <Text style={styles.value}>{slotValue}</Text>
        )}
        <Text style={styles.hint}>
          {slots.error || "Today · Beirut time. Confirmed at checkout."}
        </Text>
      </View>

      {(!!balance.error || !!slots.error) && (
        <Action title="Retry banner" variant="text" onPress={onRetry} />
      )}
    </View>
  );
};

export default CampusSummary;

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.pale,
    borderRadius: 16,
    padding: 16,
    marginVertical: 22,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 18,
  },
  bannerItem: {
    flex: 1,
    minWidth: 135,
    gap: 6,
  },
  label: {
    color: colors.primaryDark,
    fontSize: 13,
    fontWeight: "600",
  },
  value: {
    color: colors.text,
    fontSize: 18,
    lineHeight: 25,
    fontWeight: "700",
  },
  hint: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
  },
});
