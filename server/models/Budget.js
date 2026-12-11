
const mongoose = require("mongoose");

const budgetSchema = new mongoose.Schema(
    {
        // Owner of this record. Every query is scoped to the logged-in user.
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        category: {
            type: String,
            required: [true, "Category is required"],
            trim: true,
            maxlength: [50, "Category cannot exceed 50 characters"]
        },

        month: {
            type: String,
            required: [true, "Month is required"],
            match: [/^\d{4}-(0[1-9]|1[0-2])$/, "Month must be YYYY-MM"]
        },

        amount: {
            type: Number,
            required: [true, "Budget amount is required"],
            min: [0.01, "Budget must be greater than zero"]
        }
    },
    { timestamps: true }
);

// Only one budget per category per month, per user
budgetSchema.index(
    { user: 1, category: 1, month: 1 },
    { unique: true }
);

module.exports = mongoose.model("Budget", budgetSchema);
