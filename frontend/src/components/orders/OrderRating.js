import { useRef, useState } from "react";
import { Text, TextInput, View } from "react-native";

import DropdownSelect from "../common/DropdownSelect";
import { Action } from "../common/FormScreen";
import { createThemedStyles } from "../../hooks/useThemedStyles";
import { rateOrder } from "../../services/orderService";

const choices = ["1 star", "2 stars", "3 stars", "4 stars", "5 stars"];

const OrderRating = ({ orderId, rating, onSaved }) => {
  const { styles } = useStyles();
  const [choice, setChoice] = useState("");
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);

  const submit = async () => {
    if (!choice || inFlight.current) return;
    inFlight.current = true;
    setSaving(true);
    setError("");
    try {
      onSaved(
        await rateOrder(orderId, choices.indexOf(choice) + 1, comment.trim())
      );
    } catch (cause) {
      setError(cause.message);
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  };

  if (rating) {
    return (
      <View style={styles.card} accessibilityLiveRegion="polite">
        <Text accessibilityRole="header" style={styles.title}>
          Your rating
        </Text>
        <Text style={styles.score}>{rating.stars} out of 5 stars</Text>
        {!!rating.comment && (
          <Text style={styles.detail}>{rating.comment}</Text>
        )}
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>
        Rate this delivery
      </Text>
      <DropdownSelect
        label="Stars"
        options={choices}
        value={choice}
        onChange={setChoice}
        disabled={saving}
      />
      <Text style={styles.detail}>Comment (optional)</Text>
      <TextInput
        accessibilityLabel="Comment (optional)"
        value={comment}
        onChangeText={setComment}
        editable={!saving}
        multiline
        maxLength={1000}
        style={styles.input}
      />
      {!!error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}
      <Action
        title={saving ? "Saving…" : "Submit rating"}
        disabled={saving || !choice}
        onPress={submit}
      />
    </View>
  );
};

export default OrderRating;

const useStyles = createThemedStyles((colors) => ({
  card: {
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    gap: 10,
  },
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  score: {
    color: colors.primary,
    fontWeight: "700",
  },
  detail: {
    color: colors.text,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    minHeight: 80,
    padding: 10,
    color: colors.text,
    textAlignVertical: "top",
  },
  error: {
    color: colors.error,
  },
}));
