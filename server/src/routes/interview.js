const express = require("express");
const multer = require("multer");
const {
  setupVoiceInterview,
  transcribeAudio,
  startInterview,
  submitAnswer,
  getInterviews,
  getInterview,
  getRoles,
  recommendRoleSubjects,
  getAnalytics,
  updateWeeklyGoal,
} = require("../controllers/interviewController.js");
const { protect } = require("../middleware/auth.js");

const router = express.Router();

const audioUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (
      file.mimetype.startsWith("audio/") ||
      file.mimetype === "video/webm" ||
      file.mimetype === "application/octet-stream"
    ) {
      cb(null, true);
    } else {
      cb(new Error("Invalid audio file type"), false);
    }
  },
});

router.use(protect); // all routes require auth

router.get("/roles", getRoles);
router.get("/analytics", getAnalytics);
router.patch("/weekly-goal", updateWeeklyGoal);
router.post("/recommend-subjects", recommendRoleSubjects);
router.post("/setup", setupVoiceInterview);
router.post("/transcribe", audioUpload.single("audio"), transcribeAudio);
router.post("/start", startInterview);
router.post("/submit-answer", submitAnswer);
router.get("/", getInterviews);
router.get("/:id", getInterview);

module.exports = router;