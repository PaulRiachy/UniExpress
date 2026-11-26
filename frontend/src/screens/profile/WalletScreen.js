import { useCallback, useRef, useState } from "react";
import { useFocusEffect, usePreventRemove } from "@react-navigation/native";
import { FlatList, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import DropdownSelect from "../../components/common/DropdownSelect";
import { Action } from "../../components/common/FormScreen";
import { createThemedStyles } from "../../hooks/useThemedStyles";
import {
  demoTopUp,
  getBalance,
  getWalletTransactions,
} from "../../services/walletService";
import { newRequestId } from "../../utils/checkout";
import { formatCurrency } from "../../utils/formatters";

const amounts = { "$5.00": 500, "$10.00": 1000, "$20.00": 2000 };

function getTransactionTitle(transaction) {
  const storeName = transaction.expand?.order?.expand?.store?.name;
  if (transaction.kind === "payment" && storeName) {
    return `${storeName} delivery`;
  }
  return transaction.description;
}

const WalletScreen = () => {
  const { styles } = useStyles();
  const insets = useSafeAreaInsets();
  const [balance, setBalance] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reload, setReload] = useState(0);
  const [amount, setAmount] = useState("$5.00");
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const attempt = useRef(null);
  const inFlight = useRef(false);

  usePreventRemove(adding, () => {});

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      setLoadError("");
      Promise.all([getBalance(), getWalletTransactions()])
        .then(([value, result]) => {
          if (!active) return;
          setBalance(value ?? 0);
          setTransactions(result.items);
        })
        .catch((cause) => {
          if (active) setLoadError(cause.message);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [reload])
  );

  const refresh = () => setReload((count) => count + 1);

  const addFunds = async () => {
    if (inFlight.current) return;
    if (!attempt.current) {
      attempt.current = {
        requestId: newRequestId(),
        amountCents: amounts[amount],
      };
    }
    inFlight.current = true;
    setAdding(true);
    setMessage("");
    setError("");
    try {
      const result = await demoTopUp(
        attempt.current.amountCents,
        attempt.current.requestId
      );
      setBalance(result.balanceCents);
      attempt.current = null;
      setMessage("Demo funds added.");
      refresh();
    } catch (cause) {
      if (cause.status !== 0 && cause.status < 500) attempt.current = null;
      setError(
        attempt.current
          ? `${cause.message} Retry to check the same top-up.`
          : cause.message
      );
    } finally {
      inFlight.current = false;
      setAdding(false);
    }
  };

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        {
          paddingLeft: 20 + insets.left,
          paddingRight: 20 + insets.right,
          paddingBottom: 24 + insets.bottom,
        },
      ]}
      data={transactions}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={
        <View style={styles.header}>
          <View style={styles.summary}>
            <Text style={styles.heading}>Wallet balance</Text>
            <Text style={styles.balance}>
              {balance === null ? "—" : formatCurrency(balance)}
            </Text>
          </View>
          {loading && <Text style={styles.detail}>Loading wallet…</Text>}
          {!!loadError && (
            <Text accessibilityRole="alert" style={styles.error}>
              {loadError}
            </Text>
          )}
          {!!loadError && (
            <Action
              title="Retry loading wallet"
              variant="secondary"
              onPress={refresh}
            />
          )}
          <Text style={styles.detail}>
            Add simulated funds. Demo top-ups can bring your balance up to $100.
          </Text>
          <DropdownSelect
            label="Top-up amount"
            options={Object.keys(amounts)}
            value={amount}
            onChange={setAmount}
            disabled={adding || Boolean(attempt.current)}
          />
          <Action
            title={
              adding
                ? "Adding funds…"
                : attempt.current
                  ? "Retry top-up"
                  : "Add demo funds"
            }
            onPress={addFunds}
            disabled={adding || loading}
          />
          {!!error && (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          )}
          {!!message && (
            <Text accessibilityLiveRegion="polite" style={styles.detail}>
              {message}
            </Text>
          )}
          <Text accessibilityRole="header" style={styles.heading}>
            Recent transactions
          </Text>
        </View>
      }
      ListEmptyComponent={
        !loading &&
        !loadError && <Text style={styles.detail}>No transactions yet.</Text>
      }
      renderItem={({ item }) => (
        <View style={styles.transaction}>
          <View style={styles.transactionDetails}>
            <Text style={styles.heading}>{getTransactionTitle(item)}</Text>
            <Text style={styles.detail}>
              Balance {formatCurrency(item.balance_after_cents)}
            </Text>
          </View>
          <Text style={styles.heading}>
            {item.kind === "payment" ? "−" : "+"}
            {formatCurrency(item.amount_cents)}
          </Text>
        </View>
      )}
    />
  );
};

export default WalletScreen;

const useStyles = createThemedStyles((colors) => ({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
    paddingTop: 24,
  },
  header: {
    gap: 12,
  },
  summary: {
    padding: 16,
    backgroundColor: colors.pale,
    borderRadius: 12,
  },
  heading: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  balance: {
    color: colors.primary,
    fontSize: 28,
    fontWeight: "700",
  },
  detail: {
    color: colors.muted,
    lineHeight: 20,
  },
  error: {
    color: colors.error,
    lineHeight: 20,
  },
  transaction: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  transactionDetails: {
    flex: 1,
    gap: 4,
  },
}));
