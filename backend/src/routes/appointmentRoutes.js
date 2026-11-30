const express = require("express");
const router = express.Router();

const protect = require("../middlewares/authMiddleware");
const authorizeRoles = require("../middlewares/roleMiddleware");

const {
    createAppointment,
    getMyAppointments,
    getDoctorAppointments,
    getAllAppointments,
    updateAppointmentStatus,
} = require("../controllers/appointmentController");

router.post("/", protect, authorizeRoles("patient"), createAppointment);

router.get("/my", protect, authorizeRoles("patient"), getMyAppointments);

router.get("/doctor", protect, authorizeRoles("doctor"), getDoctorAppointments);

router.get("/", protect, authorizeRoles("admin"), getAllAppointments);

router.put(
    "/:id/status",
    protect,
    authorizeRoles("doctor", "admin"),
    updateAppointmentStatus
);

module.exports = router;