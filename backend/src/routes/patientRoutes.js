const express = require("express");
const router = express.Router();
const protect = require("../middlewares/authMiddleware");
const allowTo = require("../middlewares/roleMiddleware");
const {
    getPatientTest,
    postPatientTest,
    registerPatient,
    loginPatient,
} = require("../controllers/patientController");
const {
    getDoctorsForPatient,
    getNearbyDoctors,
} = require("../controllers/patientDoctorsController");

router.get("/test", getPatientTest);
router.post("/test", postPatientTest);
router.post("/register", registerPatient);
router.post("/login", loginPatient);
router.get("/doctors", protect, allowTo("patient"), getDoctorsForPatient);
router.get("/doctors/nearby", protect, allowTo("patient"), getNearbyDoctors);

module.exports = router;
