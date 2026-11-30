const mongoose = require("mongoose");

const clinicLocationSchema = new mongoose.Schema({
    type: {
        type: String,
        enum: ["Point"],
    },
    coordinates: {
        // [lng, lat]
        type: [Number],
    },
}, { _id: false });

const doctorSchema = new mongoose.Schema({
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
    googleId: {
        type: String,
        default: "",
        trim: true,
    },
    isEmailVerified: {
        type: Boolean,
        default: true,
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
    profileImage: {
        type: String,
        default: "",
        trim: true,
    },
    phone: {
        type: String,
        trim: true,
    },
    specialization: {
        type: String,
        trim: true,
    },
    experienceYears: {
        type: Number,
        default: 0,
    },
    clinicAddress: {
        type: String,
        default: "",
        trim: true,
    },
    clinicLocation: {
        type: clinicLocationSchema,
        default: undefined,
    },
    workingHours: {
        type: String,
        default: "",
        trim: true,
    },
    acceptingAppointments: {
        type: Boolean,
        default: false,
    },
    offersPaidConsultations: {
        type: Boolean,
        default: false,
    },
    consultationFee: {
        type: Number,
        default: 0,
        min: 0,
    },
}, { timestamps: true });

// Enables geo queries for nearby clinics.
doctorSchema.index({ clinicLocation: "2dsphere" });

module.exports = mongoose.model("Doctor", doctorSchema);