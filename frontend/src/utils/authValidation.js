const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

export function validateLoginForm(form) {
  const errors = {};

  if (!EMAIL_REGEX.test(String(form.email || "").trim())) {
    errors.email = "Enter a valid email address.";
  }

  if (!String(form.password || "").trim()) {
    errors.password = "Password is required.";
  }

  return errors;
}

export function validateForgotPasswordForm(form) {
  const errors = {};

  if (!EMAIL_REGEX.test(String(form.email || "").trim())) {
    errors.email = "Enter a valid email address.";
  }

  return errors;
}

export function validateRegisterForm(form) {
  const errors = {};

  if (String(form.name || "").trim().length < 2) {
    errors.name = "Name must be at least 2 characters.";
  }

  if (!EMAIL_REGEX.test(String(form.email || "").trim())) {
    errors.email = "Enter a valid email address.";
  }

  if (!PASSWORD_REGEX.test(String(form.password || ""))) {
    errors.password = "Password must be at least 8 characters and include letters and numbers.";
  }

  if (String(form.password || "") !== String(form.confirmPassword || "")) {
    errors.confirmPassword = "Passwords do not match.";
  }

  if (form.role === "doctor") {
    if (String(form.specialization || "").trim().length < 2) {
      errors.specialization = "Specialization is required for doctors.";
    }

    if (
      form.experienceYears !== "" &&
      (!Number.isFinite(Number(form.experienceYears)) || Number(form.experienceYears) < 0)
    ) {
      errors.experienceYears = "Experience years must be zero or greater.";
    }
  }

  return errors;
}

export function validateResetPasswordForm(form) {
  const errors = {};

  if (!PASSWORD_REGEX.test(String(form.password || ""))) {
    errors.password = "Password must be at least 8 characters and include letters and numbers.";
  }

  if (String(form.password || "") !== String(form.confirmPassword || "")) {
    errors.confirmPassword = "Passwords do not match.";
  }

  return errors;
}
