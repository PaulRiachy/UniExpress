import { useCallback, useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import CatalogFeedback from "../../components/common/CatalogFeedback";
import FilterChips from "../../components/common/FilterChips";
import CampusSummary from "../../components/home/CampusSummary";
import StoreCard from "../../components/stores/StoreCard";
import { createThemedStyles } from "../../hooks/useThemedStyles";
import useAuth from "../../hooks/useAuth";
import useStoreStatus from "../../hooks/useStoreStatus";
import { getStores } from "../../services/catalogService.js";
import { getDeliverySlots } from "../../services/deliveryService.js";
import { getBalance } from "../../services/walletService.js";
import { filterStores } from "../../utils/catalog.js";

const HomeScreen = ({ navigation }) => {
  const { colors, styles } = useStyles();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const { now, statusFor } = useStoreStatus();
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [balance, setBalance] = useState({
    loading: true,
    value: null,
    error: "",
  });
  const [slots, setSlots] = useState({ loading: true, value: [], error: "" });

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      setError("");
      setStores([]);
      setBalance({ loading: true, value: null, error: "" });
      setSlots({ loading: true, value: [], error: "" });
      // Summary failures must not block browsing.
      getStores()
        .then((records) => {
          if (active) setStores(records);
        })
        .catch((e) => {
          if (active) setError(e.message);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      Promise.resolve()
        .then(getBalance)
        .then((value) => {
          if (active) setBalance({ loading: false, value, error: "" });
        })
        .catch((e) => {
          if (active)
            setBalance({ loading: false, value: null, error: e.message });
        });
      Promise.resolve()
        .then(getDeliverySlots)
        .then((value) => {
          if (active) setSlots({ loading: false, value, error: "" });
        })
        .catch((e) => {
          if (active) setSlots({ loading: false, value: [], error: e.message });
        });
      return () => {
        active = false;
      };
    }, [attempt, user?.id])
  );

  const categories = useMemo(
    () => [
      { label: "All", value: "" },
      ...[...new Set(stores.map((store) => store.category))]
        .sort()
        .map((value) => ({ label: value, value })),
    ],
    [stores]
  );
  const visible = useMemo(
    () => filterStores(stores, search, category),
    [stores, search, category]
  );
  const refresh = () => setAttempt((value) => value + 1);
  const firstName = user?.name?.trim().split(/\s+/)[0];

  const header = (
    <View>
      <CampusSummary
        firstName={firstName}
        balance={balance}
        slots={slots}
        stores={{ value: stores, loading, error }}
        now={now}
        onRetry={refresh}
      />
      <View style={styles.search}>
        <TextInput
          accessibilityLabel="Search stores by name"
          placeholder="Search campus stores"
          placeholderTextColor={colors.muted}
          value={search}
          onChangeText={setSearch}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          style={styles.searchInput}
        />
        {!!search && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear store search"
            onPress={() => setSearch("")}
            style={styles.clear}
          >
            <Text style={styles.clearText}>Clear</Text>
          </Pressable>
        )}
      </View>
      <FilterChips
        options={categories}
        value={category}
        onChange={setCategory}
      />
      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>
          Campus Stores
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Refresh campus stores and summary"
          disabled={loading}
          onPress={refresh}
          style={styles.refresh}
        >
          <Text style={[styles.clearText, loading && { color: colors.muted }]}>
            Refresh
          </Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <FlatList
      style={styles.screen}
      data={visible}
      extraData={now}
      keyExtractor={(store) => store.id}
      contentContainerStyle={[
        styles.content,
        { paddingLeft: 20 + insets.left, paddingRight: 20 + insets.right },
      ]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      refreshControl={
        <RefreshControl
          refreshing={loading && stores.length > 0}
          onRefresh={refresh}
        />
      }
      ListHeaderComponent={header}
      ListEmptyComponent={
        <CatalogFeedback
          loading={loading}
          error={error}
          onRetry={refresh}
          empty={
            stores.length
              ? "No stores match your search and category. Try another name or choose All."
              : "No campus stores are available right now. Pull down to refresh."
          }
        />
      }
      renderItem={({ item }) => (
        <StoreCard
          store={item}
          status={statusFor(item)}
          onPress={() => navigation.navigate("Store", { storeId: item.id })}
        />
      )}
    />
  );
};

export default HomeScreen;

const useStyles = createThemedStyles((colors) => ({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingVertical: 24,
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
  },
  search: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    alignItems: "center",
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    padding: 14,
    minHeight: 50,
    color: colors.text,
    fontSize: 16,
  },
  clear: {
    minHeight: 48,
    paddingHorizontal: 12,
    justifyContent: "center",
  },
  clearText: {
    color: colors.primary,
    fontWeight: "600",
    fontSize: 14,
  },
  section: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    flexShrink: 1,
    fontSize: 21,
    fontWeight: "700",
    color: colors.text,
  },
  refresh: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 8,
  },
}));
