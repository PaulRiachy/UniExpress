import { useEffect, useRef, useState } from "react";
import {
  FlatList,
  ScrollView,
  View,
  Text,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { createThemedStyles } from "../../hooks/useThemedStyles";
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
  headerContent,
  bottomContent,
  error,
  fieldErrors = {},
  message,
  busy,
  scrollForm = false,
  centerContent = false,
  errorAttempt = 0,
}) => {
  const { styles } = useStyles();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef(null);
  const inputRefs = useRef({});
  const fieldPositions = useRef({});
  const lastFocusedField = useRef(null);
  const [focusedField, setFocusedField] = useState(null);
  const centerForm = scrollForm && centerContent;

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
      {headerContent ?? (
        <>
          <Text style={styles.brand}>UniExpress</Text>
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
        </>
      )}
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
  const bottom = bottomContent && (
    <View style={[styles.bottomContent, centerForm && styles.centeredBottom]}>
      {bottomContent}
    </View>
  );
  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={insets.top}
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
          {centerForm && <View style={styles.centerSpacer} />}
          {introduction}
          {fields.map(renderField)}
          {footer}
          {centerForm && <View style={styles.centerSpacer} />}
          {bottom}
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
          ListFooterComponent={
            bottom ? (
              <>
                {footer}
                {bottom}
              </>
            ) : (
              footer
            )
          }
          ListFooterComponentStyle={bottom ? styles.growingFooter : undefined}
        />
      )}
    </KeyboardAvoidingView>
  );
};

export function FormLink({ prompt, label, disabled, onPress }) {
  const { styles } = useStyles();

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${prompt} ${label}`}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.formLink, pressed && styles.linkPressed]}
    >
      <Text style={styles.linkPrompt}>
        {prompt}{" "}
        <Text style={[styles.linkText, disabled && styles.disabledLink]}>
          {label}
        </Text>
      </Text>
    </Pressable>
  );
}

export function Action({
  title,
  onPress,
  disabled,
  variant = "primary",
  compact = false,
  accessibilityLabel,
}) {
  const { colors, styles } = useStyles();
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

const useStyles = createThemedStyles((colors) => ({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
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
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: colors.primary,
    marginTop: 12,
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
    backgroundColor: colors.surface,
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
  bottomContent: {
    marginTop: "auto",
    paddingTop: 20,
  },
  centerSpacer: {
    flexGrow: 1,
  },
  centeredBottom: {
    marginTop: 0,
  },
  growingFooter: {
    flexGrow: 1,
  },
  formLink: {
    alignSelf: "center",
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 8,
  },
  linkPrompt: {
    color: colors.muted,
    fontSize: 14,
    textAlign: "center",
  },
  linkText: {
    color: colors.primary,
    fontWeight: "700",
    textDecorationLine: "underline",
  },
  disabledLink: {
    color: colors.muted,
  },
  linkPressed: {
    opacity: 0.7,
  },
  button: {
    minHeight: 48,
    borderRadius: 8,
    padding: 14,
    backgroundColor: colors.primaryFill,
    alignItems: "center",
    justifyContent: "center",
  },
  compactButton: {
    minHeight: 36,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  secondary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  destructive: {
    backgroundColor: colors.errorSurface,
    borderColor: colors.error,
  },
  destructivePressed: {
    backgroundColor: colors.errorPressed,
  },
  destructiveText: {
    color: colors.error,
  },
  disabled: {
    backgroundColor: colors.disabledSurface,
    borderColor: colors.gray,
  },
  buttonText: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.onPrimary,
    textAlign: "center",
  },
  compactButtonText: {
    fontSize: 14,
  },
}));
