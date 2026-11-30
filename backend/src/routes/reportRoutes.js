const express = require("express");
const router = express.Router();

const {
    createReport,
    getAllReports,
    getDoctorReports,
    getPatientReports,
    getReportsByPatient,
    getReportById,
    updateReport,
    deleteReport,
} = require("../controllers/reportController");
const protect = require("../middlewares/authMiddleware");
const authorizeRoles = require("../middlewares/roleMiddleware");
const validate = require("../middlewares/validationMiddleware");
const {
    validateCreateReport,
    validateUpdateReport,
} = require("../validators/contentValidators");

router.get(
    "/",
    protect,
    authorizeRoles("admin"),
    getAllReports
);
router.get(
    "/doctor/my",
    protect,
    authorizeRoles("doctor"),
    getDoctorReports
);
router.get(
    "/patient/my",
    protect,
    authorizeRoles("patient"),
    getPatientReports
);
router.get(
    "/patient/:patientId",
    protect,
    authorizeRoles("doctor", "admin"),
    getReportsByPatient
);
router.get(
    "/:id",
    protect,
    authorizeRoles("doctor", "admin", "patient"),
    getReportById
);
router.post(
    "/",
    protect,
    authorizeRoles("doctor", "admin"),
    validate(validateCreateReport),
    createReport
);
router.put(
    "/:id",
    protect,
    authorizeRoles("doctor", "admin"),
    validate(validateUpdateReport),
    updateReport
);
router.delete(
    "/:id",
    protect,
    authorizeRoles("doctor", "admin"),
    deleteReport
);

module.exports = router;
