import { useCallback, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { Keyboard, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import AddedToCartModal from "../../components/cart/AddedToCartModal";
import CatalogFeedback from "../../components/common/CatalogFeedback";
import FormScreen, { Action } from "../../components/common/FormScreen";
import OpenClosedBadge from "../../components/stores/OpenClosedBadge";
import { createThemedStyles } from "../../hooks/useThemedStyles";
import useCart from "../../hooks/useCart";
import useStoreStatus from "../../hooks/useStoreStatus";
import { getStoreById } from "../../services/catalogService.js";
import { getPrintingPolicy } from "../../services/pricingService.js";
import {
  estimatePrintJob,
  MAX_PRINT_PAGES,
  printOptions,
} from "../../utils/calculations.js";
import { formatCurrency } from "../../utils/formatters.js";

const fields = [
  { key: "documentName", label: "Document name (simulated)" },
  { key: "pages", label: "Pages per copy", keyboardType: "number-pad" },
  { key: "copies", label: "Copies", keyboardType: "number-pad" },
  { key: "color", label: "Color", options: printOptions.color },
  { key: "sides", label: "Sides", options: printOptions.sides },
  { key: "binding", label: "Binding", options: printOptions.binding },
];

const PrintingScreen = ({ navigation, route }) => {
  const { styles } = useStyles();
  const { storeId, cartItemId } = route.params ?? {};
  const { items, printedPages, savePrintJob } = useCart();
  const { statusFor } = useStoreStatus();
  const existingJob = items.find(
    (item) => item.id === cartItemId && item.type === "printing"
  );
  const [values, setValues] = useState(() => ({
    documentName: existingJob?.printSpec.documentName ?? "",
    pages: String(existingJob?.printSpec.pages ?? 1),
    copies: String(existingJob?.printSpec.copies ?? 1),
    color: existingJob?.printSpec.color ?? printOptions.color[0],
    sides: existingJob?.printSpec.sides ?? printOptions.sides[0],
    binding: existingJob?.printSpec.binding ?? printOptions.binding[0],
  }));
  const [store, setStore] = useState(null);
  const [policy, setPolicy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [addedItem, setAddedItem] = useState(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      setLoadError("");
      setAddedItem(null);
      Promise.all([getStoreById(storeId), getPrintingPolicy()])
        .then(([record, prices]) => {
          if (!active) return;
          if (record.category !== "Printing") {
            throw new Error("Open the print form from the Printing Office.");
          }
          setStore(record);
          setPolicy(prices);
        })
        .catch((error) => {
          if (active) setLoadError(error.message);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [storeId, attempt])
  );

  const estimate = estimatePrintJob(values, policy);
  const status = statusFor(store);
  const pagesInOtherJobs =
    items[0]?.storeId === storeId
      ? printedPages - (existingJob?.pageCount ?? 0)
      : 0;
  const exceedsCartLimit =
    pagesInOtherJobs + (estimate.pageCount ?? 0) > MAX_PRINT_PAGES;
  const missingJob = Boolean(cartItemId && !existingJob);
  const error = missingJob
    ? "This print job is no longer in your cart."
    : loadError;

  const handleChange = (key, value) => {
    setValues((previous) => ({ ...previous, [key]: value }));
    setSaveError("");
  };

  const handleSave = async () => {
    if (saving || !status.isOpen) return;
    setSubmitted(true);
    setSaveError("");
    const firstError = Object.values(estimate.fieldErrors)[0];
    if (firstError) {
      setSaveError(firstError);
      return;
    }
    if (exceedsCartLimit) return;

    Keyboard.dismiss();
    setSaving(true);
    try {
      const saved = await savePrintJob(store, estimate, cartItemId);
      if (saved && navigation.isFocused()) {
        if (cartItemId) {
          navigation.goBack();
        } else {
          setAddedItem({ name: estimate.spec.documentName, quantity: 1 });
        }
      }
    } catch (error) {
      setSaveError(error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleGoToCart = () => {
    setAddedItem(null);
    navigation.popTo("MainTabs", { screen: "Cart" });
  };

  if (loading || error) {
    return (
      <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
        {missingJob ? (
          <>
            <CatalogFeedback empty={error} />
            <Action title="Back to cart" onPress={() => navigation.goBack()} />
          </>
        ) : (
          <CatalogFeedback
            loading={loading}
            error={error}
            onRetry={() => setAttempt((value) => value + 1)}
          />
        )}
      </SafeAreaView>
    );
  }

  return (
    <>
      <FormScreen
        title={cartItemId ? "Edit print job" : store.name}
        fields={fields}
        values={values}
        busy={saving}
        onChange={handleChange}
        fieldErrors={submitted ? estimate.fieldErrors : {}}
        message="Enter a document name to simulate printing."
      >
        <View style={styles.estimate}>
          <OpenClosedBadge status={status} />
          <Text style={styles.detail}>{status.message}</Text>
          <Text style={styles.label}>Estimated print total</Text>
          <Text accessibilityLiveRegion="polite" style={styles.price}>
            {estimate.totalCents === null
              ? "—"
              : formatCurrency(estimate.totalCents)}
          </Text>
          <Text style={styles.detail}>
            {estimate.pageCount === null
              ? "Enter pages and copies."
              : `${estimate.pageCount} printed pages`}
            {" · "}Limit: {MAX_PRINT_PAGES} pages per order.
          </Text>
          {exceedsCartLimit && (
            <Text accessibilityRole="alert" style={styles.error}>
              {MAX_PRINT_PAGES - pagesInOtherJobs} pages available for this job
              in your cart.
            </Text>
          )}
        </View>
        <Action
          title={
            saving
              ? "Saving…"
              : cartItemId
                ? "Save print job"
                : "Add print job to cart"
          }
          disabled={saving || !status.isOpen}
          onPress={handleSave}
        />
        {!!saveError && (
          <Text accessibilityLiveRegion="polite" style={styles.error}>
            {saveError}
          </Text>
        )}
      </FormScreen>
      <AddedToCartModal
        item={addedItem}
        continueTitle="Continue ordering"
        onContinue={() => setAddedItem(null)}
        onGoToCart={handleGoToCart}
      />
    </>
  );
};

export default PrintingScreen;

const useStyles = createThemedStyles((colors) => ({
  screen: {
    flex: 1,
    paddingHorizontal: 20,
  },
  estimate: {
    backgroundColor: colors.pale,
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  label: {
    color: colors.text,
    fontWeight: "700",
    fontSize: 16,
  },
  price: {
    color: colors.primary,
    fontSize: 22,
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
}));
