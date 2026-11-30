require("dotenv").config();

const http = require("http");
const app = require("./src/app");
const connectDB = require("./src/config/db");
const initializeSocketServer = require("./src/socket");
const { startExpiredPostCleanup } = require("./src/services/postLifecycleService");

const PORT = process.env.PORT || 5000;

const startServer = async() => {
    await connectDB();
    startExpiredPostCleanup();
    const server = http.createServer(app);
    initializeSocketServer(server, app);

    server.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
};

startServer();
