const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
    {
        // Owner of this record. Every query is scoped to the logged-in user.
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        amount: {
            type: Number,
            required: [true, "Amount is required"],
            min: [0.01, "Amount must be greater than zero"]
        },
        type: {
            type: String,
            required: true,
            enum: ["income", "expense"]
        },
        category: {
            type: String,
            required: true,
            trim: true
        },
        date: {
            type: Date,
            required: true,
            default: Date.now
        },
        paymentMethod: {
            type: String,
            required: true,
            enum: ["Cash", "UPI", "Credit Card", "Debit Card", "Bank Transfer", "Other"]
        },
        note: {
            type: String,
            trim: true,
            maxlength: [200, "Note cannot exceed 200 characters"],
            default: ""
        },
        // Set only for expenses created through the Savings Goals contribution form.
        savingsGoalId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "SavingsGoal",
            default: null
        },
        recurringPaymentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "RecurringPayment",
            default: null
        },
        recurringPaymentPeriod: {
            type: Date,
            default: null
        }
    },
    { timestamps: true }
);

transactionSchema.index(
    { recurringPaymentId: 1, recurringPaymentPeriod: 1 },
    {
        unique: true,
        partialFilterExpression: {
            recurringPaymentId: { $type: "objectId" },
            recurringPaymentPeriod: { $type: "date" }
        }
    }
);

// Fast per-user monthly queries
transactionSchema.index({ user: 1, date: -1 });

module.exports = mongoose.model("Transaction", transactionSchema);
