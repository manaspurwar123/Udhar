const mongoose = require("mongoose");

async function connectDB() {
    const mongoUri =
        process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/udhar_management";

    await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 5000,
    });

    console.log(`MongoDB connected: ${mongoUri}`);
}

module.exports = connectDB;
