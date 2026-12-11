
const mongoose = require("mongoose");

const savingsGoalSchema = new mongoose.Schema(
    {
        // Owner of this record. Every query is scoped to the logged-in user.
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        name: {
            type: String,
            required: [true, "Goal name is required"],
            trim: true,
            maxlength: [80, "Goal name cannot exceed 80 characters"]
        },

        targetAmount: {
            type: Number,
            required: [true, "Target amount is required"],
            min: [0.01, "Target amount must be greater than zero"]
        },

        currentAmount: {
            type: Number,
            required: true,
            default: 0,
            min: [0, "Current savings cannot be negative"]
        },

        targetDate: {
            type: Date,
            required: [true, "Target date is required"]
        },

        note: {
            type: String,
            trim: true,
            maxlength: [200, "Note cannot exceed 200 characters"],
            default: ""
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("SavingsGoal", savingsGoalSchema);
