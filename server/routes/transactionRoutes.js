const express = require("express");
const mongoose = require("mongoose");
const Transaction = require("../models/Transaction");
const SavingsGoal = require("../models/SavingsGoal");
const RecurringPayment = require("../models/RecurringPayment");
const { stripOwner } = require("../middleware/auth");

const router = express.Router();

// A transaction may only link to savings goals / recurring payments that
// belong to the same user. Returns an error message, or null when valid.
async function checkLinkedRecords(data, userId) {
    if (data.savingsGoalId) {
        if (!mongoose.isValidObjectId(data.savingsGoalId)) {
            return "Invalid savings goal ID";
        }

        const goal = await SavingsGoal.exists({
            _id: data.savingsGoalId,
            user: userId
        });

        if (!goal) return "Savings goal not found";
    }

    if (data.recurringPaymentId) {
        if (!mongoose.isValidObjectId(data.recurringPaymentId)) {
            return "Invalid recurring payment ID";
        }

        const payment = await RecurringPayment.exists({
            _id: data.recurringPaymentId,
            user: userId
        });

        if (!payment) return "Recurring payment not found";
    }

    return null;
}

// GET all transactions, optionally filtered by month
router.get("/", async (req, res) => {
    try {
        const { month } = req.query;
        const filter = { user: req.userId };

        if (month) {
            if (!/^\d{4}-\d{2}$/.test(month)) {
                return res.status(400).json({
                    message: "Month must be in YYYY-MM format"
                });
            }

            const [year, monthNumber] = month.split("-").map(Number);

            if (monthNumber < 1 || monthNumber > 12) {
                return res.status(400).json({ message: "Invalid month" });
            }

            filter.date = {
                $gte: new Date(year, monthNumber - 1, 1),
                $lt: new Date(year, monthNumber, 1)
            };
        }

        const transactions = await Transaction.find(filter).sort({
            date: -1,
            createdAt: -1
        });

        res.json(transactions);
    } catch (error) {
        res.status(500).json({ message: "Failed to fetch transactions" });
    }
});

// POST a new transaction
router.post("/", async (req, res) => {
    try {
        const data = stripOwner(req.body);
        const linkError = await checkLinkedRecords(data, req.userId);

        if (linkError) {
            return res.status(400).json({ message: linkError });
        }

        const transaction = await Transaction.create({
            ...data,
            user: req.userId
        });

        res.status(201).json({
            message: "Transaction created successfully",
            transaction
        });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// PUT update a transaction
router.put("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid transaction ID" });
        }

        const data = stripOwner(req.body);
        const linkError = await checkLinkedRecords(data, req.userId);

        if (linkError) {
            return res.status(400).json({ message: linkError });
        }

        const transaction = await Transaction.findOneAndUpdate(
            { _id: req.params.id, user: req.userId },
            data,
            { returnDocument: "after", runValidators: true }
        );

        if (!transaction) {
            return res.status(404).json({ message: "Transaction not found" });
        }

        res.json({
            message: "Transaction updated successfully",
            transaction
        });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// DELETE a transaction. Reverse linked savings contributions and, when
// applicable, roll back the latest recurring-payment billing period.
router.delete("/:id", async (req, res) => {
    let goalUpdated = false;
    let goalId = null;
    let goalAmount = 0;
    let recurringPaymentUpdated = false;
    let recurringPaymentId = null;
    let previousDueDate = null;
    let previousLastPaidDate = null;

    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid transaction ID" });
        }

        const transaction = await Transaction.findOne({
            _id: req.params.id,
            user: req.userId
        });

        if (!transaction) {
            return res.status(404).json({ message: "Transaction not found" });
        }

        // Reverse a linked savings-goal contribution.
        if (transaction.savingsGoalId) {
            const goal = await SavingsGoal.findOneAndUpdate(
                {
                    _id: transaction.savingsGoalId,
                    user: req.userId,
                    currentAmount: { $gte: transaction.amount }
                },
                { $inc: { currentAmount: -transaction.amount } },
                { returnDocument: "after", runValidators: true }
            );

            if (!goal) {
                return res.status(409).json({
                    message:
                        "Could not reverse this contribution because the linked goal is missing or its saved amount is too low. The transaction was not deleted."
                });
            }

            goalUpdated = true;
            goalId = transaction.savingsGoalId;
            goalAmount = transaction.amount;
        }

        // A recurring payment is rolled back only when this is its newest
        // recorded transaction. Deleting an older payment must not rewind a
        // schedule that has already advanced through a later payment.
        if (
            transaction.recurringPaymentId &&
            transaction.recurringPaymentPeriod
        ) {
            const newerTransaction = await Transaction.findOne({
                user: req.userId,
                recurringPaymentId: transaction.recurringPaymentId,
                _id: { $ne: transaction._id },
                createdAt: { $gt: transaction.createdAt }
            }).sort({ createdAt: -1 });

            if (!newerTransaction) {
                const payment = await RecurringPayment.findOne({
                    _id: transaction.recurringPaymentId,
                    user: req.userId
                });

                if (payment) {
                    previousDueDate = payment.nextDueDate;
                    previousLastPaidDate = payment.lastPaidDate;
                    recurringPaymentId = payment._id;

                    // Restore the exact due date that this transaction paid.
                    payment.nextDueDate = transaction.recurringPaymentPeriod;

                    // Set lastPaidDate to the preceding recorded payment date,
                    // if one exists. Otherwise clear it.
                    const previousTransaction = await Transaction.findOne({
                        user: req.userId,
                        recurringPaymentId: payment._id,
                        _id: { $ne: transaction._id },
                        createdAt: { $lt: transaction.createdAt }
                    }).sort({ createdAt: -1 });

                    payment.lastPaidDate = previousTransaction
                        ? previousTransaction.date
                        : null;

                    await payment.save();
                    recurringPaymentUpdated = true;
                }
            }
        }

        try {
            const deleted = await Transaction.findOneAndDelete({
                _id: req.params.id,
                user: req.userId
            });

            if (!deleted) {
                throw new Error("Transaction could not be deleted");
            }
        } catch (deleteError) {
            // Compensate if deletion fails after linked records were updated.
            if (goalUpdated) {
                await SavingsGoal.updateOne(
                    { _id: goalId, user: req.userId },
                    { $inc: { currentAmount: goalAmount } }
                );
            }

            if (recurringPaymentUpdated) {
                await RecurringPayment.updateOne(
                    { _id: recurringPaymentId, user: req.userId },
                    {
                        $set: {
                            nextDueDate: previousDueDate,
                            lastPaidDate: previousLastPaidDate
                        }
                    }
                );
            }

            throw deleteError;
        }

        let message = "Transaction deleted successfully";

        if (transaction.savingsGoalId && transaction.recurringPaymentId) {
            message =
                "Transaction deleted; savings contribution reversed and recurring payment updated";
        } else if (transaction.savingsGoalId) {
            message =
                "Transaction deleted and savings contribution reversed successfully";
        } else if (recurringPaymentUpdated) {
            message =
                "Transaction deleted and recurring payment due date restored";
        }

        res.json({ message });
    } catch (error) {
        console.error("Delete transaction error:", error);
        res.status(500).json({ message: "Failed to delete transaction" });
    }
});

module.exports = router;
