import { FlatList, Pressable, Text } from "react-native";
import { createThemedStyles } from "../../hooks/useThemedStyles";

const FilterChips = ({ options, value, onChange }) => {
  const { colors, styles } = useStyles();
  return (
    <FlatList
      horizontal
      showsHorizontalScrollIndicator={false}
      data={options}
      extraData={value}
      keyExtractor={(item) => item.value}
      contentContainerStyle={styles.list}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: value === item.value }}
          onPress={() => onChange(item.value)}
          style={({ pressed }) => [
            styles.chip,
            value === item.value && styles.active,
            pressed && value !== item.value && { backgroundColor: colors.pale },
          ]}
        >
          <Text
            style={[styles.text, value === item.value && styles.activeText]}
          >
            {item.label}
          </Text>
        </Pressable>
      )}
    />
  );
};

export default FilterChips;

const useStyles = createThemedStyles((colors) => ({
  list: {
    gap: 8,
    paddingVertical: 14,
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: "center",
  },
  active: {
    backgroundColor: colors.primaryFill,
    borderColor: colors.primaryFill,
  },
  text: {
    color: colors.text,
    fontWeight: "600",
    fontSize: 14,
  },
  activeText: {
    color: colors.onPrimary,
  },
}));
