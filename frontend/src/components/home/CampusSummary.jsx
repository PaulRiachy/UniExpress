import { ActivityIndicator, Text, View } from "react-native";
import { createThemedStyles } from "../../hooks/useThemedStyles";
import {
  CAMPUS_TIMEZONE,
  getCampusBreaks,
  getCampusTime,
} from "../../utils/campusTime.js";
import { getNextDeliverySlot } from "../../utils/checkout.js";
import { formatCurrency } from "../../utils/formatters.js";
import { Action } from "../common/FormScreen";

const campusDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: CAMPUS_TIMEZONE,
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});

const CampusSummary = ({ firstName, balance, slots, stores, now, onRetry }) => {
  const { colors, styles } = useStyles();
  const breaks = getCampusBreaks(slots.value, now);
  const upcomingBreaks = breaks.filter((item) => !item.hasStarted);
  const breaksLeft = upcomingBreaks.length;
  const showSchedule = !slots.loading && !slots.error;
  const nextDelivery = getNextDeliverySlot(stores.value, slots.value, now);
  let nextDeliveryText = "No delivery slots available.";
  if (stores.error) {
    nextDeliveryText = "Could not check delivery availability.";
  } else if (nextDelivery) {
    const { date, label, slot } = nextDelivery;
    const deliveryDay = date === getCampusTime(now).date ? "today" : label;
    nextDeliveryText = `Next delivery ${deliveryDay}, ${slot.start_time}–${slot.end_time}`;
  }

  let balanceText = "Not set up";
  if (balance.error) {
    balanceText = "Unavailable";
  } else if (balance.value !== null) {
    balanceText = formatCurrency(balance.value);
  }

  return (
    <View style={styles.summary}>
      <View style={styles.greetingRow}>
        <Text accessibilityRole="header" style={styles.greeting}>
          Hello{firstName ? `, ${firstName}` : ""}!
        </Text>
        <View style={styles.balance}>
          <Text style={styles.balanceLabel}>Balance</Text>
          {balance.loading ? (
            <ActivityIndicator
              color={colors.primary}
              accessibilityLabel="Loading balance"
            />
          ) : (
            <Text
              style={[
                styles.balanceValue,
                balance.value === null && styles.balanceStatus,
              ]}
            >
              {balanceText}
            </Text>
          )}
        </View>
      </View>
      {!!balance.error && <Text style={styles.error}>{balance.error}</Text>}

      <View style={styles.schedule}>
        <View style={styles.dateRow}>
          <Text accessibilityRole="header" style={styles.date}>
            {campusDate.format(now)}
          </Text>
          {showSchedule && (
            <Text style={styles.count}>
              {breaksLeft} {breaksLeft === 1 ? "break" : "breaks"} left
            </Text>
          )}
        </View>
        {(slots.loading || (showSchedule && stores.loading)) && (
          <ActivityIndicator
            color={colors.primary}
            accessibilityLabel="Loading delivery schedule"
            style={styles.loader}
          />
        )}
        {!!slots.error && <Text style={styles.error}>{slots.error}</Text>}
        {showSchedule && !stores.loading && (
          <Text style={styles.nextBreak}>{nextDeliveryText}</Text>
        )}
      </View>

      {(!!balance.error || !!slots.error) && (
        <Action
          title="Retry summary"
          variant="text"
          compact
          onPress={onRetry}
        />
      )}
    </View>
  );
};

export default CampusSummary;

const useStyles = createThemedStyles((colors) => ({
  summary: {
    gap: 14,
    marginBottom: 18,
  },
  greetingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  greeting: {
    flex: 1,
    color: colors.text,
    fontSize: 25,
    fontWeight: "700",
  },
  balance: {
    maxWidth: "48%",
    alignItems: "center",
    backgroundColor: colors.pale,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 1,
  },
  balanceLabel: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: "600",
    textAlign: "center",
  },
  balanceValue: {
    color: colors.primary,
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
  },
  balanceStatus: {
    fontSize: 14,
  },
  schedule: {
    gap: 6,
  },
  dateRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    columnGap: 8,
    rowGap: 4,
  },
  date: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "700",
  },
  count: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: "600",
  },
  nextBreak: {
    color: colors.muted,
    fontSize: 14,
  },
  error: {
    color: colors.error,
    fontSize: 13,
  },
  loader: {
    alignSelf: "flex-start",
  },
}));
