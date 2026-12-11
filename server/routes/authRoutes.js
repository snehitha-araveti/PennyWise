const express = require("express");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { protect } = require("../middleware/auth");

const router = express.Router();

const signToken = (userId) =>
    jwt.sign({ id: userId }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || "7d"
    });

// POST /api/auth/register
router.post("/register", async (req, res) => {
    try {
        const { name, email, password } = req.body || {};

        if (typeof name !== "string" || !name.trim()) {
            return res.status(400).json({ message: "Name is required" });
        }

        if (typeof email !== "string" || !email.trim()) {
            return res.status(400).json({ message: "Email is required" });
        }

        if (typeof password !== "string" || password.length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters"
            });
        }

        const existing = await User.findOne({ email: email.trim().toLowerCase() });

        if (existing) {
            return res.status(409).json({
                message: "An account with this email already exists"
            });
        }

        const user = await User.create({
            name: name.trim(),
            email: email.trim(),
            password
        });

        res.status(201).json({
            message: "Account created successfully",
            token: signToken(user._id),
            user: user.toPublic()
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "An account with this email already exists"
            });
        }

        if (error.name === "ValidationError") {
            const first = Object.values(error.errors)[0];
            return res.status(400).json({ message: first.message });
        }

        console.error("Register error:", error);
        res.status(500).json({ message: "Could not create account" });
    }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body || {};

        if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
            return res.status(400).json({ message: "Email and password are required" });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        }).select("+password");

        if (!user || !(await user.comparePassword(password))) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        res.json({
            message: "Logged in successfully",
            token: signToken(user._id),
            user: user.toPublic()
        });
    } catch (error) {
        console.error("Login error:", error);
        res.status(500).json({ message: "Could not log in" });
    }
});

// GET /api/auth/me
router.get("/me", protect, (req, res) => {
    res.json({ user: req.user.toPublic() });
});

module.exports = router;
