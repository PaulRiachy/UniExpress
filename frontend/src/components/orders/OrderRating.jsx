import { useRef, useState } from "react";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { FlatList, Pressable, Text, TextInput, View } from "react-native";

import { Action } from "../common/FormScreen";
import { createThemedStyles } from "../../hooks/useThemedStyles";
import { rateOrder } from "../../services/orderService";

const choices = [1, 2, 3, 4, 5];

const OrderRating = ({ orderId, rating, onSaved }) => {
  const { colors, styles } = useStyles();
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);

  const submit = async () => {
    if (!stars || inFlight.current) return;
    inFlight.current = true;
    setSaving(true);
    setError("");
    try {
      onSaved(await rateOrder(orderId, stars, comment.trim()));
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
      <FlatList
        horizontal
        data={choices}
        keyExtractor={(item) => String(item)}
        keyboardShouldPersistTaps="handled"
        showsHorizontalScrollIndicator={false}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="radio"
            accessibilityLabel={item === 1 ? "1 star" : `${item} stars`}
            accessibilityState={{ checked: stars === item, disabled: saving }}
            disabled={saving}
            onPress={() => setStars(item)}
            style={({ pressed }) => [
              styles.star,
              pressed && styles.starPressed,
            ]}
          >
            <Ionicons
              name={item <= stars ? "star" : "star-outline"}
              color={item <= stars ? colors.primary : colors.muted}
              size={28}
              accessible={false}
            />
          </Pressable>
        )}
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
        disabled={saving || !stars}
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
  star: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
  },
  starPressed: {
    backgroundColor: colors.pale,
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
