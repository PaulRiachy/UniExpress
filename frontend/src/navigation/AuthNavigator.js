import { navigationOptions } from "../constants/theme";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { renderScreenWithBack } from "../components/common/ScreenWithBack";
import LoginScreen from "../screens/auth/LoginScreen";
import SignUpScreen from "../screens/auth/SignUpScreen";

const Stack = createNativeStackNavigator();

const AuthNavigator = () => {
  return (
    <Stack.Navigator initialRouteName="Login" screenOptions={navigationOptions}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen
        name="SignUp"
        component={SignUpScreen}
        layout={renderScreenWithBack}
      />
    </Stack.Navigator>
  );
};

export default AuthNavigator;
