const express = require("express");
const router = express.Router();

const {
    createPatientProfile,
    getMyPatientProfile,
    updateMyPatientProfile,
} = require("../controllers/patientController");

const protect = require("../middlewares/authMiddleware");
const allowTo = require("../middlewares/roleMiddleware");

router.post("/profile", protect, allowTo("patient"), createPatientProfile);
router.get("/profile", protect, allowTo("patient"), getMyPatientProfile);
router.put("/profile", protect, allowTo("patient"), updateMyPatientProfile);

module.exports = router;