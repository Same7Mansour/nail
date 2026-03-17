const Patient = require("../models/Patient");

/*
    Patient creates profile
*/
const createPatientProfile = async(req, res) => {
    try {
        const existingProfile = await Patient.findOne({ user: req.user.id });

        if (existingProfile) {
            return res.status(400).json({
                message: "Patient profile already exists",
            });
        }

        const patient = await Patient.create({
            user: req.user.id,
            fullName: req.body.fullName,
            age: req.body.age,
            gender: req.body.gender,
            phone: req.body.phone,
            address: req.body.address,
            profileImage: req.body.profileImage,
            medicalHistory: req.body.medicalHistory,
            allergies: req.body.allergies,
            chronicDiseases: req.body.chronicDiseases || [],
            nailProblemsHistory: req.body.nailProblemsHistory,
        });

        res.status(201).json({
            message: "Patient profile created successfully",
            patient,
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
        const patient = await Patient.findOne({ user: req.user.id }).populate(
            "user",
            "name email role"
        );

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
        const patient = await Patient.findOne({ user: req.user.id });

        if (!patient) {
            return res.status(404).json({
                message: "Patient profile not found",
            });
        }
        if (req.body.fullName !== undefined) patient.fullName = req.body.fullName;
        if (req.body.age !== undefined) patient.age = req.body.age;
        if (req.body.gender !== undefined) patient.gender = req.body.gender;
        if (req.body.phone !== undefined) patient.phone = req.body.phone;
        if (req.body.address !== undefined) patient.address = req.body.address;
        if (req.body.profileImage !== undefined) patient.profileImage = req.body.profileImage;
        if (req.body.medicalHistory !== undefined) patient.medicalHistory = req.body.medicalHistory;
        if (req.body.allergies !== undefined) patient.allergies = req.body.allergies;
        if (req.body.chronicDiseases !== undefined) patient.chronicDiseases = req.body.chronicDiseases;
        if (req.body.nailProblemsHistory !== undefined) {
            patient.nailProblemsHistory = req.body.nailProblemsHistory;
        }

        await patient.save();

        res.status(200).json({
            message: "Patient profile updated successfully",
            patient,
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