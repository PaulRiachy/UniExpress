import { navigationOptions } from "../constants/theme";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useTheme } from "@react-navigation/native";
import { StyleSheet } from "react-native";
import HomeStackNavigator from "./HomeStackNavigator";
import CartScreen from "../screens/checkout/CartScreen";
import OrderHistoryScreen from "../screens/orders/OrderHistoryScreen";
import ProfileScreen from "../screens/profile/ProfileScreen";
import useCart from "../hooks/useCart";

const Tab = createBottomTabNavigator();
const tabIcons = {
  Home: "home",
  Cart: "cart",
  Orders: "receipt",
  Profile: "person",
};

const MainTabNavigator = () => {
  const { colors } = useTheme();
  const { itemCount } = useCart();

  return (
    <Tab.Navigator
      backBehavior="history"
      screenOptions={({ route }) => ({
        ...navigationOptions,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
        sceneStyle: { backgroundColor: colors.background },
        tabBarIcon: ({ color, focused, size }) => (
          <Ionicons
            accessible={false}
            name={
              focused ? tabIcons[route.name] : `${tabIcons[route.name]}-outline`
            }
            color={color}
            size={size}
          />
        ),
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeStackNavigator}
        options={{
          popToTopOnBlur: false,
          tabBarRepeatedPressBehavior: { popToTop: true },
        }}
      />
      <Tab.Screen
        name="Cart"
        component={CartScreen}
        options={{
          tabBarBadge: itemCount || undefined,
          tabBarBadgeStyle: styles.cartBadge,
        }}
      />
      <Tab.Screen name="Orders" component={OrderHistoryScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
};

export default MainTabNavigator;

const styles = StyleSheet.create({
  cartBadge: {
    fontSize: 12,
    height: 15,
    minWidth: 15,
    lineHeight: 15,
    borderRadius: 7.5,
    paddingHorizontal: 3,
    includeFontPadding: false,
  },
});
