const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;
const PHONE_REGEX = /^[+\d\s()-]{7,20}$/;

const buildValidationResult = (errors) => {
    const filteredEntries = Object.entries(errors).filter(([, value]) => value);
    if (!filteredEntries.length) {
        return null;
    }

    return {
        message: "Please fix the highlighted fields.",
        errors: Object.fromEntries(filteredEntries),
    };
};

const isValidEmail = (email = "") => EMAIL_REGEX.test(String(email).trim());

const isStrongPassword = (password = "") =>
    PASSWORD_REGEX.test(String(password));

const validateRegister = (body = {}, role = "patient") => {
    const errors = {};
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const phone = String(body.phone || "").trim();
    const specialization = String(body.specialization || "").trim();
    const experienceYears =
        body.experienceYears === "" || body.experienceYears === undefined
            ? null
            : Number(body.experienceYears);

    if (name.length < 2) {
        errors.name = "Name must be at least 2 characters.";
    }

    if (!isValidEmail(email)) {
        errors.email = "Enter a valid email address.";
    }

    if (!isStrongPassword(password)) {
        errors.password =
            "Password must be at least 8 characters and include letters and numbers.";
    }

    if (role === "doctor") {
        if (phone && !PHONE_REGEX.test(phone)) {
            errors.phone = "Enter a valid phone number.";
        }

        if (specialization.length < 2) {
            errors.specialization = "Specialization is required for doctors.";
        }

        if (
            experienceYears !== null &&
            (!Number.isFinite(experienceYears) || experienceYears < 0)
        ) {
            errors.experienceYears =
                "Experience years must be zero or greater.";
        }
    }

    return buildValidationResult(errors);
};

const validateLogin = (body = {}) => {
    const errors = {};
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!isValidEmail(email)) {
        errors.email = "Enter a valid email address.";
    }

    if (!password.trim()) {
        errors.password = "Password is required.";
    }

    return buildValidationResult(errors);
};

const validateForgotPassword = (body = {}) => {
    const errors = {};
    const email = String(body.email || "").trim().toLowerCase();

    if (!isValidEmail(email)) {
        errors.email = "Enter a valid email address.";
    }

    return buildValidationResult(errors);
};

const validateResetPassword = (body = {}) => {
    const errors = {};
    const token = String(body.token || "").trim();
    const password = String(body.password || "");

    if (!token) {
        errors.token = "Reset token is required.";
    }

    if (!isStrongPassword(password)) {
        errors.password =
            "Password must be at least 8 characters and include letters and numbers.";
    }

    return buildValidationResult(errors);
};

module.exports = {
    isValidEmail,
    isStrongPassword,
    validateRegister,
    validateLogin,
    validateForgotPassword,
    validateResetPassword,
};
