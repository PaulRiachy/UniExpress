import { useCallback, useState } from "react";
import { FlatList, Pressable, ScrollView, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AddedToCartModal from "../../components/cart/AddedToCartModal";
import CatalogFeedback from "../../components/common/CatalogFeedback";
import CatalogImage from "../../components/common/CatalogImage";
import DropdownSelect from "../../components/common/DropdownSelect";
import { Action } from "../../components/common/FormScreen";
import OpenClosedBadge from "../../components/stores/OpenClosedBadge";
import QuantitySelector from "../../components/products/QuantitySelector";
import { createThemedStyles } from "../../hooks/useThemedStyles";
import useCart from "../../hooks/useCart";
import useStoreStatus from "../../hooks/useStoreStatus";
import { getProductById } from "../../services/catalogService.js";
import {
  defaultProductSize,
  getProductOptions,
  getProductPrice,
  resolveProductOptions,
} from "../../utils/catalog.js";
import { formatCurrency } from "../../utils/formatters.js";

const ProductDetailsScreen = ({ navigation, route }) => {
  const { colors, styles } = useStyles();
  const productId = route.params?.productId;
  const insets = useSafeAreaInsets();
  const { statusFor } = useStoreStatus();
  const { addProduct } = useCart();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [sizeId, setSizeId] = useState("");
  const [extraIds, setExtraIds] = useState([]);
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
      setSizeId("");
      setExtraIds([]);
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
  const options = getProductOptions(product?.options_json);
  const sizes = options?.filter((option) => option.group === "size") ?? [];
  const extras = options?.filter((option) => option.group === "extra") ?? [];
  const size =
    sizes.find((option) => option.id === sizeId) ?? defaultProductSize(options);
  const optionIds = size
    ? [
        size.id,
        ...extras
          .filter((option) => extraIds.includes(option.id))
          .map((option) => option.id),
      ]
    : [];
  const selectedOptions = resolveProductOptions(options, optionIds);
  const price = getProductPrice(product, selectedOptions);
  const priceAvailable = price !== null;
  const unavailable = !product?.in_stock || !status.isOpen || !priceAvailable;
  const retry = () => setAttempt((value) => value + 1);

  const handleAddToCart = async () => {
    if (unavailable || adding) return;
    setAdding(true);
    setCartError("");
    try {
      const currentProduct = await getProductById(productId);
      if (!navigation.isFocused()) return;
      setProduct(currentProduct);
      const added = await addProduct(currentProduct, quantity, optionIds);
      if (added && navigation.isFocused()) {
        const choices = resolveProductOptions(
          getProductOptions(currentProduct.options_json),
          optionIds
        );
        setAddedItem({ name: currentProduct.name, quantity, options: choices });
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

  const toggleExtra = (id) => {
    setExtraIds((previous) =>
      previous.includes(id)
        ? previous.filter((extraId) => extraId !== id)
        : [...previous, id]
    );
  };

  const optionLabel = (option) => {
    const adjustment = option.price_delta_cents;
    if (!adjustment) return option.label;
    const sign = adjustment < 0 ? "−" : "+";
    return `${option.label} (${sign}${formatCurrency(Math.abs(adjustment))})`;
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
      {sizes.length > 0 && (
        <DropdownSelect
          label="Size"
          value={size?.id}
          options={sizes.map((option) => ({
            value: option.id,
            label: optionLabel(option),
          }))}
          onChange={setSizeId}
          disabled={adding || !product.in_stock}
        />
      )}
      {extras.length > 0 && (
        <View style={styles.extras}>
          <Text style={styles.label}>Extras</Text>
          <FlatList
            horizontal
            data={extras}
            keyExtractor={(option) => option.id}
            contentContainerStyle={styles.extraChoices}
            renderItem={({ item: option }) => {
              const checked = extraIds.includes(option.id);
              const disabled = adding || !product.in_stock;
              return (
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked, disabled }}
                  disabled={disabled}
                  onPress={() => toggleExtra(option.id)}
                  style={[styles.extraChoice, checked && styles.extraSelected]}
                >
                  <Text style={styles.detailLabel}>
                    {checked ? "✓ " : ""}
                    {optionLabel(option)}
                  </Text>
                </Pressable>
              );
            }}
          />
        </View>
      )}
      <View style={styles.purchaseRow}>
        <View style={styles.purchaseGroup}>
          <Text style={styles.detailLabel}>Price per item</Text>
          <Text style={styles.price}>{formatCurrency(price)}</Text>
        </View>
        <View style={styles.purchaseGroup}>
          <Text style={styles.detailLabel}>Quantity</Text>
          <QuantitySelector
            compact
            value={quantity}
            onChange={setQuantity}
            disabled={adding || !product.in_stock || !priceAvailable}
          />
        </View>
      </View>
      <View style={styles.estimate}>
        <Text style={styles.detailLabel}>Estimated item total</Text>
        <Text style={styles.estimateAmount}>
          {!priceAvailable ? "Unavailable" : formatCurrency(price * quantity)}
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
      {!options && (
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
      <ScrollView
        style={styles.screen}
        contentContainerStyle={[
          styles.content,
          {
            paddingLeft: 20 + insets.left,
            paddingRight: 20 + insets.right,
            paddingBottom: 24 + insets.bottom,
          },
        ]}
      >
        {details}
      </ScrollView>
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
  extras: { gap: 8 },
  extraChoices: { gap: 8 },
  extraChoice: {
    minHeight: 42,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
  },
  extraSelected: { borderColor: colors.primary, backgroundColor: colors.pale },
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
