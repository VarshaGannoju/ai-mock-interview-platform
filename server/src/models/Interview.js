const mongoose = require("mongoose");

const MessageSchema = new mongoose.Schema({
  role: { type: String, enum: ["ai", "user"], required: true },
  content: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
});

const QuestionScoreSchema = new mongoose.Schema(
  {
    questionNumber: { type: Number, required: true },
    topic: { type: String, default: "" },
    question: { type: String, required: true },
    answer: { type: String, default: "" },
    marks: { type: Number, required: true, min: 0, max: 10 },
    maxMarks: { type: Number, default: 10 },
    feedback: { type: String, default: "" },
  },
  { _id: false },
);

const InterviewSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  domain: { type: String, required: true },
  jobRole: { type: String, default: "" },
  experienceLevel: { type: String, default: "" },
  preferredTopics: { type: [String], default: [] },
  score: { type: Number, default: 0 },
  totalMarksEarned: { type: Number, default: 0 },
  maxTotalMarks: { type: Number, default: 0 },
  duration: { type: Number, default: 0 }, // minutes
  totalQuestions: { type: Number, default: 3 },
  questionPlan: { type: [String], default: [] },
  questionsAnswered: { type: Number, default: 0 },
  questionScores: { type: [QuestionScoreSchema], default: [] },
  messages: [MessageSchema],
  feedback: { type: String, default: "" },
  strengths: { type: [String], default: [] },
  weaknesses: { type: [String], default: [] },
  suggestions: { type: [String], default: [] },
  isComplete: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Interview", InterviewSchema);