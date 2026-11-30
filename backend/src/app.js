const express = require("express");
const cors = require("cors");
const path = require("path");
const authRoutes = require("./routes/authRoutes");
const adminDashboardRoutes = require("./routes/adminDashboardRoutes");
const doctorDashboardRoutes = require("./routes/doctorDashboardRoutes");
const doctorRoutes = require("./routes/doctorRoutes");
const patientProfileRoutes = require("./routes/patientProfileRoutes");
const patientRoutes = require("./routes/patientRoutes");
const analysisRoutes = require("./routes/analysisRoutes");
const postRoutes = require("./routes/postRoutes");
const videoRoutes = require("./routes/videoRoutes");
const reportRoutes = require("./routes/reportRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const publicRoutes = require("./routes/publicRoutes");
const conversationRoutes = require("./routes/conversationRoutes");
const aiRoutes = require("./routes/aiRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.status(200).json({
        message: "Nail Health API is running",
    });
});

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminDashboardRoutes);
app.use("/api/doctor", doctorDashboardRoutes);
app.use("/api/doctor", doctorRoutes);
app.use("/api/patient", patientProfileRoutes);
app.use("/api/patient", patientRoutes);
app.use("/api/analysis", analysisRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/videos", videoRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/uploads", express.static(path.resolve(__dirname, "../uploads")));
app.use("/api/appointments", appointmentRoutes);
app.use("/api/public", publicRoutes);
app.use("/api/conversations", conversationRoutes);
app.use("/api/ai", aiRoutes);

app.use((err, req, res, next) => {
    const statusCode = err.statusCode || 400;

    return res.status(statusCode).json({
        success: false,
        message: err.message || "Something went wrong",
        error: err.details || "",
    });
});

module.exports = app;
