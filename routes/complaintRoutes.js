const express = require("express");
const router = express.Router();

const verifyToken = require("../middleware/authMiddleware");

const {
    createComplaint,
    getMyComplaints,
    getComplaintById,
    getComplaintHistory,
    updateMyComplaint,
    deleteMyComplaint
} = require("../controllers/complaintController");

// All complaint routes require login
router.use(verifyToken);

// Submit complaint
router.post("/", createComplaint);

// View my complaints
router.get("/my", getMyComplaints);

// View complaint history
router.get("/:id/history", getComplaintHistory);

// Update my pending complaint
router.patch("/:id", updateMyComplaint);

// Delete my pending complaint
router.delete("/:id", deleteMyComplaint);

// View single complaint
router.get("/:id", getComplaintById);

module.exports = router;