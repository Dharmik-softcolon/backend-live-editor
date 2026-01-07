import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
import os from "os";
import { CONFIG, validateConfig, printConfig } from "./config/config.js";
import { setupSocketHandlers } from "./handlers/socketHandlers.js";

// Validate configuration
validateConfig();

const app = express();
const httpServer = createServer(app);

// CORS Configuration
const corsOptions = {
    origin: CONFIG.CORS_ORIGIN === "*"
        ? true
        : CONFIG.CORS_ORIGIN.split(",").map(origin => origin.trim()),
    methods: ["GET", "POST"],
    credentials: true,
};

app.use(cors(corsOptions));
app.use(express.json());

// Socket.IO Configuration
const io = new Server(httpServer, {
    cors: corsOptions,
    pingTimeout: CONFIG.SOCKET.PING_TIMEOUT,
    pingInterval: CONFIG.SOCKET.PING_INTERVAL,
    maxHttpBufferSize: CONFIG.SOCKET.MAX_HTTP_BUFFER_SIZE,
    transports: ["websocket", "polling"],
});

// Setup socket handlers
setupSocketHandlers(io);

// Health check endpoint
app.get("/health", (req, res) => {
    res.json({
        status: "ok",
        environment: CONFIG.NODE_ENV,
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
    });
});

// API info endpoint
app.get("/api/info", (req, res) => {
    res.json({
        name: "Real-Time Collaborative Editor API",
        version: "2.0.0",
        environment: CONFIG.NODE_ENV,
    });
});

// Get local IP address
const getLocalIP = () => {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === "IPv4" && !iface.internal) {
                return iface.address;
            }
        }
    }
    return "localhost";
};

// Start server
httpServer.listen(CONFIG.PORT, CONFIG.HOST, () => {
    const localIP = getLocalIP();

    console.log("\n🚀 Real-Time Collaborative Editor Server");
    console.log("=========================================");

    if (CONFIG.IS_DEVELOPMENT) {
        console.log(`📍 Local:    http://localhost:${CONFIG.PORT}`);
        console.log(`📍 Network:  http://${localIP}:${CONFIG.PORT}`);
    } else {
        console.log(`📍 Server running on port ${CONFIG.PORT}`);
    }

    console.log(`🌍 Environment: ${CONFIG.NODE_ENV}`);
    console.log(`🔒 CORS Origin: ${CONFIG.CORS_ORIGIN}`);
    console.log("=========================================\n");

    if (CONFIG.IS_DEVELOPMENT) {
        printConfig();
    }
});

// Graceful shutdown
process.on("SIGTERM", () => {
    console.log("SIGTERM received. Shutting down gracefully...");
    httpServer.close(() => {
        console.log("Server closed.");
        process.exit(0);
    });
});

process.on("SIGINT", () => {
    console.log("SIGINT received. Shutting down gracefully...");
    httpServer.close(() => {
        console.log("Server closed.");
        process.exit(0);
    });
});