import { useState } from "react";
import { Alert, FlatList, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import CartItem from "../../components/cart/CartItem";
import CartTotals from "../../components/cart/CartTotals";
import { Action } from "../../components/common/FormScreen";
import { createThemedStyles } from "../../hooks/useThemedStyles";
import useCart from "../../hooks/useCart";

const CartScreen = ({ navigation }) => {
  const { styles } = useStyles();
  const insets = useSafeAreaInsets();
  const {
    items,
    storeName,
    itemCount,
    subtotalCents,
    printedPages,
    setQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const [updatingItem, setUpdatingItem] = useState(null);
  const [quantityError, setQuantityError] = useState(null);

  const handleQuantity = async (id, quantity) => {
    if (updatingItem) return;
    setUpdatingItem(id);
    setQuantityError(null);
    try {
      await setQuantity(id, quantity);
    } catch (error) {
      setQuantityError({ id, message: error.message });
    } finally {
      setUpdatingItem(null);
    }
  };

  const handleEditPrint = (item) => {
    navigation.navigate("Printing", {
      storeId: item.storeId,
      cartItemId: item.id,
    });
  };

  const handleClearCart = () => {
    Alert.alert("Clear your cart?", "Remove every item from this cart?", [
      { text: "Cancel", style: "cancel" },
      { text: "Clear cart", style: "destructive", onPress: clearCart },
    ]);
  };

  return (
    <FlatList
      style={styles.screen}
      data={items}
      keyExtractor={(item) => item.id}
      contentContainerStyle={[
        styles.content,
        items.length === 0 && styles.emptyContent,
        {
          paddingLeft: 20 + insets.left,
          paddingRight: 20 + insets.right,
        },
      ]}
      ListHeaderComponent={
        storeName && (
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>
              {storeName}
            </Text>
            <Text style={styles.count}>
              {itemCount} {itemCount === 1 ? "item" : "items"}
            </Text>
          </View>
        )
      }
      ListEmptyComponent={
        <View style={styles.empty}>
          <Text
            accessibilityRole="header"
            style={[styles.title, styles.centeredText]}
          >
            Your cart is empty
          </Text>
          <Text style={[styles.detail, styles.centeredText]}>
            Browse a campus store to add a product or set up a print job.
          </Text>
          <Action
            title="Browse stores"
            variant="secondary"
            compact
            onPress={() =>
              navigation.navigate("Home", { screen: "CampusHome", pop: true })
            }
          />
        </View>
      }
      renderItem={({ item }) => (
        <CartItem
          item={item}
          onChangeQuantity={handleQuantity}
          onEditPrint={handleEditPrint}
          onRemove={removeItem}
          updating={updatingItem === item.id}
          error={quantityError?.id === item.id ? quantityError.message : ""}
        />
      )}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      ListFooterComponent={
        items.length > 0 ? (
          <View style={styles.footer}>
            <CartTotals
              subtotalCents={subtotalCents}
              printedPages={printedPages}
            />
            <Action
              title="Checkout"
              compact
              disabled={Boolean(updatingItem)}
              onPress={() => navigation.navigate("Checkout")}
            />
            <Action
              title="Clear cart"
              variant="text"
              compact
              onPress={handleClearCart}
            />
          </View>
        ) : null
      }
    />
  );
};

export default CartScreen;

const useStyles = createThemedStyles((colors) => ({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
    paddingVertical: 24,
  },
  emptyContent: {
    flexGrow: 1,
    justifyContent: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingBottom: 14,
  },
  separator: {
    height: 12,
  },
  count: {
    color: colors.primary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "700",
  },
  empty: {
    alignItems: "center",
    gap: 12,
    paddingVertical: 16,
  },
  centeredText: {
    textAlign: "center",
  },
  title: {
    flexShrink: 1,
    color: colors.text,
    fontSize: 24,
    fontWeight: "700",
  },
  detail: {
    color: colors.muted,
    lineHeight: 22,
    maxWidth: 320,
  },
  footer: {
    paddingTop: 16,
    gap: 12,
  },
}));
