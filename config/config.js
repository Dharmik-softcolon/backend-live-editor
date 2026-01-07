import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

// Get directory name for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables based on NODE_ENV
const envFile = process.env.NODE_ENV === "production"
    ? ".env.production"
    : ".env";

dotenv.config({ path: path.resolve(__dirname, "..", envFile) });

// Server Configuration
export const CONFIG = {
    // Environment
    NODE_ENV: process.env.NODE_ENV || "development",
    IS_PRODUCTION: process.env.NODE_ENV === "production",
    IS_DEVELOPMENT: process.env.NODE_ENV === "development",

    // Server
    PORT: parseInt(process.env.PORT, 10) || 3001,
    HOST: process.env.HOST || "0.0.0.0",

    // CORS
    CORS_ORIGIN: process.env.CORS_ORIGIN || "*",

    // Document
    DOCUMENT_NAME: process.env.DOCUMENT_NAME || "main-document",

    // Socket.IO
    SOCKET: {
        PING_TIMEOUT: parseInt(process.env.SOCKET_PING_TIMEOUT, 10) || 60000,
        PING_INTERVAL: parseInt(process.env.SOCKET_PING_INTERVAL, 10) || 25000,
        MAX_HTTP_BUFFER_SIZE: parseInt(process.env.MAX_HTTP_BUFFER_SIZE, 10) || 104857600, // 100MB
    },

    // Rate Limiting
    RATE_LIMIT: {
        WINDOW_MS: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 60000,
        MAX_REQUESTS: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || 100,
    },

    // Logging
    LOG_LEVEL: process.env.LOG_LEVEL || "info",
};

// User Roles
export const ROLES = {
    ADMIN: "ADMIN",
    EDITOR: "EDITOR",
    VIEWER: "VIEWER",
    PENDING: "PENDING",
};

// Socket Events
export const EVENTS = {
    CONNECTION: "connection",
    DISCONNECT: "disconnect",

    // User events
    USER_JOIN: "user:join",
    USER_JOINED: "user:joined",
    USER_LEFT: "user:left",
    USER_LIST: "user:list",
    USER_APPROVED: "user:approved",
    USER_REJECTED: "user:rejected",

    // Admin events
    ADMIN_APPROVE: "admin:approve",
    ADMIN_REJECT: "admin:reject",
    PENDING_USERS: "admin:pending-users",

    // Y.js sync events
    SYNC_STEP_1: "sync-step-1",
    SYNC_STEP_2: "sync-step-2",
    SYNC_UPDATE: "sync-update",

    // Awareness (cursors)
    AWARENESS_UPDATE: "awareness-update",

    // Error
    ERROR: "error",
};

// Validation function
export const validateConfig = () => {
    const requiredEnvVars = ["PORT"];
    const missingVars = requiredEnvVars.filter((varName) => !process.env[varName]);

    if (missingVars.length > 0) {
        console.warn(`⚠️  Missing environment variables: ${missingVars.join(", ")}`);
        console.warn("Using default values...");
    }

    return true;
};

// Print configuration (for debugging)
export const printConfig = () => {
    console.log("\n📋 Server Configuration:");
    console.log("========================");
    console.log(`   Environment: ${CONFIG.NODE_ENV}`);
    console.log(`   Port: ${CONFIG.PORT}`);
    console.log(`   Host: ${CONFIG.HOST}`);
    console.log(`   CORS Origin: ${CONFIG.CORS_ORIGIN}`);
    console.log(`   Log Level: ${CONFIG.LOG_LEVEL}`);
    console.log("========================\n");
};

export default CONFIG;