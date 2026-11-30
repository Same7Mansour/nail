const Doctor = require("../models/Doctor");

const sanitizeDoctor = (doctor) => ({
    _id: doctor._id,
    name: doctor.name,
    email: doctor.email,
    phone: doctor.phone || "",
    specialization: doctor.specialization || "",
    experienceYears: doctor.experienceYears || 0,
    profileImage: doctor.profileImage || "",
    clinicAddress: doctor.clinicAddress || "",
    clinicLocation: doctor.clinicLocation || null,
    workingHours: doctor.workingHours || "",
    acceptingAppointments: Boolean(doctor.acceptingAppointments),
    offersPaidConsultations: Boolean(doctor.offersPaidConsultations),
    consultationFee: doctor.consultationFee || 0,
    distanceMeters: doctor.distanceMeters,
});

const getDoctorsForPatient = async(req, res) => {
    try {
        const doctors = await Doctor.find()
            .select("name email phone specialization experienceYears profileImage clinicAddress clinicLocation workingHours acceptingAppointments offersPaidConsultations consultationFee")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            count: doctors.length,
            doctors: doctors.map((doctor) => sanitizeDoctor(doctor)),
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error fetching doctors",
            error: error.message,
        });
    }
};

const getNearbyDoctors = async(req, res) => {
    try {
        const lat = Number(req.query.lat);
        const lng = Number(req.query.lng);
        const radiusKm = req.query.radiusKm !== undefined ? Number(req.query.radiusKm) : 10;

        if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
            return res.status(400).json({
                message: "lat and lng query params are required and must be numbers",
            });
        }

        if (!Number.isFinite(radiusKm) || radiusKm <= 0) {
            return res.status(400).json({
                message: "radiusKm must be a positive number",
            });
        }

        const maxDistanceMeters = Math.round(radiusKm * 1000);

        const doctors = await Doctor.aggregate([
            {
                $geoNear: {
                    near: {
                        type: "Point",
                        coordinates: [lng, lat],
                    },
                    distanceField: "distanceMeters",
                    spherical: true,
                    maxDistance: maxDistanceMeters,
                    query: {
                        "clinicLocation.coordinates.1": { $exists: true },
                    },
                },
            },
            {
                $project: {
                    name: 1,
                    email: 1,
                    phone: 1,
                    specialization: 1,
                    experienceYears: 1,
                    profileImage: 1,
                    clinicAddress: 1,
                    clinicLocation: 1,
                    workingHours: 1,
                    acceptingAppointments: 1,
                    offersPaidConsultations: 1,
                    consultationFee: 1,
                    distanceMeters: 1,
                },
            },
            { $sort: { distanceMeters: 1 } },
        ]);

        return res.status(200).json({
            count: doctors.length,
            doctors: doctors.map((doctor) => sanitizeDoctor(doctor)),
        });
    } catch (error) {
        if ((error.message || "").toLowerCase().includes("unable to find index for $geonear")) {
            return res.status(500).json({
                message: "Geo index missing for clinicLocation. Create a 2dsphere index on doctors.clinicLocation then try again.",
                error: error.message,
            });
        }
        return res.status(500).json({
            message: "Error fetching nearby doctors",
            error: error.message,
        });
    }
};

module.exports = {
    getDoctorsForPatient,
    getNearbyDoctors,
};
