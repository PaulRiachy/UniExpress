import { useCallback, useState } from "react";
import { Pressable, Text } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import FormScreen, {
  Action,
  FormLink,
} from "../../components/common/FormScreen";
import useAuth from "../../hooks/useAuth";
import { createThemedStyles } from "../../hooks/useThemedStyles";
import { checkPocketBaseHealth } from "../../services/pocketbase";

const loginFields = [
  { key: "email", label: "University email" },
  { key: "password", label: "Password", secret: true },
];

const connectionLabels = {
  checking: "Checking connection…",
  connected: "Connected",
  unconfigured: "Not configured · Tap to retry",
  error: "Unreachable · Tap to retry",
};

const LoginScreen = ({ navigation, route }) => {
  const auth = useAuth();
  const { styles } = useStyles();
  const [values, setValues] = useState({ email: "", password: "" });
  const [connection, setConnection] = useState("checking");
  const [connectionAttempt, setConnectionAttempt] = useState(0);

  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      setConnection("checking");
      checkPocketBaseHealth({ signal: controller.signal }).then((result) => {
        if (!controller.signal.aborted) setConnection(result.status);
      });
      return () => controller.abort();
    }, [connectionAttempt])
  );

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
      centerContent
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
      bottomContent={
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Checks the connection again"
          disabled={connection === "checking"}
          onPress={() => setConnectionAttempt((value) => value + 1)}
          style={styles.connectionButton}
        >
          <Text accessibilityLiveRegion="polite" style={styles.connectionText}>
            PocketBase · {connectionLabels[connection]}
          </Text>
        </Pressable>
      }
    >
      <Action
        title={auth.loading ? "Signing in..." : "Sign In"}
        disabled={auth.loading}
        onPress={handleSignIn}
      />
      <FormLink
        prompt="No account yet?"
        label="Sign up"
        disabled={auth.loading}
        onPress={handleCreateAccount}
      />
    </FormScreen>
  );
};

export default LoginScreen;

const useStyles = createThemedStyles((colors) => ({
  connectionButton: {
    alignSelf: "center",
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 8,
  },
  connectionText: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
  },
}));
