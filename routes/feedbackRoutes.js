const express = require("express");
const router = express.Router();

const verifyToken = require("../middleware/authMiddleware");

const {
    submitFeedback,
    getMyFeedback,
    updateMyFeedback,
    deleteMyFeedback
} = require("../controllers/feedbackController");

router.use(verifyToken);

// View my feedback
router.get("/my", getMyFeedback);

// Submit feedback for a complaint
router.post("/:id", submitFeedback);

// Edit feedback using feedback_id
router.patch("/:id", updateMyFeedback);

// Delete feedback using feedback_id
router.delete("/:id", deleteMyFeedback);

module.exports = router;