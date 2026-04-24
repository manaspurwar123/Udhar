const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

const connectDB = require("./config/db");
const authMiddleware = require("./middleware/auth");
const customerRoutes = require("./routes/customer.routes");
const dashboardRoutes = require("./routes/dashboard.routes");
const productRoutes = require("./routes/product.routes");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use(authMiddleware);

app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
});

app.use("/api/customers", customerRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/products", productRoutes);

// Basic centralized error response for unexpected failures.
app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
});

connectDB()
    .then(() => {
        app.listen(PORT, () => {
            console.log(`Backend running at http://localhost:${PORT}`);
        });
    })
    .catch((err) => {
        console.error("Database connection failed", err);
        process.exit(1);
    });
