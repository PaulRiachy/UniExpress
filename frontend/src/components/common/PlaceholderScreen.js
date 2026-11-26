import { createThemedStyles } from "../../hooks/useThemedStyles";
import { Action } from "./FormScreen";
import { FlatList, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const PlaceholderScreen = ({
  title,
  description,
  actions = [],
  headerContent,
}) => {
  const { styles } = useStyles();
  const insets = useSafeAreaInsets();

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        {
          paddingLeft: 24 + insets.left,
          paddingRight: 24 + insets.right,
          paddingBottom: 24 + insets.bottom,
          width: "100%",
          maxWidth: 560,
          alignSelf: "center",
        },
      ]}
      data={actions}
      keyExtractor={(item) => item.label}
      ListHeaderComponent={
        <View style={styles.introduction}>
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
          <Text style={styles.description}>{description}</Text>
          <Text style={styles.note}>
            Application features are still placeholders.
          </Text>
          {headerContent}
        </View>
      }
      renderItem={({ item }) => (
        <View style={{ marginBottom: 12 }}>
          <Action
            title={item.label}
            onPress={item.onPress}
            disabled={item.disabled}
          />
        </View>
      )}
    />
  );
};

export default PlaceholderScreen;

const useStyles = createThemedStyles((colors) => ({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingTop: 28,
    flexGrow: 1,
  },
  introduction: {
    marginBottom: 24,
  },
  title: {
    textAlign: "center",
    color: colors.primary,
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 12,
  },
  description: {
    textAlign: "center",
    color: colors.muted,
    fontSize: 17,
    lineHeight: 26,
  },
  note: {
    textAlign: "center",
    color: colors.muted,
    fontSize: 14,
    lineHeight: 22,
    marginTop: 16,
  },
  button: {
    backgroundColor: colors.primaryFill,
    borderRadius: 10,
    padding: 16,
    minHeight: 48,
    marginBottom: 12,
  },
  pressed: {
    opacity: 0.75,
  },
  buttonText: {
    color: colors.onPrimary,
    fontSize: 16,
    fontWeight: "600",
  },
}));
