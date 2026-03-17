const express = require("express");
const router = express.Router();

const protect = require("../middlewares/authMiddleware");
const authorizeRoles = require("../middlewares/roleMiddleware");
const { getAdminDashboard } = require("../controllers/dashboardController");

router.get("/dashboard", protect, authorizeRoles("admin"), getAdminDashboard);

module.exports = router;