const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");

const createAppointment = async(req, res) => {
    try {
        const { doctor, appointmentDate, notes } = req.body;

        if (!doctor || !appointmentDate) {
            return res.status(400).json({
                message: "Doctor and appointment date are required",
            });
        }

        if (!mongoose.isValidObjectId(doctor)) {
            return res.status(400).json({
                message: "Please select a valid doctor from the doctors list",
            });
        }

        const doctorAccount = await Doctor.findById(doctor);

        if (!doctorAccount) {
            return res.status(404).json({
                message: "Selected doctor was not found",
            });
        }

        if (!doctorAccount.acceptingAppointments) {
            return res.status(400).json({
                message: "This doctor is not accepting appointments right now",
            });
        }

        const appointmentDateValue = new Date(appointmentDate);

        if (Number.isNaN(appointmentDateValue.getTime())) {
            return res.status(400).json({
                message: "Appointment date is invalid",
            });
        }

        if (appointmentDateValue <= new Date()) {
            return res.status(400).json({
                message: "Appointment date must be in the future",
            });
        }

        const appointment = await Appointment.create({
            patient: req.user._id,
            doctor,
            appointmentDate: appointmentDateValue,
            notes: notes || "",
            status: "pending",
        });

        res.status(201).json({
            message: "Appointment created successfully",
            appointment,
        });
    } catch (error) {
        res.status(500).json({
            message: "Error creating appointment",
            error: error.message,
        });
    }
};

const getMyAppointments = async(req, res) => {
    try {
        const appointments = await Appointment.find({ patient: req.user._id })
            .populate("doctor", "name email specialization phone")
            .sort({ appointmentDate: 1 });

        res.status(200).json({
            message: "Patient appointments fetched successfully",
            appointments,
        });
    } catch (error) {
        res.status(500).json({
            message: "Error fetching patient appointments",
            error: error.message,
        });
    }
};

const getDoctorAppointments = async(req, res) => {
    try {
        const appointments = await Appointment.find({ doctor: req.user.id })
            .populate("patient", "name email fullName phone age gender")
            .sort({ appointmentDate: 1 });

        res.status(200).json({
            message: "Doctor appointments fetched successfully",
            appointments,
        });
    } catch (error) {
        res.status(500).json({
            message: "Error fetching doctor appointments",
            error: error.message,
        });
    }
};

const getAllAppointments = async(req, res) => {
    try {
        const appointments = await Appointment.find()
            .populate("patient", "name email fullName phone age gender")
            .populate("doctor", "name email specialization")
            .sort({ appointmentDate: 1 });

        res.status(200).json({
            message: "All appointments fetched successfully",
            appointments,
        });
    } catch (error) {
        res.status(500).json({
            message: "Error fetching all appointments",
            error: error.message,
        });
    }
};

const updateAppointmentStatus = async(req, res) => {
    try {
        const { id } = req.params;
        const { status, notes } = req.body;

        const allowedStatuses = ["pending", "confirmed", "cancelled", "completed"];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid status value",
            });
        }

        const appointment = await Appointment.findById(id);

        if (!appointment) {
            return res.status(404).json({
                message: "Appointment not found",
            });
        }

        appointment.status = status;

        if (notes !== undefined) {
            appointment.notes = notes;
        }

        await appointment.save();

        res.status(200).json({
            message: "Appointment status updated successfully",
            appointment,
        });
    } catch (error) {
        res.status(500).json({
            message: "Error updating appointment status",
            error: error.message,
        });
    }
};

module.exports = {
    createAppointment,
    getMyAppointments,
    getDoctorAppointments,
    getAllAppointments,
    updateAppointmentStatus,
};
