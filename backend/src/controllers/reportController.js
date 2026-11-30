const Report = require("../models/Report");
const Doctor = require("../models/Doctor");
const Patient = require("../models/Patient");
const Analysis = require("../models/Analysis");

const reportPopulate = [
    {
        path: "doctor",
        select: "name email specialization phone",
    },
    {
        path: "patient",
        select: "name email role fullName age gender phone profileImage medicalHistory",
    },
    {
        path: "analysis",
        select: "status result doctorReview imageUrl reviewedBy createdAt",
        populate: {
            path: "reviewedBy",
            select: "name email specialization",
        },
    },
];

const populateReportQuery = (query) => {
    reportPopulate.forEach((populateOptions) => {
        query.populate(populateOptions);
    });

    return query;
};

const ensureReportReferences = async({ patient, doctor, analysis }) => {
    const patientExists = await Patient.findById(patient);
    if (!patientExists) {
        return "Patient not found";
    }

    if (doctor) {
        const doctorExists = await Doctor.findById(doctor);
        if (!doctorExists) {
            return "Doctor not found";
        }
    }

    if (analysis) {
        const analysisExists = await Analysis.findById(analysis);
        if (!analysisExists) {
            return "Analysis not found";
        }
    }

    return null;
};

const canAccessReport = (req, report) => {
    if (req.user.role === "admin") {
        return true;
    }

    if (req.user.role === "doctor") {
        return String(report.doctor?._id || report.doctor) === String(req.user._id);
    }

    if (req.user.role === "patient") {
        return String(report.patient?._id || report.patient) === String(req.user._id);
    }

    return false;
};

const createReport = async(req, res) => {
    try {
        const doctorId = req.user.role === "doctor" ? req.user._id : req.body.doctor;

        if (req.user.role === "admin" && !doctorId) {
            return res.status(400).json({
                message: "Doctor id is required when admin creates a report",
            });
        }

        const referenceError = await ensureReportReferences({
            patient: req.body.patient,
            doctor: doctorId,
            analysis: req.body.analysis,
        });

        if (referenceError) {
            return res.status(404).json({ message: referenceError });
        }

        const report = await Report.create({
            doctor: doctorId,
            patient: req.body.patient,
            analysis: req.body.analysis || null,
            result: req.body.result || "",
            notes: req.body.notes || "",
            date: req.body.date || Date.now(),
        });

        const populatedReport = await populateReportQuery(Report.findById(report._id));

        return res.status(201).json({
            message: "Report created successfully",
            report: populatedReport,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error creating report",
            error: error.message,
        });
    }
};

const getAllReports = async(req, res) => {
    try {
        const reports = await populateReportQuery(Report.find())
            .sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Reports fetched successfully",
            count: reports.length,
            reports,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error fetching reports",
            error: error.message,
        });
    }
};

const getDoctorReports = async(req, res) => {
    try {
        const reports = await populateReportQuery(
            Report.find({ doctor: req.user._id })
        ).sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Doctor reports fetched successfully",
            count: reports.length,
            reports,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error fetching doctor reports",
            error: error.message,
        });
    }
};

const getPatientReports = async(req, res) => {
    try {
        const reports = await populateReportQuery(
            Report.find({ patient: req.user._id })
        ).sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Patient reports fetched successfully",
            count: reports.length,
            reports,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error fetching patient reports",
            error: error.message,
        });
    }
};

const getReportsByPatient = async(req, res) => {
    try {
        const patient = await Patient.findById(req.params.patientId);

        if (!patient) {
            return res.status(404).json({ message: "Patient not found" });
        }

        const reports = await populateReportQuery(
            Report.find({ patient: req.params.patientId })
        ).sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Patient reports fetched successfully",
            count: reports.length,
            reports,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error fetching patient reports",
            error: error.message,
        });
    }
};

const getReportById = async(req, res) => {
    try {
        const report = await populateReportQuery(Report.findById(req.params.id));

        if (!report) {
            return res.status(404).json({ message: "Report not found" });
        }

        if (!canAccessReport(req, report)) {
            return res.status(403).json({ message: "Access denied" });
        }

        return res.status(200).json({
            message: "Report fetched successfully",
            report,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error fetching report",
            error: error.message,
        });
    }
};

const updateReport = async(req, res) => {
    try {
        const report = await Report.findById(req.params.id);

        if (!report) {
            return res.status(404).json({ message: "Report not found" });
        }

        if (req.user.role === "doctor" && String(report.doctor) !== String(req.user._id)) {
            return res.status(403).json({ message: "Access denied" });
        }

        const nextDoctorId =
            req.user.role === "doctor" ? req.user._id : (req.body.doctor || report.doctor);
        const nextPatientId = req.body.patient || report.patient;
        const nextAnalysisId =
            req.body.analysis !== undefined ? req.body.analysis : report.analysis;

        const referenceError = await ensureReportReferences({
            patient: nextPatientId,
            doctor: nextDoctorId,
            analysis: nextAnalysisId,
        });

        if (referenceError) {
            return res.status(404).json({ message: referenceError });
        }

        report.doctor = nextDoctorId;
        report.patient = nextPatientId;

        if (req.body.analysis !== undefined) {
            report.analysis = req.body.analysis;
        }

        if (req.body.result !== undefined) {
            report.result = req.body.result;
        }

        if (req.body.notes !== undefined) {
            report.notes = req.body.notes;
        }

        if (req.body.date !== undefined) {
            report.date = req.body.date;
        }

        await report.save();

        const populatedReport = await populateReportQuery(Report.findById(report._id));

        return res.status(200).json({
            message: "Report updated successfully",
            report: populatedReport,
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error updating report",
            error: error.message,
        });
    }
};

const deleteReport = async(req, res) => {
    try {
        const report = await Report.findById(req.params.id);

        if (!report) {
            return res.status(404).json({ message: "Report not found" });
        }

        if (req.user.role === "doctor" && String(report.doctor) !== String(req.user._id)) {
            return res.status(403).json({ message: "Access denied" });
        }

        await report.deleteOne();

        return res.status(200).json({
            message: "Report deleted successfully",
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error deleting report",
            error: error.message,
        });
    }
};

module.exports = {
    createReport,
    getAllReports,
    getDoctorReports,
    getPatientReports,
    getReportsByPatient,
    getReportById,
    updateReport,
    deleteReport,
};
