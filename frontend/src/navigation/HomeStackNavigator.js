import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { navigationOptions } from "../constants/theme";
import HomeScreen from "../screens/home/HomeScreen";
import ProductDetailsScreen from "../screens/store/ProductDetailsScreen";
import StoreScreen from "../screens/store/StoreScreen";

const Stack = createNativeStackNavigator();

const HomeStackNavigator = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        ...navigationOptions,
        headerBackButtonDisplayMode: "minimal",
      }}
    >
      <Stack.Screen
        name="CampusHome"
        component={HomeScreen}
        options={{ title: "Home" }}
      />
      <Stack.Screen name="Store" component={StoreScreen} />
      <Stack.Screen
        name="ProductDetails"
        component={ProductDetailsScreen}
        options={{ title: "Product Details" }}
      />
    </Stack.Navigator>
  );
};

export default HomeStackNavigator;
