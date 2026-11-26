import { useTheme } from "@react-navigation/native";
import { StyleSheet } from "react-native";
import { darkColors, lightColors } from "../constants/theme";

export function createThemedStyles(makeStyles) {
  const lightStyles = StyleSheet.create(makeStyles(lightColors));
  const darkStyles = StyleSheet.create(makeStyles(darkColors));

  return function useThemedStyles() {
    const { colors, dark } = useTheme();
    return { colors, styles: dark ? darkStyles : lightStyles };
  };
}
