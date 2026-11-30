const express = require("express");
const router = express.Router();
const protect = require("../middlewares/authMiddleware");
const authorizeRoles = require("../middlewares/roleMiddleware");
const {
    registerDoctor,
    loginDoctor,
    getPatientProfileWithAnalyses,
    getAllPatients,
    getMyDoctorProfile,
    updateMyDoctorProfile,
} = require("../controllers/doctorController");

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
router.get(
    "/profile",
    protect,
    authorizeRoles("doctor"),
    getMyDoctorProfile
);
router.put(
    "/profile",
    protect,
    authorizeRoles("doctor"),
    updateMyDoctorProfile
);
router.post("/register", registerDoctor);
router.post("/login", loginDoctor);

module.exports = router;
