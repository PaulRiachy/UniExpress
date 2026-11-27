import { useCallback, useMemo, useState } from "react";
import { FlatList, Image, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import CatalogFeedback from "../../components/common/CatalogFeedback";
import CatalogImage from "../../components/common/CatalogImage";
import { Action } from "../../components/common/FormScreen";
import OpenClosedBadge from "../../components/stores/OpenClosedBadge";
import ProductCard from "../../components/products/ProductCard";
import { storeImages } from "../../constants/storeImages";
import { createThemedStyles } from "../../hooks/useThemedStyles";
import useStoreStatus from "../../hooks/useStoreStatus";
import {
  getStoreById,
  getProductsByStore,
  getProductCategories,
} from "../../services/catalogService.js";
import { groupProducts } from "../../utils/catalog.js";

const StoreScreen = ({ navigation, route }) => {
  const { styles } = useStyles();
  const storeId = route.params?.storeId;
  const insets = useSafeAreaInsets();
  const { statusFor } = useStoreStatus();
  const [store, setStore] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      setError("");
      setStore(null);
      setProducts([]);
      setCategories([]);
      Promise.resolve()
        .then(() =>
          Promise.all([
            getStoreById(storeId),
            getProductsByStore(storeId),
            getProductCategories(storeId),
          ])
        )
        .then(([record, items, groups]) => {
          if (active) {
            setStore(record);
            setProducts(items);
            setCategories(groups);
          }
        })
        .catch((e) => {
          if (active) setError(e.message);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [storeId, attempt])
  );
  const rows = useMemo(
    () => groupProducts(products, categories),
    [products, categories]
  );
  const status = statusFor(store);
  const banner = storeImages.get(store?.category);
  const retry = () => setAttempt((value) => value + 1);
  const header = store ? (
    <View style={styles.header}>
      {banner && (
        <View style={styles.banner}>
          <Image
            accessible={false}
            source={banner}
            resizeMode="cover"
            style={styles.bannerImage}
          />
        </View>
      )}
      <View style={styles.storeInfo}>
        <Text style={styles.category}>{store.category}</Text>
        <View style={styles.titleRow}>
          {!!store.logo && (
            <CatalogImage
              uri={store.logo}
              name={store.name}
              style={styles.logo}
            />
          )}
          <Text accessibilityRole="header" style={styles.title}>
            {store.name}
          </Text>
          <OpenClosedBadge status={status} />
        </View>
        {!!store.description && (
          <Text style={styles.description}>{store.description}</Text>
        )}
      </View>
      <Text style={styles.description}>{status.message}</Text>
      <Text style={styles.prep}>
        Average preparation · {store.preparation_minutes} min
      </Text>
      {store.category === "Printing" && (
        <Action
          title="Set up a print job"
          onPress={() => navigation.navigate("Printing", { storeId: store.id })}
        />
      )}
      <Text accessibilityRole="header" style={styles.section}>
        Products
      </Text>
    </View>
  ) : null;
  return (
    <FlatList
      style={styles.screen}
      data={rows}
      keyExtractor={(item) => item.key}
      contentContainerStyle={[
        styles.content,
        {
          paddingLeft: 20 + insets.left,
          paddingRight: 20 + insets.right,
          paddingBottom: 24 + insets.bottom,
        },
      ]}
      ListHeaderComponent={header}
      ListEmptyComponent={
        <CatalogFeedback
          loading={loading}
          error={error}
          onRetry={retry}
          empty={
            store?.category === "Printing"
              ? "Use the print job form to choose pages, copies, and binding."
              : "No products are listed here yet."
          }
        />
      }
      renderItem={({ item }) =>
        item.type === "category" ? (
          <Text accessibilityRole="header" style={styles.group}>
            {item.name}
          </Text>
        ) : (
          <ProductCard
            product={item.product}
            onPress={() =>
              navigation.navigate("ProductDetails", {
                productId: item.product.id,
              })
            }
          />
        )
      }
    />
  );
};

export default StoreScreen;

const useStyles = createThemedStyles((colors) => ({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingTop: 16,
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
  },
  header: {
    gap: 12,
    marginBottom: 8,
  },
  banner: {
    width: "100%",
    aspectRatio: 5 / 3,
    borderRadius: 16,
    backgroundColor: colors.pale,
    overflow: "hidden",
  },
  bannerImage: {
    width: "100%",
    height: "100%",
  },
  storeInfo: {
    gap: 6,
  },
  category: {
    color: colors.primary,
    fontWeight: "600",
    fontSize: 14,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  logo: {
    width: 40,
    height: 40,
    borderRadius: 10,
  },
  title: {
    flex: 1,
    fontSize: 27,
    lineHeight: 34,
    color: colors.text,
    fontWeight: "700",
  },
  description: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 22,
  },
  prep: {
    color: colors.text,
    fontSize: 15,
  },
  section: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.text,
  },
  group: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.primary,
    marginTop: 12,
    marginBottom: 14,
  },
}));
