import { ActivityIndicator } from "react-native";
import useAuth from "../hooks/useAuth";
import { CartProvider } from "../context/CartContext";
import AuthNavigator from "./AuthNavigator";
import MainStackNavigator from "./MainStackNavigator";
const RootNavigator = () => {
  const { user, ready } = useAuth();
  if (!ready)
    return <ActivityIndicator accessibilityLabel="Restoring authentication" />;
  if (!user) return <AuthNavigator />;

  return (
    <CartProvider key={user.id}>
      <MainStackNavigator />
    </CartProvider>
  );
};

export default RootNavigator;
