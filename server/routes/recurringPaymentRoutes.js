
const express = require("express");
const mongoose = require("mongoose");
const RecurringPayment = require("../models/RecurringPayment");
const Transaction = require("../models/Transaction");

const router = express.Router();

const allowedFields = [
  "name",
  "type",
  "category",
  "amount",
  "frequency",
  "nextDueDate",
  "paymentMethod",
  "status",
  "note"
];

function validatePayment(data, isUpdate = false) {
  if (!isUpdate || data.name !== undefined) {
    if (!data.name || !data.name.trim()) {
      return "Payment name is required";
    }
  }

  if (!isUpdate || data.category !== undefined) {
    if (!data.category || !data.category.trim()) {
      return "Category is required";
    }
  }

  if (!isUpdate || data.type !== undefined) {
    if (!["bill", "subscription"].includes(data.type)) {
      return "Type must be bill or subscription";
    }
  }

  if (!isUpdate || data.frequency !== undefined) {
    if (
      !["weekly", "monthly", "quarterly", "yearly"].includes(
        data.frequency
      )
    ) {
      return "Invalid payment frequency";
    }
  }

  if (!isUpdate || data.amount !== undefined) {
    const amount = Number(data.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      return "Amount must be greater than zero";
    }
  }

  if (!isUpdate || data.nextDueDate !== undefined) {
    const date = new Date(data.nextDueDate);

    if (
      !data.nextDueDate ||
      Number.isNaN(date.getTime())
    ) {
      return "A valid next due date is required";
    }
  }

  if (
    data.status !== undefined &&
    !["active", "paused"].includes(data.status)
  ) {
    return "Status must be active or paused";
  }

  if (
    data.paymentMethod !== undefined &&
    !["Cash", "UPI", "Card", "Bank Transfer", "Other"].includes(
      data.paymentMethod
    )
  ) {
    return "Invalid payment method";
  }

  if (
    data.note !== undefined &&
    typeof data.note !== "string"
  ) {
    return "Note must be text";
  }

  return null;
}

function pickFields(data) {
  const result = {};

  for (const field of allowedFields) {
    if (data[field] !== undefined) {
      result[field] = data[field];
    }
  }

  return result;
}

// GET all recurring payments
router.get("/", async (req, res) => {
  try {
    const payments = await RecurringPayment.find({ user: req.userId }).sort({
      nextDueDate: 1
    });

    res.json(payments);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch recurring payments"
    });
  }
});

// CREATE a recurring payment
router.post("/", async (req, res) => {
  try {
    const error = validatePayment(req.body);

    if (error) {
      return res.status(400).json({ message: error });
    }

    const payment = await RecurringPayment.create({
      ...pickFields(req.body),
      user: req.userId
    });

    res.status(201).json(payment);
  } catch (error) {
    res.status(400).json({
      message: error.message || "Failed to create payment"
    });
  }
});

// UPDATE a recurring payment
router.put("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid payment ID"
      });
    }

    const updates = pickFields(req.body);
    const error = validatePayment(updates, true);

    if (error) {
      return res.status(400).json({ message: error });
    }

    const payment = await RecurringPayment.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      updates,
      { returnDocument: "after", runValidators: true }
    );

    if (!payment) {
      return res.status(404).json({
        message: "Payment not found"
      });
    }

    res.json(payment);
  } catch (error) {
    res.status(400).json({
      message: error.message || "Failed to update payment"
    });
  }
});

 // MARK AS PAID, create an expense, and advance the due date
router.patch("/:id/pay", async (req, res) => {
  let createdTransaction = null;

  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid payment ID"
      });
    }

    const payment = await RecurringPayment.findOne({
      _id: req.params.id,
      user: req.userId
    });

    if (!payment) {
      return res.status(404).json({
        message: "Payment not found"
      });
    }

    if (payment.status !== "active") {
      return res.status(400).json({
        message: "Resume this payment before marking it paid"
      });
    }

    // The original due date identifies this billing period.
    const paymentPeriod = new Date(payment.nextDueDate);

    // Prevent recording the same payment period twice.
    const existingTransaction = await Transaction.findOne({
      user: req.userId,
      recurringPaymentId: payment._id,
      recurringPaymentPeriod: paymentPeriod
    });

    if (existingTransaction) {
      return res.status(409).json({
        message: "This billing period has already been recorded",
        payment,
        transaction: existingTransaction
      });
    }

    const now = new Date();

    // Map the recurring-payment method to the transaction schema.
    let transactionMethod = payment.paymentMethod;

    if (transactionMethod === "Card") {
      transactionMethod = "Debit Card";
    }

    // Create the expense first.
    createdTransaction = await Transaction.create({
      user: req.userId,
      amount: payment.amount,
      type: "expense",
      category: payment.category,
      date: now,
      paymentMethod: transactionMethod,
      note: `Recurring payment: ${payment.name}${
        payment.note ? " - " + payment.note : ""
      }`,
      recurringPaymentId: payment._id,
      recurringPaymentPeriod: paymentPeriod
    });

    // Calculate the next due date from the previous due date.
    const nextDate = new Date(payment.nextDueDate);
    const dayOfMonth = nextDate.getDate();

    switch (payment.frequency) {
      case "weekly":
        nextDate.setDate(nextDate.getDate() + 7);
        break;

      case "monthly":
        nextDate.setDate(1);
        nextDate.setMonth(nextDate.getMonth() + 1);
        nextDate.setDate(
          Math.min(
            dayOfMonth,
            new Date(
              nextDate.getFullYear(),
              nextDate.getMonth() + 1,
              0
            ).getDate()
          )
        );
        break;

      case "quarterly":
        nextDate.setDate(1);
        nextDate.setMonth(nextDate.getMonth() + 3);
        nextDate.setDate(
          Math.min(
            dayOfMonth,
            new Date(
              nextDate.getFullYear(),
              nextDate.getMonth() + 1,
              0
            ).getDate()
          )
        );
        break;

      case "yearly":
        nextDate.setFullYear(nextDate.getFullYear() + 1);
        break;

      default:
        throw new Error("Unsupported payment frequency");
    }

    payment.lastPaidDate = now;
    payment.nextDueDate = nextDate;

    await payment.save();

    return res.json({
      message: "Payment marked as paid and expense recorded",
      payment,
      transaction: createdTransaction
    });
  } catch (error) {
    // Compensate if the expense was created but updating the
    // recurring payment subsequently failed.
    if (createdTransaction) {
      try {
        await Transaction.deleteOne({
          _id: createdTransaction._id
        });
      } catch (cleanupError) {
        console.error(
          "Could not roll back generated transaction:",
          cleanupError.message
        );
      }
    }

    if (error.code === 11000) {
      return res.status(409).json({
        message: "This billing period has already been recorded"
      });
    }

    console.error("Mark as paid error:", error);

    return res.status(500).json({
      message: "Failed to record payment and expense"
    });
  }
});


// DELETE a recurring payment
router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid payment ID"
      });
    }

    const payment = await RecurringPayment.findOneAndDelete({
      _id: req.params.id,
      user: req.userId
    });

    if (!payment) {
      return res.status(404).json({
        message: "Payment not found"
      });
    }

    res.json({
      message: "Recurring payment deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to delete payment"
    });
  }
});

module.exports = router;
