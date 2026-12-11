require("dotenv").config();

const Transaction = require("./models/Transaction");
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const transactionRoutes = require("./routes/transactionRoutes");
const budgetRoutes = require("./routes/budgetRoutes");
const savingsGoalRoutes = require("./routes/savingsGoalRoutes");
const recurringPaymentRoutes = require("./routes/recurringPaymentRoutes");
const authRoutes = require("./routes/authRoutes");
const { protect } = require("./middleware/auth");

if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is missing in .env");
    process.exit(1);
}

const app = express();

// Middleware
app.use(cors({
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173"
}));

app.use(express.json());

// Public: register / login
app.use("/api/auth", authRoutes);

// Private: every data route requires a logged-in user
app.use("/api/transactions", protect, transactionRoutes);
app.use("/api/budgets", protect, budgetRoutes);
app.use("/api/savings-goals", protect, savingsGoalRoutes);
app.use("/api/recurring-payments", protect, recurringPaymentRoutes);

// Home route
app.get("/", (req, res) => {
    res.json({
        message: "Welcome to PennyWise API"
    });
});

// Health-check route
app.get("/api/health", (req, res) => {
    res.json({
        status: "OK",
        message: "PennyWise server is running"
    });
});

const PORT = process.env.PORT || 5000;

app.get("/api/transactions/summary", protect, async (req, res) => {
    try {
        const month = req.query.month;

        if (!month || !/^\d{4}-\d{2}$/.test(month)) {
            return res.status(400).json({
                message: "Provide month in YYYY-MM format"
            });
        }

        const [year, monthNumber] = month.split("-").map(Number);

        if (monthNumber < 1 || monthNumber > 12) {
            return res.status(400).json({
                message: "Invalid month"
            });
        }

        const startDate = new Date(year, monthNumber - 1, 1);
        const endDate = new Date(year, monthNumber, 1);

        const result = await Transaction.aggregate([
            {
                $match: {
                    user: req.userId,
                    date: { $gte: startDate, $lt: endDate }
                }
            },
            {
                $group: {
                    _id: "$type",
                    total: { $sum: "$amount" },
                    count: { $sum: 1 }
                }
            }
        ]);

        const summary = {
            income: 0,
            expenses: 0,
            transactionCount: 0,
            netCashFlow: 0
        };

        for (const item of result) {
            if (item._id === "income") {
                summary.income = item.total;
            } else if (item._id === "expense") {
                summary.expenses = item.total;
            }

            summary.transactionCount += item.count;
        }

        summary.netCashFlow = summary.income - summary.expenses;

        res.json(summary);
    } catch (error) {
        res.status(500).json({
            message: "Failed to generate monthly summary"
        });
    }
});

const startServer = async () => {
    await connectDB();

    app.listen(PORT, () => {
        console.log(`PennyWise server running on port ${PORT}`);
    });
};

startServer();
