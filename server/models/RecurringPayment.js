
const mongoose = require("mongoose");

const recurringPaymentSchema = new mongoose.Schema(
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
      required: [true, "Payment name is required"],
      trim: true,
      maxlength: [100, "Name cannot exceed 100 characters"]
    },

    type: {
      type: String,
      enum: ["bill", "subscription"],
      required: [true, "Payment type is required"]
    },

    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
      maxlength: [50, "Category cannot exceed 50 characters"]
    },

    amount: {
      type: Number,
      required: [true, "Amount is required"],
      min: [0.01, "Amount must be greater than zero"]
    },

    frequency: {
      type: String,
      enum: ["weekly", "monthly", "quarterly", "yearly"],
      required: [true, "Payment frequency is required"]
    },

    nextDueDate: {
      type: Date,
      required: [true, "Next due date is required"]
    },

    paymentMethod: {
      type: String,
      enum: ["Cash", "UPI", "Card", "Bank Transfer", "Other"],
      default: "UPI"
    },

    status: {
      type: String,
      enum: ["active", "paused"],
      default: "active"
    },

    lastPaidDate: {
      type: Date,
      default: null
    },

    note: {
      type: String,
      trim: true,
      maxlength: [200, "Note cannot exceed 200 characters"],
      default: ""
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model(
  "RecurringPayment",
  recurringPaymentSchema
);
