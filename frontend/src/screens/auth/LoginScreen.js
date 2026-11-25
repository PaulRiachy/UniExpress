import { useState } from "react";
import FormScreen, { Action } from "../../components/common/FormScreen";
import useAuth from "../../hooks/useAuth";

const loginFields = [
  { key: "email", label: "University email" },
  { key: "password", label: "Password", secret: true },
];

const LoginScreen = ({ navigation, route }) => {
  const auth = useAuth();
  const [values, setValues] = useState({ email: "", password: "" });

  const handleChange = (key, value) => {
    setValues((previous) => ({ ...previous, [key]: value }));
  };

  const handleSignIn = async () => {
    try {
      await auth.login(values.email, values.password);
    } catch {
      // AuthContext supplies the error shown by the form.
    }
  };

  const handleCreateAccount = () => {
    auth.clearError();
    navigation.navigate("SignUp");
  };

  return (
    <FormScreen
      scrollForm
      fieldErrors={auth.fieldErrors}
      title="Login"
      fields={loginFields}
      values={values}
      onChange={handleChange}
      error={auth.error}
      busy={auth.loading}
      message={
        route.params?.registered ? "Account created. Please sign in." : ""
      }
    >
      <Action
        title={auth.loading ? "Signing in..." : "Sign In"}
        disabled={auth.loading}
        onPress={handleSignIn}
      />
      <Action
        variant="text"
        title="Create Account"
        disabled={auth.loading}
        onPress={handleCreateAccount}
      />
    </FormScreen>
  );
};

export default LoginScreen;
