const mongoose = require("mongoose");

const analysisSchema = new mongoose.Schema({
    patient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },

    imageUrl: {
        type: String,
        required: true,
    },

    status: {
        type: String,
        enum: ["pending", "reviewed"],
        default: "pending",
    },

    result: {
        type: String,
        default: "",
    },

    doctorReview: {
        type: String,
        default: "",
    },

    reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Doctor",
        default: null,
    },
}, { timestamps: true });

module.exports = mongoose.model("Analysis", analysisSchema);