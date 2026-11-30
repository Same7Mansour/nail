const mongoose = require("mongoose");

const reportSchema = new mongoose.Schema({
    doctor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Doctor",
        required: true,
    },
    patient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Patient",
        required: true,
    },
    analysis: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Analysis",
        default: null,
    },
    result: {
        type: String,
        default: "",
        trim: true,
    },
    notes: {
        type: String,
        default: "",
        trim: true,
    },
    date: {
        type: Date,
        default: Date.now,
    },
}, { timestamps: true });

module.exports = mongoose.model("Report", reportSchema);
