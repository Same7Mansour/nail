const express = require("express");
const router = express.Router();

const protect = require("../middlewares/authMiddleware");
const authorizeRoles = require("../middlewares/roleMiddleware");

const {
    getDoctorDashboard,
    getPatientProfileWithAnalyses,
    getAllPatients,
} = require("../controllers/doctorController");

router.get(
    "/dashboard",
    protect,
    authorizeRoles("doctor", "admin"),
    getDoctorDashboard
);

router.get(
    "/patients",
    protect,
    authorizeRoles("doctor", "admin"),
    getAllPatients
);

router.get(
    "/patients/:patientUserId",
    protect,
    authorizeRoles("doctor", "admin"),
    getPatientProfileWithAnalyses
);

module.exports = router;