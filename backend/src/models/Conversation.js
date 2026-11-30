const mongoose = require("mongoose");

const conversationSchema = new mongoose.Schema({
    patient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Patient",
        required: true,
    },
    doctor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Doctor",
        required: true,
    },
    subject: {
        type: String,
        required: true,
        trim: true,
        maxlength: 180,
    },
    category: {
        type: String,
        enum: ["standard", "emergency", "paid_consultation"],
        default: "standard",
    },
    emergencyLevel: {
        type: String,
        enum: ["normal", "urgent", "critical"],
        default: "normal",
    },
    status: {
        type: String,
        enum: ["open", "reported", "closed", "resolved"],
        default: "open",
    },
    reportStatus: {
        type: String,
        enum: ["none", "pending", "reviewed", "resolved"],
        default: "none",
    },
    reportReason: {
        type: String,
        default: "",
        trim: true,
        maxlength: 1200,
    },
    reportedByRole: {
        type: String,
        enum: ["", "patient", "doctor"],
        default: "",
    },
    reportedAt: {
        type: Date,
        default: null,
    },
    adminReviewNotes: {
        type: String,
        default: "",
        trim: true,
        maxlength: 1200,
    },
    consultationFee: {
        type: Number,
        default: 0,
        min: 0,
    },
    paidAt: {
        type: Date,
        default: null,
    },
    paymentMethod: {
        type: String,
        default: "",
        trim: true,
        maxlength: 120,
    },
    paymentStatus: {
        type: String,
        enum: ["not_required", "pending", "paid", "refunded", "cancelled"],
        default: "not_required",
    },
    lastMessageAt: {
        type: Date,
        default: Date.now,
    },
    lastMessagePreview: {
        type: String,
        default: "",
        trim: true,
        maxlength: 240,
    },
}, { timestamps: true });

conversationSchema.index({ patient: 1, lastMessageAt: -1 });
conversationSchema.index({ doctor: 1, lastMessageAt: -1 });
conversationSchema.index({ reportStatus: 1, category: 1, lastMessageAt: -1 });

module.exports = mongoose.model("Conversation", conversationSchema);
