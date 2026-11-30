const express = require("express");
const router = express.Router();

const protect = require("../middlewares/authMiddleware");
const authorizeRoles = require("../middlewares/roleMiddleware");
const {
    deleteDoctorUser,
    deletePatientUser,
    getAdminDashboard,
    getAdminUsers,
    promotePatientToDoctor,
} = require("../controllers/adminDashboardController");

router.get("/dashboard", protect, authorizeRoles("admin"), getAdminDashboard);
router.get("/users", protect, authorizeRoles("admin"), getAdminUsers);
router.delete("/users/doctors/:doctorId", protect, authorizeRoles("admin"), deleteDoctorUser);
router.delete("/users/patients/:patientId", protect, authorizeRoles("admin"), deletePatientUser);
router.post("/users/patients/:patientId/promote", protect, authorizeRoles("admin"), promotePatientToDoctor);

module.exports = router;
