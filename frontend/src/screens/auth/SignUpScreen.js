import { useState } from "react";

import FormScreen, {
  Action,
  FormLink,
} from "../../components/common/FormScreen";
import { faculties } from "../../constants/faculties";
import useAuth from "../../hooks/useAuth";
import {
  registrationErrors,
  revalidateRegistrationFields,
} from "../../utils/validation";

const signUpFields = [
  { key: "name", label: "Full name" },
  { key: "email", label: "University email" },
  { key: "university_id", label: "University ID", maxLength: 32 },
  { key: "faculty", label: "Department", options: faculties, dropdown: true },
  { key: "account_type", label: "Account type", options: ["student", "staff"] },
  { key: "phone", label: "Phone number", maxLength: 32 },
  { key: "password", label: "Password (8 characters minimum)", secret: true },
  { key: "passwordConfirm", label: "Confirm password", secret: true },
];

const SignUpScreen = ({ navigation }) => {
  const auth = useAuth();
  const [values, setValues] = useState({ account_type: "student" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitAttempt, setSubmitAttempt] = useState(0);

  const handleChange = (key, value) => {
    const next = { ...values, [key]: value };
    setValues(next);
    if (submitAttempt) {
      setErrors((previous) =>
        revalidateRegistrationFields(previous, next, key)
      );
    }
  };

  const handleSubmit = async () => {
    setSubmitAttempt((count) => count + 1);
    setFormError("");
    const invalid = registrationErrors(values);
    setErrors(invalid);
    if (Object.keys(invalid).length) return;

    try {
      await auth.register(values);
      navigation.popTo("Login", { registered: true });
    } catch (error) {
      const validationErrors = error.fieldErrors || {};
      setErrors(validationErrors);
      if (!Object.keys(validationErrors).length) {
        setFormError(error.message);
      }
    }
  };

  const handleBackToLogin = () => {
    auth.clearError();
    navigation.popTo("Login");
  };

  return (
    <FormScreen
      scrollForm
      fieldErrors={errors}
      errorAttempt={submitAttempt}
      title="Sign Up"
      fields={signUpFields}
      values={values}
      busy={auth.loading}
      error={formError}
      onChange={handleChange}
    >
      <Action
        title={auth.loading ? "Creating account..." : "Create Account"}
        disabled={auth.loading}
        onPress={handleSubmit}
      />
      <FormLink
        prompt="Already have an account?"
        label="Log in"
        disabled={auth.loading}
        onPress={handleBackToLogin}
      />
    </FormScreen>
  );
};

export default SignUpScreen;
