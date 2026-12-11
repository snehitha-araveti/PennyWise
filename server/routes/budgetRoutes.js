
const express = require("express");
const mongoose = require("mongoose");

const Budget = require("../models/Budget");
const Transaction = require("../models/Transaction");

const router = express.Router();

function validMonth(month) {
    return /^\d{4}-(0[1-9]|1[0-2])$/.test(month || "");
}

function monthRange(month) {
    const [year, monthNumber] = month.split("-").map(Number);

    return {
        start: new Date(year, monthNumber - 1, 1),
        end: new Date(year, monthNumber, 1)
    };
}

// GET budgets and actual spending for a month
router.get("/", async (req, res) => {
    try {
        const { month } = req.query;

        if (!validMonth(month)) {
            return res.status(400).json({
                message: "Provide a valid month in YYYY-MM format"
            });
        }

        const { start, end } = monthRange(month);

        const [budgets, spending] = await Promise.all([
            Budget.find({ user: req.userId, month }).sort({ category: 1 }).lean(),

            Transaction.aggregate([
                {
                    $match: {
                        user: req.userId,
                        type: "expense",
                        date: { $gte: start, $lt: end }
                    }
                },
                {
                    $group: {
                        _id: {
                            $toLower: { $trim: { input: "$category" } }
                        },
                        spent: { $sum: "$amount" }
                    }
                }
            ])
        ]);

        const spendingMap = new Map(
            spending.map(item => [item._id, item.spent])
        );

        const result = budgets.map(budget => {
            const spent =
                spendingMap.get(budget.category.trim().toLowerCase()) || 0;

            return {
                ...budget,
                spent,
                remaining: budget.amount - spent,
                percentage: (spent / budget.amount) * 100,
                exceeded: spent > budget.amount
            };
        });

        res.json(result);
    } catch (error) {
        console.error("Get budgets error:", error);

        res.status(500).json({
            message: "Unable to retrieve budgets"
        });
    }
});

// CREATE a budget, or update the existing category budget
router.post("/", async (req, res) => {
    try {
        const { category, month, amount } = req.body;

        if (
            typeof category !== "string" ||
            !category.trim() ||
            category.trim().length > 50
        ) {
            return res.status(400).json({
                message: "Provide a valid category (maximum 50 characters)"
            });
        }

        if (!validMonth(month)) {
            return res.status(400).json({
                message: "Provide a valid month in YYYY-MM format"
            });
        }

        if (
            amount === "" ||
            amount === null ||
            amount === undefined ||
            !Number.isFinite(Number(amount)) ||
            Number(amount) <= 0
        ) {
            return res.status(400).json({
                message: "Budget amount must be greater than zero"
            });
        }

        const budget = await Budget.findOneAndUpdate(
            {
                user: req.userId,
                category: category.trim(),
                month
            },
            {
                $set: {
                    amount: Number(amount)
                }
            },
            {
                returnDocument: "after",
                upsert: true,
                runValidators: true,
                setDefaultsOnInsert: true
            }
        );

        res.status(200).json({
            message: "Budget saved successfully",
            budget
        });
    } catch (error) {
        console.error("Save budget error:", error);

        res.status(500).json({
            message: "Unable to save budget"
        });
    }
});

// DELETE a budget
router.delete("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid budget ID"
            });
        }

        const budget = await Budget.findOneAndDelete({
            _id: req.params.id,
            user: req.userId
        });

        if (!budget) {
            return res.status(404).json({
                message: "Budget not found"
            });
        }

        res.json({
            message: "Budget deleted successfully"
        });
    } catch (error) {
        console.error("Delete budget error:", error);

        res.status(500).json({
            message: "Unable to delete budget"
        });
    }
});

module.exports = router;
