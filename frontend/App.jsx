import { useEffect } from "react";
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { Appearance, StyleSheet } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

import { darkColors, lightColors } from "./src/constants/theme";
import { AuthProvider } from "./src/context/AuthContext";
import useAuth from "./src/hooks/useAuth";
import RootNavigator from "./src/navigation/RootNavigator";

const lightTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, ...lightColors, card: lightColors.surface },
};

const darkTheme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, ...darkColors, card: darkColors.surface },
};

const AppNavigation = () => {
  const { user } = useAuth();
  const dark = user?.dark_mode === true;
  const theme = dark ? darkTheme : lightTheme;

  useEffect(() => {
    Appearance.setColorScheme?.(dark ? "dark" : "light");
  }, [dark]);

  return (
    <NavigationContainer theme={theme}>
      <SafeAreaView
        edges={["top"]}
        style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
      >
        <RootNavigator />
      </SafeAreaView>
      <StatusBar style={dark ? "light" : "dark"} />
    </NavigationContainer>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <AppNavigation />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
});
