import { useCallback, useState } from "react";
import { FlatList, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AddedToCartModal from "../../components/cart/AddedToCartModal";
import CatalogFeedback from "../../components/common/CatalogFeedback";
import CatalogImage from "../../components/common/CatalogImage";
import { Action } from "../../components/common/FormScreen";
import OpenClosedBadge from "../../components/stores/OpenClosedBadge";
import QuantitySelector from "../../components/products/QuantitySelector";
import { createThemedStyles } from "../../hooks/useThemedStyles";
import useCart from "../../hooks/useCart";
import useStoreStatus from "../../hooks/useStoreStatus";
import { getProductById } from "../../services/catalogService.js";
import { hasUnconfiguredOptions } from "../../utils/catalog.js";
import { formatCurrency } from "../../utils/formatters.js";

const ProductDetailsScreen = ({ navigation, route }) => {
  const { colors, styles } = useStyles();
  const productId = route.params?.productId;
  const insets = useSafeAreaInsets();
  const { statusFor } = useStoreStatus();
  const { addProduct } = useCart();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [adding, setAdding] = useState(false);
  const [cartError, setCartError] = useState("");
  const [addedItem, setAddedItem] = useState(null);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      setError("");
      setProduct(null);
      setQuantity(1);
      setCartError("");
      setAddedItem(null);
      getProductById(productId)
        .then((record) => {
          if (active) setProduct(record);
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
    }, [productId, attempt])
  );
  const store = product?.expand?.store;
  const status = statusFor(store);
  const unconfiguredOptions =
    product && hasUnconfiguredOptions(product.options_json);
  const priceAvailable =
    Number.isSafeInteger(product?.price_cents) && product.price_cents >= 0;
  const unavailable =
    !product?.in_stock ||
    !status.isOpen ||
    unconfiguredOptions ||
    !priceAvailable;
  const retry = () => setAttempt((value) => value + 1);

  const handleAddToCart = async () => {
    if (unavailable || adding) return;
    setAdding(true);
    setCartError("");
    try {
      const currentProduct = await getProductById(productId);
      if (!navigation.isFocused()) return;
      setProduct(currentProduct);
      const added = await addProduct(currentProduct, quantity);
      if (added && navigation.isFocused()) {
        setAddedItem({ name: currentProduct.name, quantity });
      }
    } catch (error) {
      if (navigation.isFocused()) {
        setCartError(error.message);
      }
    } finally {
      setAdding(false);
    }
  };

  const handleGoToCart = () => {
    setAddedItem(null);
    navigation.navigate("Cart");
  };

  const details = product ? (
    <View style={styles.details}>
      <CatalogImage
        uri={product.image}
        name={product.name}
        large
        placeholderIcon
      />
      <View style={styles.heading}>
        <Text style={styles.store}>{store.name}</Text>
        <Text accessibilityRole="header" style={styles.title}>
          {product.name}
        </Text>
        <View style={styles.availabilityRow}>
          <OpenClosedBadge status={status} />
          <Text
            style={[
              styles.availability,
              !product.in_stock && { color: colors.error },
            ]}
          >
            {product.in_stock ? "In stock" : "Out of stock"}
          </Text>
        </View>
        <Text style={styles.description}>{status.message}</Text>
      </View>
      {!!product.description && (
        <View style={styles.descriptionSection}>
          <Text accessibilityRole="header" style={styles.label}>
            Product details
          </Text>
          <Text style={styles.description}>{product.description}</Text>
        </View>
      )}
      <View style={styles.purchaseRow}>
        <View style={styles.purchaseGroup}>
          <Text style={styles.detailLabel}>Price per item</Text>
          <Text style={styles.price}>
            {formatCurrency(product.price_cents)}
          </Text>
        </View>
        <View style={styles.purchaseGroup}>
          <Text style={styles.detailLabel}>Quantity</Text>
          <QuantitySelector
            compact
            value={quantity}
            onChange={setQuantity}
            disabled={
              adding ||
              !product.in_stock ||
              unconfiguredOptions ||
              !priceAvailable
            }
          />
        </View>
      </View>
      <View style={styles.estimate}>
        <Text style={styles.detailLabel}>Estimated item total</Text>
        <Text style={styles.estimateAmount}>
          {unconfiguredOptions || !priceAvailable
            ? "Unavailable"
            : formatCurrency(product.price_cents * quantity)}
        </Text>
      </View>
      <Action
        title={
          adding
            ? "Adding…"
            : unavailable
              ? "Unavailable for ordering"
              : "Add to Cart"
        }
        disabled={unavailable || adding}
        onPress={handleAddToCart}
      />
      {!!cartError && (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {cartError}
        </Text>
      )}
      {unconfiguredOptions && (
        <Text style={styles.description}>
          This product can be ordered once its options are available.
        </Text>
      )}
    </View>
  ) : (
    <CatalogFeedback
      loading={loading}
      error={error}
      empty="This product is unavailable."
      onRetry={retry}
    />
  );
  return (
    <>
      <FlatList
        style={styles.screen}
        data={[]}
        renderItem={() => null}
        contentContainerStyle={[
          styles.content,
          {
            paddingLeft: 20 + insets.left,
            paddingRight: 20 + insets.right,
            paddingBottom: 24 + insets.bottom,
          },
        ]}
        ListHeaderComponent={details}
      />
      <AddedToCartModal
        item={addedItem}
        continueTitle="Continue shopping"
        onContinue={() => setAddedItem(null)}
        onGoToCart={handleGoToCart}
      />
    </>
  );
};

export default ProductDetailsScreen;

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
  details: {
    gap: 14,
  },
  heading: {
    gap: 6,
  },
  store: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: "600",
  },
  title: {
    fontSize: 28,
    lineHeight: 35,
    color: colors.text,
    fontWeight: "700",
  },
  price: {
    color: colors.primary,
    fontSize: 27,
    fontWeight: "700",
  },
  description: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 23,
  },
  availability: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "600",
  },
  availabilityRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 10,
  },
  purchaseRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "flex-end",
    gap: 12,
  },
  purchaseGroup: {
    gap: 5,
  },
  detailLabel: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 18,
  },
  descriptionSection: {
    gap: 4,
  },
  label: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "600",
  },
  estimate: {
    backgroundColor: colors.pale,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 12,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "baseline",
    gap: 8,
  },
  estimateAmount: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: "700",
  },
  error: {
    color: colors.error,
    fontSize: 13,
    lineHeight: 20,
    textAlign: "center",
  },
}));
