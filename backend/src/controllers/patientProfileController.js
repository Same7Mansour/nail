const Patient = require("../models/Patient");

const assignPatientProfileFields = (patient, body) => {
    if (body.fullName !== undefined) patient.fullName = body.fullName;
    if (body.age !== undefined) patient.age = body.age;
    if (body.gender !== undefined) patient.gender = body.gender;
    if (body.phone !== undefined) patient.phone = body.phone;
    if (body.address !== undefined) patient.address = body.address;
    if (body.profileImage !== undefined) patient.profileImage = body.profileImage;
    if (body.medicalHistory !== undefined) patient.medicalHistory = body.medicalHistory;
    if (body.allergies !== undefined) patient.allergies = body.allergies;
    if (body.chronicDiseases !== undefined) patient.chronicDiseases = body.chronicDiseases;
    if (body.nailProblemsHistory !== undefined) {
        patient.nailProblemsHistory = body.nailProblemsHistory;
    }
};

const sanitizePatient = (patient) => {
    const patientObject = patient.toObject();
    delete patientObject.password;
    return patientObject;
};

/*
    Patient creates profile
*/
const createPatientProfile = async(req, res) => {
    try {
        const patient = await Patient.findById(req.user.id);

        if (!patient) {
            return res.status(404).json({
                message: "Patient account not found",
            });
        }

        if (patient.profileCompleted) {
            return res.status(400).json({
                message: "Patient profile already exists",
            });
        }

        assignPatientProfileFields(patient, req.body);
        patient.profileCompleted = true;

        await patient.save();

        res.status(201).json({
            message: "Patient profile created successfully",
            patient: sanitizePatient(patient),
        });
    } catch (error) {
        res.status(500).json({
            message: "Error creating patient profile",
            error: error.message,
        });
    }
};

/*
    Patient gets own profile
*/
const getMyPatientProfile = async(req, res) => {
    try {
        const patient = await Patient.findById(req.user.id).select("-password");

        if (!patient) {
            return res.status(404).json({
                message: "Patient profile not found",
            });
        }

        res.status(200).json({
            patient,
        });
    } catch (error) {
        res.status(500).json({
            message: "Error fetching patient profile",
            error: error.message,
        });
    }
};

/*
    Patient updates own profile
*/
const updateMyPatientProfile = async(req, res) => {
    try {
        const patient = await Patient.findById(req.user.id);

        if (!patient) {
            return res.status(404).json({
                message: "Patient profile not found",
            });
        }

        assignPatientProfileFields(patient, req.body);
        patient.profileCompleted = true;

        await patient.save();

        res.status(200).json({
            message: "Patient profile updated successfully",
            patient: sanitizePatient(patient),
        });
    } catch (error) {
        res.status(500).json({
            message: "Error updating patient profile",
            error: error.message,
        });
    }
};

module.exports = {
    createPatientProfile,
    getMyPatientProfile,
    updateMyPatientProfile,
};
