const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const doctorRoutes = require("./routes/doctorRoutes");
const patientRoutes = require("./routes/patientRoutes");
const analysisRoutes = require("./routes/analysisRoutes");
const path = require("path");
const uploadRoutes = require("./routes/uploadRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const listEndpoints = require("express-list-endpoints");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.json({ message: "Smart Nail backend is running" });
});

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/doctor", doctorRoutes);
app.use("/api/patient", patientRoutes);
app.use("/api/analysis", analysisRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/uploads", express.static("uploads"));
app.use("/api/appointments", appointmentRoutes);

setTimeout(() => {
    console.log(JSON.stringify(listEndpoints(app), null, 2));
}, 1000);

app.use((err, req, res, next) => {
    return res.status(400).json({
        message: err.message || "Something went wrong"
    });
});

module.exports = app;