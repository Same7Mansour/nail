const express = require("express");
const router = express.Router();

const protect = require("../middlewares/authMiddleware");
const authorizeRoles = require("../middlewares/roleMiddleware");
const { getDoctorDashboard } = require("../controllers/doctorDashboardController");

router.get(
    "/dashboard",
    protect,
    authorizeRoles("doctor", "admin"),
    getDoctorDashboard
);

module.exports = router;
