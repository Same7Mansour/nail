const express = require("express");
const router = express.Router();

const {
    registerAdmin,
    loginAdmin,
    registerDoctor,
    loginDoctor,
    registerPatient,
    loginPatient,
    forgotPassword,
} = require("../controllers/authController");

// Admin
router.post("/admin/register", registerAdmin);
router.post("/admin/login", loginAdmin);

// Doctor
router.post("/doctor/register", registerDoctor);
router.post("/doctor/login", loginDoctor);

// Patient
router.post("/patient/register", registerPatient);
router.post("/patient/login", loginPatient);

// Forgot Password (admin | doctor | patient)
router.post("/:role/forgot-password", forgotPassword);

module.exports = router;
