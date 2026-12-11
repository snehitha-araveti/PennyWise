
const express = require("express");
const mongoose = require("mongoose");
const SavingsGoal = require("../models/SavingsGoal");

const router = express.Router();

const allowedFields = [
    "name",
    "targetAmount",
    "currentAmount",
    "targetDate",
    "note"
];

function validateGoal(data, isUpdate = false) {
    const errors = [];

    if (!isUpdate || data.name !== undefined) {
        if (
            typeof data.name !== "string" ||
            !data.name.trim() ||
            data.name.trim().length > 80
        ) {
            errors.push("Enter a goal name of up to 80 characters.");
        }
    }

    for (const field of ["targetAmount", "currentAmount"]) {
        if (isUpdate && data[field] === undefined) continue;

        if (
            data[field] !== undefined &&
            (data[field] === "" ||
                !Number.isFinite(Number(data[field])))
        ) {
            errors.push(`${field} must be a valid number.`);
            continue;
        }

        const value = Number(data[field]);

        if (field === "targetAmount" && value <= 0) {
            errors.push("Target amount must be greater than zero.");
        }

        if (field === "currentAmount" && value < 0) {
            errors.push("Current savings cannot be negative.");
        }
    }

    if (!isUpdate || data.targetDate !== undefined) {
        if (
            typeof data.targetDate !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(data.targetDate) ||
            !Number.isFinite(Date.parse(data.targetDate)) ||
            new Date(data.targetDate).toISOString().slice(0, 10) !== data.targetDate
        ) {
            errors.push("Enter a valid target date.");
        }
    }

    if (
        data.note !== undefined &&
        (typeof data.note !== "string" || data.note.length > 200)
    ) {
        errors.push("Note must be 200 characters or fewer.");
    }

    return errors;
}

// GET /api/savings-goals
router.get("/", async (req, res) => {
    try {
        const goals = await SavingsGoal.find({ user: req.userId }).sort({ createdAt: -1 });
        res.json(goals);
    } catch (error) {
        res.status(500).json({ message: "Could not load savings goals." });
    }
});

// POST /api/savings-goals
router.post("/", async (req, res) => {
    try {
        const errors = validateGoal(req.body);

        if (errors.length) {
            return res.status(400).json({ message: errors[0] });
        }

        const data = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                data[field] = req.body[field];
            }
        }

        const goal = await SavingsGoal.create({ ...data, user: req.userId });
        res.status(201).json(goal);
    } catch (error) {
        res.status(400).json({
            message: error.message || "Could not create savings goal."
        });
    }
});

// PUT /api/savings-goals/:id
router.put("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid goal ID." });
        }

        const data = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                data[field] = req.body[field];
            }
        }

        if (Object.keys(data).length === 0) {
            return res.status(400).json({
                message: "Provide at least one field to update."
            });
        }

        const errors = validateGoal(data, true);

        if (errors.length) {
            return res.status(400).json({ message: errors[0] });
        }

        const goal = await SavingsGoal.findOneAndUpdate(
            { _id: req.params.id, user: req.userId },
            data,
            { returnDocument: "after", runValidators: true }
        );

        if (!goal) {
            return res.status(404).json({ message: "Savings goal not found." });
        }

        res.json(goal);
    } catch (error) {
        res.status(400).json({
            message: error.message || "Could not update savings goal."
        });
    }
});

// DELETE /api/savings-goals/:id
router.delete("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid goal ID." });
        }

        const goal = await SavingsGoal.findOneAndDelete({
            _id: req.params.id,
            user: req.userId
        });

        if (!goal) {
            return res.status(404).json({ message: "Savings goal not found." });
        }

        res.json({ message: "Savings goal deleted successfully." });
    } catch (error) {
        res.status(500).json({ message: "Could not delete savings goal." });
    }
});

module.exports = router;
