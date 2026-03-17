const isValidEmail = (email) => {
    return /\S+@\S+\.\S+/.test(email);
};

const validateRegister = (body) => {
    const { name, email, password, role } = body;

    if (!name || !email || !password) {
        return "Name, email, and password are required";
    }

    if (!isValidEmail(email)) {
        return "Invalid email format";
    }

    if (password.length < 6) {
        return "Password must be at least 6 characters";
    }

    const allowedRoles = ["admin", "doctor", "patient"];
    if (role && !allowedRoles.includes(role)) {
        return "Invalid role";
    }

    return null;
};

const validateLogin = (body) => {
    const { email, password } = body;

    if (!email || !password) {
        return "Email and password are required";
    }

    return null;
};

module.exports = {
    validateRegister,
    validateLogin
};