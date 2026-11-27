import { Ionicons } from "@react-native-vector-icons/ionicons";
import { useState } from "react";
import { Switch, Text, View } from "react-native";
import FormScreen, { Action } from "../../components/common/FormScreen";
import { faculties } from "../../constants/faculties";
import useAuth from "../../hooks/useAuth";
import { createThemedStyles } from "../../hooks/useThemedStyles";

const fields = [
  { key: "name", label: "Full name" },
  { key: "email", label: "University email", readOnly: true },
  { key: "account_type", label: "Account type", readOnly: true },
  { key: "faculty", label: "Department", options: faculties, dropdown: true },
  { key: "phone", label: "Phone", maxLength: 32 },
];

const ProfileScreen = ({ navigation }) => {
  const { colors, styles } = useStyles();
  const auth = useAuth();
  const [values, setValues] = useState(auth.user || {});
  const [message, setMessage] = useState("");
  async function save() {
    setMessage("");
    try {
      await auth.updateProfile(values);
      setMessage("Profile saved.");
    } catch {}
  }

  async function changeDarkMode(enabled) {
    setMessage("");
    try {
      await auth.updateDarkMode(enabled);
    } catch {}
  }
  return (
    <FormScreen
      scrollForm
      fieldErrors={auth.fieldErrors}
      headerContent={
        <View style={styles.identity}>
          <View style={styles.avatar}>
            <Ionicons
              name="person"
              size={42}
              color={colors.primary}
              accessible={false}
            />
          </View>
          <Text accessibilityRole="header" style={styles.name}>
            {auth.user?.name}
          </Text>
          {!!auth.user?.university_id && (
            <Text style={styles.id}>ID {auth.user.university_id}</Text>
          )}
        </View>
      }
      fields={fields}
      values={values}
      error={auth.error}
      message={message}
      busy={auth.loading}
      onChange={(key, value) => setValues((old) => ({ ...old, [key]: value }))}
    >
      <Action
        title={auth.loading ? "Saving..." : "Save Profile"}
        disabled={auth.loading}
        onPress={save}
      />
      <View style={styles.appearance}>
        <Text style={styles.settingLabel}>Dark mode</Text>
        <Switch
          accessibilityLabel="Dark mode"
          value={auth.user?.dark_mode === true}
          disabled={auth.loading}
          onValueChange={changeDarkMode}
          trackColor={{ false: colors.gray, true: colors.primaryFill }}
          ios_backgroundColor={colors.gray}
        />
      </View>
      <Action
        variant="secondary"
        title="Saved Delivery Locations"
        onPress={() => navigation.navigate("SavedLocations")}
      />
      <Action
        variant="secondary"
        title="Wallet"
        onPress={() => navigation.navigate("Wallet")}
      />
      <Action
        variant="destructive"
        title="Log Out"
        disabled={auth.loading}
        onPress={auth.logout}
      />
    </FormScreen>
  );
};

export default ProfileScreen;

const useStyles = createThemedStyles((colors) => ({
  identity: {
    alignItems: "center",
    width: "100%",
    gap: 5,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.pale,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 7,
  },
  name: {
    color: colors.text,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "700",
    textAlign: "center",
  },
  id: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  appearance: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: colors.surface,
  },
  settingLabel: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "600",
  },
}));
