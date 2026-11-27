import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@react-native-vector-icons/ionicons";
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
  const { colors, styles } = useStyles();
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
      headerContent={
        <View style={styles.welcome}>
          <View style={styles.logo}>
            <Ionicons
              name="bag-handle-outline"
              size={29}
              color={colors.onPrimary}
              accessible={false}
            />
          </View>
          <Text style={styles.brand}>UniExpress</Text>
          <Text style={styles.intro}>
            Order from campus stores and get delivery to your classroom during a
            break.
          </Text>
          <Text accessibilityRole="header" style={styles.title}>
            Login
          </Text>
        </View>
      }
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
  welcome: { alignItems: "center", gap: 8 },
  logo: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: colors.primaryFill,
    alignItems: "center",
    justifyContent: "center",
  },
  brand: { fontSize: 24, fontWeight: "800", color: colors.primary },
  intro: {
    maxWidth: 300,
    color: colors.muted,
    textAlign: "center",
    fontSize: 14,
    lineHeight: 20,
  },
  title: {
    color: colors.primary,
    fontSize: 28,
    fontWeight: "700",
    marginTop: 4,
  },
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
