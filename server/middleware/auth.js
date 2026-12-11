const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Requires "Authorization: Bearer <token>" and sets req.userId / req.user.
const protect = async (req, res, next) => {
    try {
        const header = req.headers.authorization || "";
        const [scheme, token] = header.split(" ");

        if (scheme !== "Bearer" || !token) {
            return res.status(401).json({ message: "Please log in to continue" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id);

        if (!user) {
            return res.status(401).json({ message: "Account no longer exists. Please log in again" });
        }

        req.user = user;
        req.userId = user._id;
        next();
    } catch (error) {
        return res.status(401).json({ message: "Session expired. Please log in again" });
    }
};

// Removes ownership fields so a client can never assign a record to someone else.
const stripOwner = (body = {}) => {
    const { user, _id, ...rest } = body;
    return rest;
};

module.exports = { protect, stripOwner };
