const mongoose = require("mongoose");

const connectDB = async() => {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB connected successfully");
        console.log("DB Name:", mongoose.connection.name);
        console.log("DB Host:", mongoose.connection.host);
    } catch (error) {
        console.error("Database connection failed:", error.message);

        if (
            String(error.message || "").includes("whitelist") ||
            String(error.message || "").includes("IP address")
        ) {
            console.error(
                "Atlas network access is blocking this machine. Add the server public IP to Atlas Project > Security > Network Access > IP Access List, then restart the backend."
            );
            console.error(
                "Tip: if you are testing locally and trust the environment temporarily, you can add a temporary IP access list entry for 6 hours or 1 day."
            );
        }

        process.exit(1);
    }
};

module.exports = connectDB;
