import { Ionicons } from "@react-native-vector-icons/ionicons";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { createThemedStyles } from "../../hooks/useThemedStyles";

const ScreenWithBack = ({ navigation, children }) => {
  const { colors, styles } = useStyles();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Go back"
        onPress={() => navigation.goBack()}
        style={[styles.back, { marginLeft: 16 + insets.left }]}
      >
        {({ pressed }) => (
          <View style={[styles.icon, pressed && styles.pressed]}>
            <Ionicons
              name="chevron-back"
              size={22}
              color={colors.primary}
              accessible={false}
            />
          </View>
        )}
      </Pressable>
      {children}
    </View>
  );
};

export const renderScreenWithBack = ({ navigation, children }) => (
  <ScreenWithBack navigation={navigation}>{children}</ScreenWithBack>
);

const useStyles = createThemedStyles((colors) => ({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  back: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  icon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.pale,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    backgroundColor: colors.gray,
  },
}));
