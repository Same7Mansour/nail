const express = require("express");
const router = express.Router();

const protect = require("../middlewares/authMiddleware");
const allowTo = require("../middlewares/roleMiddleware");
const {
    createPatientProfile,
    getMyPatientProfile,
    updateMyPatientProfile,
} = require("../controllers/patientProfileController");

router.post("/profile", protect, allowTo("patient"), createPatientProfile);
router.get("/profile", protect, allowTo("patient"), getMyPatientProfile);
router.put("/profile", protect, allowTo("patient"), updateMyPatientProfile);

module.exports = router;
