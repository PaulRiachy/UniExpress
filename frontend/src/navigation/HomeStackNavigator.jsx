import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { renderScreenWithBack } from "../components/common/ScreenWithBack";
import { navigationOptions } from "../constants/theme";
import HomeScreen from "../screens/home/HomeScreen";
import ProductDetailsScreen from "../screens/store/ProductDetailsScreen";
import StoreScreen from "../screens/store/StoreScreen";

const Stack = createNativeStackNavigator();

const HomeStackNavigator = () => {
  return (
    <Stack.Navigator screenOptions={navigationOptions}>
      <Stack.Screen name="CampusHome" component={HomeScreen} />
      <Stack.Group screenLayout={renderScreenWithBack}>
        <Stack.Screen name="Store" component={StoreScreen} />
        <Stack.Screen name="ProductDetails" component={ProductDetailsScreen} />
      </Stack.Group>
    </Stack.Navigator>
  );
};

export default HomeStackNavigator;
