const express = require("express");
const router = express.Router();

const verifyToken = require("../middleware/authMiddleware");
const verifyAdmin = require("../middleware/adminMiddleware");

const {
    getAllComplaints,
    getMaintenanceStaff,
    updateComplaintStatus,
    assignComplaint,
    createMaintenanceStaff,
    deleteMaintenanceStaff
} = require("../controllers/adminController");

router.use(verifyToken, verifyAdmin);

router.get("/complaints", getAllComplaints);
router.get("/staff", getMaintenanceStaff);

router.post("/staff", createMaintenanceStaff);
router.delete("/staff/:id", deleteMaintenanceStaff);

router.patch("/complaints/:id/status", updateComplaintStatus);
router.post("/complaints/:id/assign", assignComplaint);

module.exports = router;