import { useEffect, useRef, useState } from "react";
import {
  FlatList,
  ScrollView,
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { colors, universityName } from "../../constants/theme";
import SingleSelect from "./SingleSelect";
import DropdownSelect from "./DropdownSelect";

const keyboardTypes = {
  email: "email-address",
  phone: "phone-pad",
};

const autocompleteTypes = {
  name: "name",
  phone: "tel",
};

const dismissKeyboardOnBackgroundTap = (event) => {
  if (event.target === event.currentTarget) {
    Keyboard.dismiss();
  }
};

const FormScreen = ({
  title,
  fields = [],
  values = {},
  onChange,
  children,
  error,
  fieldErrors = {},
  message,
  busy,
  scrollForm = false,
  errorAttempt = 0,
}) => {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const scrollRef = useRef(null);
  const inputRefs = useRef({});
  const fieldPositions = useRef({});
  const lastFocusedField = useRef(null);
  const [focusedField, setFocusedField] = useState(null);

  function revealField(key) {
    const fieldPosition = fieldPositions.current[key];
    if (scrollForm && fieldPosition !== undefined) {
      scrollRef.current?.scrollTo({
        y: Math.max(0, fieldPosition - 16),
        animated: true,
      });
    }
  }

  useEffect(() => {
    const keyboardSubscription = Keyboard.addListener("keyboardDidShow", () =>
      revealField(lastFocusedField.current)
    );
    return () => keyboardSubscription.remove();
  }, [scrollForm]);

  useEffect(() => {
    if (!errorAttempt || busy) return;
    const firstInvalidField = fields.find((item) => fieldErrors[item.key]);
    if (firstInvalidField) revealField(firstInvalidField.key);
  }, [errorAttempt, busy]);

  function getAutoComplete(item) {
    if (item.key === "email") return "email";
    if (item.secret) {
      return title === "Sign Up" ? "new-password" : "current-password";
    }
    return autocompleteTypes[item.key] ?? "off";
  }

  const introduction = (
    <View style={styles.intro}>
      <Text style={styles.brand}>UniExpress</Text>
      <Text style={styles.identity}>{universityName}</Text>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <Text style={styles.subtitle}>Your campus, closer.</Text>
      {!!message && <Text style={styles.message}>{message}</Text>}
    </View>
  );
  const renderField = (item, index) => {
    const { key, label } = item;
    const fieldError = fieldErrors[key];
    const recordPosition = (event) => {
      fieldPositions.current[key] = event.nativeEvent.layout.y;
    };
    const changeValue = (value) => onChange(key, value);

    if (item.options) {
      const Selector = item.dropdown ? DropdownSelect : SingleSelect;
      return (
        <View key={key} style={styles.field} onLayout={recordPosition}>
          <Selector
            label={label}
            options={item.options}
            value={values[key]}
            onChange={changeValue}
            disabled={busy || item.options.length === 0}
            disabledOptions={item.disabledOptions}
            error={fieldError}
          />
        </View>
      );
    }
    const nextField = fields
      .slice(index + 1)
      .find((field) => !field.readOnly && !field.options);
    const usePlainInput =
      item.secret || ["email", "university_id", "phone"].includes(key);

    const handleFocus = () => {
      lastFocusedField.current = key;
      setFocusedField(key);
      revealField(key);
    };

    const handleSubmitEditing = () => {
      if (nextField) {
        inputRefs.current[nextField.key]?.focus();
      } else {
        Keyboard.dismiss();
      }
    };

    return (
      <View key={key} style={styles.field} onLayout={recordPosition}>
        <Text style={styles.label}>{label}</Text>
        <TextInput
          ref={(node) => {
            inputRefs.current[key] = node;
          }}
          accessibilityLabel={label}
          style={[
            styles.input,
            focusedField === key && styles.focused,
            item.readOnly && styles.readOnly,
            fieldError && styles.invalid,
          ]}
          editable={!busy && !item.readOnly}
          value={values[key] || ""}
          onChangeText={changeValue}
          onFocus={handleFocus}
          onBlur={() => setFocusedField(null)}
          secureTextEntry={item.secret}
          autoCapitalize={usePlainInput ? "none" : "words"}
          autoCorrect={!usePlainInput}
          autoComplete={getAutoComplete(item)}
          keyboardType={item.keyboardType ?? keyboardTypes[key] ?? "default"}
          returnKeyType={nextField ? "next" : "done"}
          submitBehavior="submit"
          onSubmitEditing={handleSubmitEditing}
          maxLength={item.maxLength || (item.secret ? 128 : 120)}
        />
        {!!fieldError && (
          <Text accessibilityRole="alert" style={styles.error}>
            {fieldError}
          </Text>
        )}
      </View>
    );
  };

  const contentStyle = [
    styles.content,
    {
      paddingLeft: 24 + insets.left,
      paddingRight: 24 + insets.right,
      paddingBottom: 24 + insets.bottom,
    },
  ];

  const footer = (
    <View style={styles.footer}>
      {!!error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}
      {children}
    </View>
  );
  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={headerHeight}
    >
      {scrollForm ? (
        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={contentStyle}
          keyboardShouldPersistTaps="handled"
          onTouchEnd={dismissKeyboardOnBackgroundTap}
          keyboardDismissMode={
            Platform.OS === "ios" ? "interactive" : "on-drag"
          }
        >
          {introduction}
          {fields.map(renderField)}
          {footer}
        </ScrollView>
      ) : (
        <FlatList
          keyboardShouldPersistTaps="handled"
          onTouchEnd={dismissKeyboardOnBackgroundTap}
          keyboardDismissMode="on-drag"
          data={fields}
          keyExtractor={(item) => item.key}
          contentContainerStyle={contentStyle}
          ListHeaderComponent={introduction}
          renderItem={({ item, index }) => renderField(item, index)}
          ListFooterComponent={footer}
        />
      )}
    </KeyboardAvoidingView>
  );
};
export function Action({
  title,
  onPress,
  disabled,
  variant = "primary",
  compact = false,
  accessibilityLabel,
}) {
  const isDestructive = variant === "destructive";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      hitSlop={compact ? { top: 4, bottom: 4 } : undefined}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        compact && styles.compactButton,
        variant !== "primary" && styles.secondary,
        variant === "text" && { borderWidth: 0 },
        pressed && {
          backgroundColor:
            variant === "primary" ? colors.primaryPressed : colors.pale,
        },
        isDestructive && styles.destructive,
        isDestructive && pressed && styles.destructivePressed,
        disabled && styles.disabled,
      ]}
    >
      <Text
        style={[
          styles.buttonText,
          variant !== "primary" && {
            fontSize: 16,
            fontWeight: "600",
            color: colors.primary,
          },
          isDestructive && styles.destructiveText,
          compact && styles.compactButtonText,
          disabled && { color: colors.muted },
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
}

export default FormScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.white,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingTop: 24,
    flexGrow: 1,
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
  },
  intro: {
    marginBottom: 24,
    alignItems: "center",
  },
  brand: {
    fontSize: 24,
    fontWeight: "800",
    color: colors.primary,
  },
  identity: {
    fontSize: 14,
    lineHeight: 22,
    color: colors.muted,
    marginTop: 4,
    textAlign: "center",
    flexShrink: 1,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: colors.primary,
    marginTop: 24,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    color: colors.muted,
    marginTop: 8,
    textAlign: "center",
  },
  field: {
    marginBottom: 16,
  },
  label: {
    color: colors.text,
    fontWeight: "600",
    fontSize: 15,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    marginTop: 8,
    color: colors.text,
    backgroundColor: colors.white,
    fontSize: 16,
  },
  focused: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  invalid: {
    borderColor: colors.error,
  },
  readOnly: {
    backgroundColor: colors.pale,
    color: colors.muted,
  },
  error: {
    color: colors.error,
    marginTop: 8,
    fontSize: 14,
    lineHeight: 20,
  },
  message: {
    color: colors.primary,
    marginTop: 16,
  },
  footer: {
    gap: 12,
  },
  button: {
    minHeight: 48,
    borderRadius: 8,
    padding: 14,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  compactButton: {
    minHeight: 36,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  secondary: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  destructive: {
    backgroundColor: "#FFF0ED",
    borderColor: colors.error,
  },
  destructivePressed: {
    backgroundColor: "#FCE2DD",
  },
  destructiveText: {
    color: colors.error,
  },
  disabled: {
    backgroundColor: "#ECEDEE",
    borderColor: colors.gray,
  },
  buttonText: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.white,
    textAlign: "center",
  },
  compactButtonText: {
    fontSize: 14,
  },
});
