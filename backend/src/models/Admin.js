const mongoose = require("mongoose");

const adminSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
    },
    password: {
        type: String,
        required: true,
    },
    isEmailVerified: {
        type: Boolean,
        default: false,
    },
    emailVerificationToken: {
        type: String,
        default: "",
    },
    emailVerificationExpiresAt: {
        type: Date,
        default: null,
    },
    passwordResetToken: {
        type: String,
        default: "",
    },
    passwordResetExpiresAt: {
        type: Date,
        default: null,
    },
    role: {
        type: String,
        default: "admin",
        enum: ["admin"],
    },
}, {
    timestamps: true,
    collection: "users",
});

module.exports = mongoose.model("Admin", adminSchema);
