import { navigationOptions } from "../constants/theme";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import MainTabNavigator from "./MainTabNavigator";
import PrintingScreen from "../screens/printing/PrintingScreen";
import CheckoutScreen from "../screens/checkout/CheckoutScreen";
import OrderTrackingScreen from "../screens/orders/OrderTrackingScreen";
import WalletScreen from "../screens/profile/WalletScreen";
import SavedLocationsScreen from "../screens/profile/SavedLocationsScreen";

const Stack = createNativeStackNavigator();

const MainStackNavigator = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        ...navigationOptions,
        headerBackButtonDisplayMode: "minimal",
      }}
    >
      <Stack.Screen
        name="MainTabs"
        component={MainTabNavigator}
        options={{ headerShown: false }}
      />
      <Stack.Screen name="Printing" component={PrintingScreen} />
      <Stack.Screen name="Checkout" component={CheckoutScreen} />
      <Stack.Screen
        name="OrderTracking"
        component={OrderTrackingScreen}
        options={{ title: "Order Tracking" }}
      />
      <Stack.Screen name="Wallet" component={WalletScreen} />
      <Stack.Screen
        name="SavedLocations"
        component={SavedLocationsScreen}
        options={{ title: "Saved Locations" }}
      />
    </Stack.Navigator>
  );
};

export default MainStackNavigator;
