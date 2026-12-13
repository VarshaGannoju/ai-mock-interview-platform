const Groq = require("groq-sdk");
const { toFile } = require("groq-sdk");
const Interview = require("../models/Interview.js");
const User = require("../models/User.js");

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const GROQ_MODEL = process.env.GROQ_MODEL || "qwen/qwen3.8-27b";
const WHISPER_MODEL = process.env.GROQ_WHISPER_MODEL || "whisper-large-v3-turbo";

function extractJsonObject(raw) {
  if (!raw) return null;
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    return JSON.parse(match[0]);
  } catch {
    return null;
  }
}

function buildRoleContext({ domain, jobRole, experienceLevel, preferredTopics }) {
  const parts = [`Domain: ${domain || "General"}`];
  if (jobRole) parts.push(`Target Job Role: ${jobRole}`);
  if (experienceLevel) parts.push(`Experience Level: ${experienceLevel}`);
  if (Array.isArray(preferredTopics) && preferredTopics.length > 0) {
    parts.push(`Preferred Topics: ${preferredTopics.join(", ")}`);
  }
  return parts.join(" | ");
}

function isNonTechnicalTopic(topic) {
  const t = String(topic || "").toLowerCase();
  return /\b(general|behavioural|behavioral|hr|soft skill|communication|leadership|teamwork|culture|situational|non-technical|nontechnical|personal|career)\b/.test(
    t,
  );
}

const systemPrompt = (context) =>
  `
You are an experienced interviewer conducting a realistic mock interview (supporting both technical and non-technical/behavioural rounds).
Candidate context: ${context}
Ask one clear, specific, spoken-friendly question at a time tailored to the candidate's role, experience level, and preferred topics.
Return ONLY the question, nothing else.
`.trim();

const ROLE_CATALOG = [
  {
    id: "frontend",
    title: "Frontend Developer",
    icon: "🎨",
    domain: "React",
    description: "UI architecture, React, browser internals, and web performance",
    subjects: [
      { name: "React & Component Lifecycle", reason: "Core framework patterns, hooks, and rendering behavior", priority: "Core" },
      { name: "JavaScript & TypeScript", reason: "Closures, event loop, async patterns, and type safety", priority: "Core" },
      { name: "State Management", reason: "Context, reducers, caching, and client/server state sync", priority: "Core" },
      { name: "CSS & Responsive Design", reason: "Flexbox, Grid, layout stability, and accessible UI", priority: "Recommended" },
      { name: "Web Performance", reason: "Memoization, code splitting, bundle size, and Core Web Vitals", priority: "Recommended" },
      { name: "Browser APIs & Security", reason: "DOM events, storage, CORS, and XSS prevention", priority: "Recommended" },
    ],
  },
  {
    id: "backend",
    title: "Backend Developer",
    icon: "⚙️",
    domain: "JavaScript/Node.js",
    description: "APIs, databases, authentication, scalability, and server reliability",
    subjects: [
      { name: "API Design (REST & GraphQL)", reason: "Routing, validation, status codes, and versioning", priority: "Core" },
      { name: "Database Design & Indexing", reason: "SQL/NoSQL modeling, query optimization, and transactions", priority: "Core" },
      { name: "Authentication & Security", reason: "JWT, OAuth, password hashing, and rate limiting", priority: "Core" },
      { name: "Concurrency & Async Processing", reason: "Event loop, worker queues, and background jobs", priority: "Recommended" },
      { name: "Caching & Performance", reason: "Redis caching strategies, invalidation, and latency tuning", priority: "Recommended" },
      { name: "System Design & Scalability", reason: "Load balancing, horizontal scaling, and fault tolerance", priority: "Recommended" },
    ],
  },
  {
    id: "fullstack",
    title: "Full Stack Developer",
    icon: "🧩",
    domain: "System Design",
    description: "End-to-end web apps across frontend UI, backend services, and data",
    subjects: [
      { name: "React & Modern Frontend", reason: "Component design, forms, routing, and hydration", priority: "Core" },
      { name: "Node.js & REST APIs", reason: "Middleware, error handling, and service architecture", priority: "Core" },
      { name: "Database Modeling & Queries", reason: "Schema design, relations, aggregations, and indexes", priority: "Core" },
      { name: "Auth & End-to-End Security", reason: "Sessions, JWTs, CORS, and input sanitization", priority: "Recommended" },
      { name: "System Integration & Caching", reason: "Client-server data flow, optimistic UI, and caching", priority: "Recommended" },
      { name: "Deployment & CI/CD", reason: "Docker, environment config, logging, and monitoring", priority: "Recommended" },
    ],
  },
  {
    id: "python",
    title: "Python Developer",
    icon: "🐍",
    domain: "Python",
    description: "Python internals, backend frameworks, data structures, and testing",
    subjects: [
      { name: "Core Python & OOP", reason: "Decorators, generators, context managers, and dunder methods", priority: "Core" },
      { name: "Data Structures & Algorithms", reason: "Lists, dicts, sets, complexity analysis, and problem solving", priority: "Core" },
      { name: "FastAPI / Django / Flask", reason: "Request lifecycle, dependency injection, and serializers", priority: "Core" },
      { name: "Asyncio & Concurrency", reason: "Coroutines, GIL implications, threading, and multiprocessing", priority: "Recommended" },
      { name: "Databases & ORMs", reason: "SQLAlchemy/Django ORM queries, N+1 prevention, and migrations", priority: "Recommended" },
      { name: "Testing & Packaging", reason: "Pytest fixtures, mocking, virtualenvs, and type hints", priority: "Recommended" },
    ],
  },
  {
    id: "java",
    title: "Java Developer",
    icon: "☕",
    domain: "System Design",
    description: "Core Java, JVM internals, Spring Boot, concurrency, and enterprise APIs",
    subjects: [
      { name: "Core Java & JVM Internals", reason: "Memory model, garbage collection, and OOP principles", priority: "Core" },
      { name: "Spring Boot & Microservices", reason: "DI/IoC, REST controllers, filters, and service communication", priority: "Core" },
      { name: "Collections & Streams API", reason: "HashMap internals, generics, lambdas, and functional pipelines", priority: "Core" },
      { name: "Multithreading & Concurrency", reason: "ExecutorService, locks, CompletableFuture, and thread safety", priority: "Recommended" },
      { name: "SQL, JPA & Hibernate", reason: "Entity mapping, fetch types, caching, and transaction management", priority: "Recommended" },
      { name: "Design Patterns & Testing", reason: "SOLID principles, JUnit/Mockito, and clean architecture", priority: "Recommended" },
    ],
  },
  {
    id: "datascience",
    title: "Data Scientist",
    icon: "📊",
    domain: "Data Science",
    description: "Statistics, machine learning, data wrangling, and model evaluation",
    subjects: [
      { name: "Machine Learning Algorithms", reason: "Supervised/unsupervised models, bias-variance tradeoff", priority: "Core" },
      { name: "Statistics & Probability", reason: "Hypothesis testing, distributions, p-values, and A/B testing", priority: "Core" },
      { name: "Python, Pandas & NumPy", reason: "Data cleaning, vectorization, and exploratory analysis", priority: "Core" },
      { name: "Feature Engineering & Evaluation", reason: "Cross-validation, precision/recall, ROC-AUC, and leakage", priority: "Recommended" },
      { name: "SQL & Data Pipelines", reason: "Window functions, joins, and large-scale data preparation", priority: "Recommended" },
      { name: "Model Deployment & MLOps", reason: "Serving latency, drift monitoring, and reproducibility", priority: "Recommended" },
    ],
  },
  {
    id: "devops",
    title: "DevOps Engineer",
    icon: "🚀",
    domain: "DevOps",
    description: "CI/CD automation, containers, Kubernetes, cloud infra, and observability",
    subjects: [
      { name: "Docker & Containers", reason: "Multi-stage builds, image security, and container networking", priority: "Core" },
      { name: "Kubernetes Orchestration", reason: "Pods, deployments, services, scaling, and troubleshooting", priority: "Core" },
      { name: "CI/CD Pipelines", reason: "Automated builds, testing gates, blue-green & canary deploys", priority: "Core" },
      { name: "Cloud & Infrastructure as Code", reason: "Terraform, IAM, VPC networking, and cloud reliability", priority: "Recommended" },
      { name: "Linux & Networking", reason: "Processes, DNS, TLS, reverse proxies, and shell debugging", priority: "Recommended" },
      { name: "Monitoring & Incident Response", reason: "Logs, metrics, SLIs/SLOs, and alerting strategies", priority: "Recommended" },
    ],
  },
];

function getSingleMissingQuestion(profile, domain) {
  if (!profile.jobRole) {
    return "What target job role are you preparing for?";
  }
  if (!profile.experienceLevel) {
    return `Got it, ${profile.jobRole}. What is your current experience level (for example, student, fresher, junior, mid-level, or senior)?`;
  }
  const domainOption =
    domain && domain.toLowerCase() !== "general"
      ? `${domain}, General and Behavioural questions, or a balanced mix`
      : "General and Behavioural questions, specific technical topics, or would you like me to suggest a general mix";
  return `Thanks! What topics would you like to focus on—such as ${domainOption}?`;
}

// ── Conversational Voice Intake (Role, Experience, Topics) ──
const setupVoiceInterview = async (req, res) => {
  try {
    const {
      message,
      domain = "General",
      currentProfile = {},
      history = [],
    } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ message: "Message is required" });
    }

    const transcriptText = [
      ...history
        .slice(-6)
        .map(
          (m) =>
            `${m.role === "user" ? "Candidate" : "Interviewer"}: ${m.content}`,
        ),
      `Candidate: ${message.trim()}`,
    ].join("\n");

    const prompt = `
You are a friendly AI voice interviewer conducting a short onboarding conversation before starting either a technical OR non-technical (General / Behavioural) mock interview.
Default category in the app: "${domain}".
Already known details: ${JSON.stringify({
      jobRole: currentProfile.jobRole || "",
      experienceLevel: currentProfile.experienceLevel || "",
      preferredTopics: currentProfile.preferredTopics || [],
    })}

Conversation so far:
${transcriptText}

Extract or update ONLY what the candidate clearly stated:
1. "jobRole": e.g. "Junior Software Developer", "Frontend Developer", "Product Manager", "Student". Keep the existing jobRole if already known unless the candidate changes it.
2. "experienceLevel": Accept natural phrasing like "Third-year student", "Fresher", "2 years", "Entry level", "Junior", "Mid-level", "Senior".
   IMPORTANT: If the candidate ONLY gave a role title like "Junior Software Developer" in this turn and has NOT separately stated their experience/student level yet, leave "experienceLevel" empty ("") so we can ask their experience level next—UNLESS they also stated their experience (e.g. "I am a third-year student applying for Junior Software Developer").
3. "preferredTopics": Array of 1-5 topics.
   - Accept BOTH technical topics (e.g. ["React", "SQL"]) AND non-technical topics (e.g. ["General", "Behavioural"], ["General and Behavioural Questions"], ["Communication", "Leadership"]).
   - Do NOT reject "General", "Behavioural", or "Non-technical" or ask for technical subjects instead!
   - If the candidate says they have no specific preference, wants a general mix, says "anything", "you decide", or "suggest topics", automatically populate a balanced mix of 2-3 topics appropriate for their role and level (e.g. ["General", "Behavioural", "Problem Solving"] or role-relevant topics) and treat topics as complete!

Rules for "ready" and "reply":
- If ALL THREE (jobRole, experienceLevel, and at least 1 topic in preferredTopics) are now known:
  - Set "ready": true.
  - Write a brief 1-sentence "reply" introducing the start of the interview (NO confirmation question, NO "does that sound good?").
- Otherwise:
  - Set "ready": false.
  - Ask ONLY ONE concise question for the NEXT single missing field (never ask for already-known fields, and never ask two missing fields in the same reply).
  - If asking for "preferredTopics", invite either General/Behavioural questions, specific technical topics, or letting you pick a general mix (do not force technical topics).

Respond ONLY with valid JSON:
{
  "ready": true | false,
  "jobRole": "string",
  "experienceLevel": "string",
  "preferredTopics": ["topic1"],
  "reply": "string"
}
`.trim();

    const completion = await groq.chat.completions.create({
      model: GROQ_MODEL,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3,
      max_tokens: 350,
    });

    const raw = (completion.choices[0]?.message?.content || "").trim();
    const parsed = extractJsonObject(raw);

    if (!parsed) {
      const safeProfile = {
        jobRole: (currentProfile.jobRole || "").trim(),
        experienceLevel: (currentProfile.experienceLevel || "").trim(),
        preferredTopics: Array.isArray(currentProfile.preferredTopics)
          ? currentProfile.preferredTopics
          : [],
      };
      return res.json({
        ready: false,
        profile: safeProfile,
        reply: getSingleMissingQuestion(safeProfile, domain),
      });
    }

    const mergedTopics = Array.isArray(parsed.preferredTopics)
      ? parsed.preferredTopics.map((t) => String(t).trim()).filter(Boolean)
      : currentProfile.preferredTopics || [];

    const profile = {
      jobRole: (parsed.jobRole || currentProfile.jobRole || "").trim(),
      experienceLevel: (
        parsed.experienceLevel ||
        currentProfile.experienceLevel ||
        ""
      ).trim(),
      preferredTopics: mergedTopics,
    };

    const hasAll =
      Boolean(profile.jobRole) &&
      Boolean(profile.experienceLevel) &&
      profile.preferredTopics.length > 0;

    // Auto-ready whenever all 3 are understood—do not require extra confirmation
    const ready = hasAll;

    let reply = (parsed.reply || "").trim();
    if (ready) {
      if (!reply || reply.includes("?")) {
        reply = `Great, starting your ${profile.experienceLevel} ${profile.jobRole} interview covering ${profile.preferredTopics.join(", ")}.`;
      }
    } else if (!reply) {
      reply = getSingleMissingQuestion(profile, domain);
    }

    return res.json({
      ready,
      profile,
      reply,
    });
  } catch (err) {
    console.error("setupVoiceInterview error:", err);
    res.status(500).json({
      message: "Failed to process interview details",
      error: err.message,
    });
  }
};

// ── Speech-to-Text via Groq Whisper ───────────────────────
const transcribeAudio = async (req, res) => {
  try {
    if (!req.file || !req.file.buffer || req.file.buffer.length === 0) {
      return res.status(400).json({ message: "Audio file is required" });
    }

    const filename = req.file.originalname || "recording.webm";
    const mimeType = req.file.mimetype || "audio/webm";
    const audioFile = await toFile(req.file.buffer, filename, {
      type: mimeType,
    });

    const transcription = await groq.audio.transcriptions.create({
      file: audioFile,
      model: WHISPER_MODEL,
      language: "en",
    });

    const text = (transcription?.text || "").trim();
    return res.json({ text });
  } catch (err) {
    console.error("transcribeAudio error:", err);
    res.status(500).json({
      message: "Failed to transcribe audio",
      error: err.message,
    });
  }
};

function getQuestionsPerTopic(experienceLevel) {
  const normalized = String(experienceLevel || "").trim().toLowerCase();
  if (
    normalized.includes("senior") ||
    normalized.includes("lead") ||
    normalized.includes("staff") ||
    normalized.includes("principal") ||
    normalized.includes("architect")
  ) {
    return 5;
  }
  if (
    normalized.includes("mid") ||
    normalized.includes("intermediate")
  ) {
    return 4;
  }
  // Junior / entry-level / unspecified defaults to 3 questions per topic
  return 3;
}

function getTopicDepthHint(roundNumber) {
  if (roundNumber <= 1) {
    return "core concepts and foundational principles";
  }
  if (roundNumber === 2) {
    return "practical real-world implementation, debugging, or usage scenarios";
  }
  if (roundNumber === 3) {
    return "edge cases, optimization, and engineering trade-offs";
  }
  return "architecture, scalability, and advanced production scenarios";
}

function buildQuestionPlan({ domain, experienceLevel, preferredTopics }) {
  const seen = new Set();
  const topics = [];

  if (Array.isArray(preferredTopics)) {
    for (const raw of preferredTopics) {
      const cleaned = String(raw || "").trim();
      if (!cleaned) continue;
      const key = cleaned.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      topics.push(cleaned);
    }
  }

  if (topics.length === 0) {
    topics.push(String(domain || "General").trim() || "General");
  }

  const questionsPerTopic = getQuestionsPerTopic(experienceLevel);
  const questionPlan = [];
  for (let round = 0; round < questionsPerTopic; round++) {
    for (const topic of topics) {
      questionPlan.push(topic);
    }
  }

  return {
    topics,
    questionsPerTopic,
    questionPlan,
    totalQuestions: questionPlan.length,
  };
}


// ── Start Interview ───────────────────────────────────────
const startInterview = async (req, res) => {
  try {
    const {
      domain,
      jobRole = "",
      experienceLevel = "",
      preferredTopics = [],
    } = req.body;
    if (!domain) return res.status(400).json({ message: "Domain is required" });

    const { topics, questionPlan, totalQuestions } = buildQuestionPlan({
      domain,
      experienceLevel,
      preferredTopics,
    });

    const firstTopic = questionPlan[0];
    const context = buildRoleContext({
      domain,
      jobRole,
      experienceLevel,
      preferredTopics: topics,
    });

    const firstIsNonTech = isNonTechnicalTopic(firstTopic);
    const completion = await groq.chat.completions.create({
      model: GROQ_MODEL,
      messages: [
        { role: "system", content: systemPrompt(context) },
        {
          role: "user",
          content: firstIsNonTech
            ? `Start the interview (Question 1 of ${totalQuestions}).
Target topic: "${firstTopic}" (non-technical / behavioural round).
Ask one clear, spoken-friendly behavioural, situational, or general career question tailored to the candidate's role and experience level (do NOT ask coding or technical trivia). Only ask the question, no preamble.`
            : `Start the interview (Question 1 of ${totalQuestions}).
Target topic for this question: "${firstTopic}" (focus on ${getTopicDepthHint(1)}).
Ask one clear, spoken-friendly technical question specifically on "${firstTopic}". Only ask the question, no preamble.`,
        },
      ],
      temperature: 0.7,
      max_tokens: 220,
    });

    const firstQuestion =
      (completion.choices[0]?.message?.content || "").trim() ||
      (firstIsNonTech
        ? "Tell me about a challenging project or teamwork situation you handled recently, what your role was, and what you learned from it."
        : `Let's start with ${firstTopic}. Can you explain its core concepts and how you've used it in practice?`);

    const interview = await Interview.create({
      userId: req.userId,
      domain,
      jobRole,
      experienceLevel,
      preferredTopics: topics,
      totalQuestions,
      questionPlan,
      questionsAnswered: 0,
      messages: [{ role: "ai", content: firstQuestion }],
    });

    res.status(201).json({
      sessionId: interview._id,
      question: firstQuestion,
      totalQuestions,
      questionsAnswered: 0,
      currentTopic: firstTopic,
      topics,
    });
  } catch (err) {
    console.error("startInterview error:", err);
    res
      .status(500)
      .json({ message: "Failed to start interview", error: err.message });
  }
};

const MAX_MARKS_PER_QUESTION = 10;

function isZeroMarkAnswer(rawAnswer) {
  const cleaned = String(rawAnswer || "")
    .trim()
    .toLowerCase()
    .replace(/[^\w\s']/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return true;

  const exactNonAnswers = [
    /^(?:i )?(?:really |honestly |sorry )?(?:don'?t|do not) know(?: this(?: one)?)?(?: at all)?$/,
    /^(?:idk|no idea|i have no idea|no clue|i have no clue|not sure|i'?m not sure|im not sure|pass|skip|next|next question|no answer|nothing|none|na|n a|cannot answer|can'?t answer|i cannot answer|i can'?t answer|never heard of (?:it|that|this))$/,
  ];
  if (exactNonAnswers.some((re) => re.test(cleaned))) {
    return true;
  }

  const wordCount = cleaned.split(" ").length;
  if (
    wordCount <= 8 &&
    /\b(?:don'?t know|do not know|no idea|no clue|cannot answer|can'?t answer|skip this|pass on this)\b/.test(
      cleaned,
    )
  ) {
    return true;
  }

  return false;
}

async function evaluateSingleAnswer({ context, topic, question, answer }) {
  const nonTechnical = isNonTechnicalTopic(topic);

  if (isZeroMarkAnswer(answer)) {
    return {
      marks: 0,
      maxMarks: MAX_MARKS_PER_QUESTION,
      feedback: nonTechnical
        ? `No valid answer was provided for ${topic} (0/${MAX_MARKS_PER_QUESTION} marks). Prepare concrete examples to answer clearly.`
        : `No valid technical answer was provided for ${topic} (0/${MAX_MARKS_PER_QUESTION} marks). Review the core concepts for this topic.`,
    };
  }

  const evalPrompt = nonTechnical
    ? `You are a strict, objective interviewer evaluating a General/Behavioural response (${context}).
Topic: "${topic}"
Question asked: "${question}"
Candidate answer: "${answer}"

Score ONLY the merit, relevance, completeness, and clarity of this answer from 0 to ${MAX_MARKS_PER_QUESTION} marks using this strict rubric:
- 0: Blank, "don't know", refusal, filler, or completely irrelevant/off-topic response. Do NOT award marks for politeness or honesty.
- 1-3: Very vague or generic statement lacking a concrete example, context, or clear reasoning.
- 4-6: Relevant response with some context, but missing specific actions, reflection, or structure (e.g., STAR).
- 7-8: Clear, relevant, well-structured answer with a concrete example and outcome.
- 9-10: Compelling, specific, well-structured response with clear Situation, Task, Action, and Result/takeaway.

Respond ONLY with valid JSON:
{
  "marks": 0,
  "feedback": "1-2 objective sentences explaining the strengths or gaps that justify this mark."
}`
    : `You are a strict, objective technical interviewer (${context}).
Topic: "${topic}"
Question asked: "${question}"
Candidate answer: "${answer}"

Score ONLY the technical merit of this answer from 0 to ${MAX_MARKS_PER_QUESTION} marks using this strict rubric:
- 0: Blank, "don't know", refusal, filler, or completely irrelevant/off-topic/nonsensical response. Do NOT award any marks for honesty, politeness, effort, or repeating the question.
- 1-3: Mentions a loosely related keyword but mostly inaccurate, vague, or missing core logic.
- 4-6: Partially correct core concept, but incomplete, superficial, or lacking clarity.
- 7-8: Technically accurate, relevant, and clear with only minor omissions.
- 9-10: Thorough, technically accurate, well-structured, and directly answers the question.

Respond ONLY with valid JSON:
{
  "marks": 0,
  "feedback": "1-2 objective sentences explaining the technical strengths or gaps that justify this mark."
}`;

  const response = await groq.chat.completions.create({
    model: GROQ_MODEL,
    messages: [{ role: "user", content: evalPrompt }],
    temperature: 0.2,
    max_tokens: 220,
  });

  const raw = (response.choices[0]?.message?.content || "").trim();
  const parsed = extractJsonObject(raw);
  const parsedMarks = Number(parsed?.marks);
  const marks = Number.isFinite(parsedMarks)
    ? Math.max(0, Math.min(MAX_MARKS_PER_QUESTION, Math.round(parsedMarks)))
    : 0;

  const feedback =
    (parsed?.feedback || "").trim() ||
    (marks === 0
      ? `The response was not relevant or accurate for ${topic} (0/${MAX_MARKS_PER_QUESTION} marks).`
      : `Evaluated at ${marks}/${MAX_MARKS_PER_QUESTION} marks.`);

  return {
    marks,
    maxMarks: MAX_MARKS_PER_QUESTION,
    feedback,
  };
}

// ── Submit Answer ─────────────────────────────────────────
const submitAnswer = async (req, res) => {
  try {
    const { sessionId, answer, domain = "General" } = req.body;

    if (!sessionId || answer === undefined || answer === null)
      return res.status(400).json({ message: "Missing required fields" });

    const interview = await Interview.findOne({
      _id: sessionId,
      userId: req.userId,
    });
    if (!interview)
      return res.status(404).json({ message: "Session not found" });

    if (interview.isComplete) {
      return res.status(400).json({ message: "Interview is already complete" });
    }

    const totalQuestions = interview.totalQuestions || 3;
    const questionPlan =
      Array.isArray(interview.questionPlan) && interview.questionPlan.length > 0
        ? interview.questionPlan
        : Array.from(
            { length: totalQuestions },
            () => interview.domain || domain,
          );

    const currentIndex = interview.questionsAnswered || 0;
    const currentTopic =
      questionPlan[currentIndex] || interview.domain || domain;

    const context = buildRoleContext({
      domain: interview.domain || domain,
      jobRole: interview.jobRole,
      experienceLevel: interview.experienceLevel,
      preferredTopics: interview.preferredTopics,
    });

    const lastQuestion =
      [...interview.messages]
        .reverse()
        .find((m) => m.role === "ai" && !m.content.startsWith("Feedback"))
        ?.content || "";

    const cleanedAnswer = String(answer).trim();

    // 1️⃣ Score & evaluate the current answer strictly (0-10 marks)
    const answerEval = await evaluateSingleAnswer({
      context,
      topic: currentTopic,
      question: lastQuestion,
      answer: cleanedAnswer,
    });

    const nextAnsweredCount = currentIndex + 1;
    const isComplete = nextAnsweredCount >= totalQuestions;

    // 2️⃣ Save user answer, per-question score, and feedback to DB
    interview.questionScores.push({
      questionNumber: currentIndex + 1,
      topic: currentTopic,
      question: lastQuestion,
      answer: cleanedAnswer,
      marks: answerEval.marks,
      maxMarks: answerEval.maxMarks,
      feedback: answerEval.feedback,
    });

    interview.messages.push({
      role: "user",
      content: cleanedAnswer || "(No answer provided)",
      timestamp: new Date(),
    });
    interview.messages.push({
      role: "ai",
      content: `Feedback (${answerEval.marks}/${answerEval.maxMarks}): ${answerEval.feedback}`,
      timestamp: new Date(),
    });
    interview.questionsAnswered = nextAnsweredCount;

    // ── Complete path: exact total-marks percentage + consistent AI summary ──
    if (isComplete) {
      const totalMarksEarned = interview.questionScores.reduce(
        (sum, item) => sum + (item.marks || 0),
        0,
      );
      const maxTotalMarks =
        interview.questionScores.length * MAX_MARKS_PER_QUESTION;
      const finalScore =
        maxTotalMarks > 0
          ? Math.round((totalMarksEarned / maxTotalMarks) * 100)
          : 0;

      const topicsCovered =
        interview.preferredTopics && interview.preferredTopics.length > 0
          ? interview.preferredTopics.join(", ")
          : interview.domain || domain;

      let overallFeedback = "";
      let strengths = [];
      let weaknesses = [];
      let suggestions = [];

      if (totalMarksEarned === 0) {
        overallFeedback = `You scored 0% (0/${maxTotalMarks} marks) because none of the responses provided accurate technical explanations for the questions asked.`;
        strengths = [];
        weaknesses = [
          `No technically valid answers were given across the covered topics (${topicsCovered}).`,
        ];
        suggestions = [
          `Review foundational concepts and terminology in ${topicsCovered}.`,
          "Practice explaining core concepts aloud with concrete examples before retaking.",
        ];
      } else {
        const scoredBreakdown = interview.questionScores
          .map(
            (q) =>
              `Q${q.questionNumber} [Topic: ${q.topic}] (${q.marks}/${q.maxMarks} marks)\nQuestion: ${q.question}\nAnswer: ${q.answer || "(No answer)"}\nQuestion Feedback: ${q.feedback}`,
          )
          .join("\n\n");

        const evalPrompt = `You are a senior technical interviewer summarizing a completed ${totalQuestions}-question mock interview.
Candidate context: ${context}
Topics covered: ${topicsCovered}
Computed Final Score: ${finalScore}% (${totalMarksEarned}/${maxTotalMarks} total marks)

Per-Question Scores & Answers:
${scoredBreakdown}

Provide an honest, objective summary that is STRICTLY consistent with the computed score of ${finalScore}% (${totalMarksEarned}/${maxTotalMarks} marks) and the per-question marks above.
Respond ONLY with valid JSON:
{
  "overallFeedback": "2-3 objective sentences summarizing actual performance across the topics, consistent with ${finalScore}%.",
  "strengths": ["only genuine technical strengths shown in answers that earned >= 6/10 marks; empty array [] if none"],
  "weaknesses": ["specific technical gaps, 0-mark topics, or weak answers observed"],
  "suggestions": ["concrete, actionable study/practice suggestions targeting the lowest-scoring topics"]
}

Rules:
- Do NOT praise effort, honesty, or "don't know" answers as strengths.
- If no question earned >= 6/10 marks, keep "strengths" as [] or mention only genuinely accurate technical points demonstrated.`;

        const evalResponse = await groq.chat.completions.create({
          model: GROQ_MODEL,
          messages: [{ role: "user", content: evalPrompt }],
          temperature: 0.3,
          max_tokens: 850,
        });

        const evalRaw = (
          evalResponse.choices[0]?.message?.content || ""
        ).trim();
        const parsedEval = extractJsonObject(evalRaw);

        overallFeedback =
          (parsedEval?.overallFeedback || "").trim() ||
          `You scored ${finalScore}% (${totalMarksEarned}/${maxTotalMarks} marks) across ${totalQuestions} questions.`;
        strengths = Array.isArray(parsedEval?.strengths)
          ? parsedEval.strengths.map(String).filter(Boolean)
          : [];
        weaknesses = Array.isArray(parsedEval?.weaknesses)
          ? parsedEval.weaknesses.map(String).filter(Boolean)
          : [];
        suggestions = Array.isArray(parsedEval?.suggestions)
          ? parsedEval.suggestions.map(String).filter(Boolean)
          : [];
      }

      interview.score = finalScore;
      interview.totalMarksEarned = totalMarksEarned;
      interview.maxTotalMarks = maxTotalMarks;
      interview.isComplete = true;
      interview.feedback = overallFeedback;
      interview.strengths = strengths;
      interview.weaknesses = weaknesses;
      interview.suggestions = suggestions;
      interview.duration = Math.max(
        1,
        Math.round((Date.now() - interview.createdAt.getTime()) / 60000),
      );

      await interview.save();

      return res.json({
        feedback: overallFeedback,
        answerFeedback: answerEval.feedback,
        questionMarks: answerEval.marks,
        maxMarks: answerEval.maxMarks,
        score: finalScore,
        totalMarksEarned,
        maxTotalMarks,
        questionScores: interview.questionScores,
        strengths,
        weaknesses,
        suggestions,
        isComplete: true,
        questionsAnswered: nextAnsweredCount,
        totalQuestions,
      });
    }

    // ── Continue path: generate next topic-targeted question ──
    const nextTopic =
      questionPlan[nextAnsweredCount] || interview.domain || domain;
    const topicRoundNumber = questionPlan
      .slice(0, nextAnsweredCount + 1)
      .filter((t) => t.toLowerCase() === nextTopic.toLowerCase()).length;

    const priorQuestions = interview.messages
      .filter((m) => m.role === "ai" && !m.content.startsWith("Feedback"))
      .map((m) => m.content);

    const nextIsNonTech = isNonTechnicalTopic(nextTopic);
    const nextQuestionResponse = await groq.chat.completions.create({
      model: GROQ_MODEL,
      messages: [
        {
          role: "user",
          content: `You are an experienced interviewer (${context}).
Progress: Question ${nextAnsweredCount + 1} of ${totalQuestions}.
Assigned topic for THIS question: "${nextTopic}" (Topic question #${topicRoundNumber}).

Previously asked questions (DO NOT repeat or rephrase these):
${priorQuestions.map((q, i) => `${i + 1}. ${q}`).join("\n")}

Candidate's latest answer: "${cleanedAnswer.substring(0, 300)}"

${
  nextIsNonTech
    ? `Ask ONE clear, spoken-friendly behavioural, situational (STAR-style), communication, teamwork, or general career question specifically for "${nextTopic}" tailored to the candidate's role and experience level (do NOT ask coding trivia).`
    : `Ask ONE clear, spoken-friendly technical question specifically about "${nextTopic}" focusing on ${getTopicDepthHint(topicRoundNumber)} and appropriate for the candidate's level.`
}
Return ONLY the new question, nothing else.`,
        },
      ],
      temperature: 0.7,
      max_tokens: 200,
    });

    const nextQuestion =
      (nextQuestionResponse.choices[0]?.message?.content || "").trim() ||
      (nextIsNonTech
        ? `Tell me about a time you had to collaborate with others or adapt quickly while working on a project.`
        : `Moving to ${nextTopic}: how would you approach debugging or optimizing a real-world issue in ${nextTopic}?`);

    interview.messages.push({
      role: "ai",
      content: nextQuestion,
      timestamp: new Date(),
    });

    await interview.save();

    return res.json({
      feedback: answerEval.feedback,
      questionMarks: answerEval.marks,
      maxMarks: answerEval.maxMarks,
      nextQuestion,
      isComplete: false,
      questionsAnswered: nextAnsweredCount,
      totalQuestions,
      currentTopic: nextTopic,
    });
  } catch (err) {
    console.error("submitAnswer error:", err);
    res
      .status(500)
      .json({ message: "Internal server error", error: err.message });
  }
};

// ── Get All Completed Interviews ──────────────────────────
const getInterviews = async (req, res) => {
  try {
    const interviews = await Interview.find({
      userId: req.userId,
      isComplete: true,
    })
      .select(
        "domain jobRole experienceLevel preferredTopics score duration questionsAnswered createdAt",
      )
      .sort({ createdAt: -1 });

    const mapped = interviews.map((i) => ({
      id: i._id,
      topic: i.domain,
      jobRole: i.jobRole,
      experienceLevel: i.experienceLevel,
      preferredTopics: i.preferredTopics,
      score: i.score,
      duration: i.duration,
      date: i.createdAt,
    }));

    res.json({ interviews: mapped });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Failed to fetch interviews", error: err.message });
  }
};

// ── Get Single Interview ──────────────────────────────────
const getInterview = async (req, res) => {
  try {
    const interview = await Interview.findOne({
      _id: req.params.id,
      userId: req.userId,
    });
    if (!interview)
      return res.status(404).json({ message: "Interview not found" });
    res.json({ interview });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// ── Role-Based Interview Prep: Preset Roles ──────────────
const getRoles = (req, res) => {
  res.json({ roles: ROLE_CATALOG });
};

const SUBJECT_CACHE_TTL_MS = 30 * 60 * 1000;
const SUBJECT_CACHE_MAX = 200;
const subjectCache = new Map();
const subjectInFlight = new Map();

function buildFallbackSubjects(roleName) {
  return [
    {
      name: `${roleName} Core Fundamentals`,
      reason: `Essential concepts and day-to-day engineering practices for ${roleName}`,
      priority: "Core",
    },
    {
      name: "Data Structures & Problem Solving",
      reason: "Algorithmic thinking and practical coding efficiency",
      priority: "Core",
    },
    {
      name: "System & Architecture Design",
      reason: "Designing scalable, maintainable solutions for production",
      priority: "Core",
    },
    {
      name: "Databases & Data Modeling",
      reason: "Schema design, query performance, and data integrity",
      priority: "Recommended",
    },
    {
      name: "Testing, Debugging & Quality",
      reason: "Unit/integration testing, observability, and edge cases",
      priority: "Recommended",
    },
    {
      name: "Security & Best Practices",
      reason: "Common vulnerabilities, auth patterns, and code reliability",
      priority: "Recommended",
    },
  ];
}

// ── Role-Based Interview Prep: Dynamic Subject Recommendations ──
const recommendRoleSubjects = async (req, res) => {
  try {
    const {
      jobRole,
      experienceLevel = "Mid",
      forceRefresh = false,
    } = req.body;
    const roleName = (jobRole || "").trim();
    const levelName = String(experienceLevel || "Mid").trim();
    if (!roleName) {
      return res.status(400).json({ message: "jobRole is required" });
    }

    const cacheKey = `${roleName.toLowerCase()}::${levelName.toLowerCase()}`;

    if (!forceRefresh) {
      const cached = subjectCache.get(cacheKey);
      if (cached && Date.now() - cached.createdAt < SUBJECT_CACHE_TTL_MS) {
        return res.json({ ...cached.payload, cached: true });
      }
    }

    const matchedPreset = ROLE_CATALOG.find(
      (r) =>
        r.title.toLowerCase() === roleName.toLowerCase() ||
        r.id.toLowerCase() === roleName.toLowerCase(),
    );

    const runRecommendation = async () => {
      const prompt = `Target Job Role: "${roleName}"
Experience Level: "${levelName}"
Recommend 6 interview subjects tailored specifically to this role and level.
Return ONLY valid JSON:
{
  "domain": "one of: JavaScript/Node.js, React, Python, Data Science, DevOps, System Design, Database Design, General",
  "subjects": [
    { "name": "2-5 word subject", "reason": "1 concise sentence why it matters for ${levelName} ${roleName}", "priority": "Core" }
  ]
}
Mark top 3 as "Core" and remaining 3 as "Recommended".`;

      const completion = await groq.chat.completions.create({
        model: GROQ_MODEL,
        messages: [{ role: "user", content: prompt }],
        temperature: 0.3,
        max_tokens: 450,
      });

      const raw = (completion.choices[0]?.message?.content || "").trim();
      const parsed = extractJsonObject(raw);
      if (!parsed || !Array.isArray(parsed.subjects) || parsed.subjects.length === 0) {
        throw new Error("Invalid AI recommendation format");
      }

      const subjects = parsed.subjects
        .filter((s) => s && s.name)
        .slice(0, 6)
        .map((s, idx) => ({
          name: String(s.name).trim(),
          reason: String(s.reason || "").trim(),
          priority: s.priority === "Core" || idx < 3 ? "Core" : "Recommended",
        }));

      if (subjects.length === 0) {
        throw new Error("Empty AI recommendation list");
      }

      const payload = {
        jobRole: matchedPreset?.title || roleName,
        experienceLevel: levelName,
        domain: parsed.domain
          ? String(parsed.domain).trim()
          : matchedPreset?.domain || "General",
        subjects,
      };

      if (subjectCache.size >= SUBJECT_CACHE_MAX) {
        const oldestKey = subjectCache.keys().next().value;
        if (oldestKey) subjectCache.delete(oldestKey);
      }
      subjectCache.set(cacheKey, { payload, createdAt: Date.now() });

      return payload;
    };

    try {
      let pending = !forceRefresh ? subjectInFlight.get(cacheKey) : null;
      if (!pending) {
        pending = runRecommendation().finally(() => {
          subjectInFlight.delete(cacheKey);
        });
        subjectInFlight.set(cacheKey, pending);
      }
      const payload = await pending;
      return res.json({ ...payload, cached: false });
    } catch (aiErr) {
      console.warn("AI subject recommendation failed:", aiErr.message);
      if (matchedPreset) {
        return res.json({
          jobRole: matchedPreset.title,
          experienceLevel: levelName,
          domain: matchedPreset.domain,
          subjects: matchedPreset.subjects,
          fallback: true,
          warning: "AI recommendations could not be refreshed. Showing curated subjects.",
        });
      }
      return res.status(502).json({
        message: "Failed to generate AI subject recommendations. Please retry.",
        fallbackSubjects: buildFallbackSubjects(roleName),
        domain: "General",
      });
    }
  } catch (err) {
    console.error("recommendRoleSubjects error:", err);
    res.status(500).json({
      message: "Failed to recommend subjects",
      error: err.message,
    });
  }
};

function getStartOfWeek(date = new Date()) {
  const d = new Date(date);
  const day = d.getDay(); // 0 = Sun, 1 = Mon, ...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diffToMonday);
  d.setHours(0, 0, 0, 0);
  return d;
}

function dedupeStrings(items, limit) {
  const seen = new Set();
  const result = [];
  for (const item of items) {
    const cleaned = String(item || "").trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
    if (result.length >= limit) break;
  }
  return result;
}

// ── Performance Analytics (real DB data) ─────────────────
const getAnalytics = async (req, res) => {
  try {
    const [interviews, user] = await Promise.all([
      Interview.find({ userId: req.userId, isComplete: true })
        .select(
          "domain jobRole experienceLevel preferredTopics score duration feedback strengths weaknesses suggestions createdAt",
        )
        .sort({ createdAt: 1 }),
      User.findById(req.userId).select("weeklyGoal"),
    ]);

    const totalSessions = interviews.length;
    const totalMinutes = interviews.reduce(
      (sum, item) => sum + (item.duration || 0),
      0,
    );
    const averageScore = totalSessions
      ? Math.round(
          interviews.reduce((sum, item) => sum + (item.score || 0), 0) /
            totalSessions,
        )
      : null;
    const bestScore = totalSessions
      ? Math.max(...interviews.map((item) => item.score || 0))
      : null;
    const latestSession = totalSessions ? interviews[totalSessions - 1] : null;
    const prevSession = totalSessions >= 2 ? interviews[totalSessions - 2] : null;
    const latestScore = latestSession ? latestSession.score : null;
    const scoreDelta =
      latestSession && prevSession
        ? latestSession.score - prevSession.score
        : null;

    // Chronological score progression (up to last 12 sessions)
    const scoreProgression = interviews.slice(-12).map((item) => ({
      id: item._id,
      date: item.createdAt,
      domain: item.domain,
      jobRole: item.jobRole || "",
      score: item.score,
      duration: item.duration,
    }));

    // Subject-wise skill breakdown (uses preferredTopics when present, else domain)
    const subjectMap = new Map();
    const practicedDomains = new Set();

    for (const item of interviews) {
      practicedDomains.add(item.domain);
      const subjectsForSession =
        Array.isArray(item.preferredTopics) && item.preferredTopics.length > 0
          ? item.preferredTopics
          : [item.domain];

      for (const rawSubject of subjectsForSession) {
        const subject = String(rawSubject || "").trim();
        if (!subject) continue;
        const key = subject.toLowerCase();
        const existing = subjectMap.get(key) || {
          subject,
          domain: item.domain,
          totalScore: 0,
          bestScore: 0,
          latestScore: 0,
          sessionsCount: 0,
          totalMinutes: 0,
        };
        existing.totalScore += item.score || 0;
        existing.bestScore = Math.max(existing.bestScore, item.score || 0);
        existing.latestScore = item.score || 0;
        existing.sessionsCount += 1;
        existing.totalMinutes += item.duration || 0;
        existing.domain = item.domain;
        subjectMap.set(key, existing);
      }
    }

    const subjectBreakdown = Array.from(subjectMap.values())
      .map((entry) => ({
        subject: entry.subject,
        domain: entry.domain,
        averageScore: Math.round(entry.totalScore / entry.sessionsCount),
        bestScore: entry.bestScore,
        latestScore: entry.latestScore,
        sessionsCount: entry.sessionsCount,
        totalMinutes: entry.totalMinutes,
      }))
      .sort((a, b) => b.averageScore - a.averageScore);

    // Strengths, weaknesses, suggestions aggregated newest -> oldest
    const reversed = [...interviews].reverse();
    const allStrengths = [];
    const allWeaknesses = [];
    const allSuggestions = [];
    let analyzedSessionsCount = 0;

    for (const item of reversed) {
      const hasStructured =
        (Array.isArray(item.strengths) && item.strengths.length > 0) ||
        (Array.isArray(item.weaknesses) && item.weaknesses.length > 0);
      if (hasStructured) analyzedSessionsCount += 1;
      if (Array.isArray(item.strengths)) allStrengths.push(...item.strengths);
      if (Array.isArray(item.weaknesses)) allWeaknesses.push(...item.weaknesses);
      if (Array.isArray(item.suggestions))
        allSuggestions.push(...item.suggestions);
    }

    const feedbackInsights = {
      strengths: dedupeStrings(allStrengths, 5),
      weaknesses: dedupeStrings(allWeaknesses, 5),
      suggestions: dedupeStrings(allSuggestions, 4),
      latestFeedback: latestSession?.feedback || "",
      analyzedSessionsCount,
    };

    // Personalized practice recommendations from actual results
    const practiceRecommendations = [];
    const ascendingSubjects = [...subjectBreakdown].sort(
      (a, b) => a.averageScore - b.averageScore,
    );

    for (const item of ascendingSubjects.slice(0, 2)) {
      if (item.averageScore < 85) {
        practiceRecommendations.push({
          id: `improve-${item.subject}`,
          title: `Strengthen ${item.subject}`,
          reason: `Current average is ${item.averageScore}% across ${item.sessionsCount} session${item.sessionsCount !== 1 ? "s" : ""}. Retake to push above 85%.`,
          priority: item.averageScore < 65 ? "High" : "Medium",
          domain: item.domain,
          topics: item.subject !== item.domain ? [item.subject] : [],
          jobRole: latestSession?.jobRole || "",
        });
      }
    }

    if (feedbackInsights.weaknesses.length > 0 && latestSession) {
      practiceRecommendations.push({
        id: "ai-weakness-focus",
        title: `Focus on ${latestSession.domain} gaps`,
        reason: `Recent AI feedback highlighted: "${feedbackInsights.weaknesses[0]}"`,
        priority: "High",
        domain: latestSession.domain,
        topics: latestSession.preferredTopics || [],
        jobRole: latestSession.jobRole || "",
      });
    }

    const coreDomains = [
      "React",
      "JavaScript/Node.js",
      "Python",
      "System Design",
      "Database Design",
      "DevOps",
      "Data Science",
    ];
    const nextUntriedDomain = coreDomains.find((d) => !practicedDomains.has(d));
    if (nextUntriedDomain) {
      practiceRecommendations.push({
        id: `explore-${nextUntriedDomain}`,
        title: `Explore ${nextUntriedDomain}`,
        reason:
          totalSessions === 0
            ? `Start your first mock interview in ${nextUntriedDomain} to unlock tailored analytics.`
            : `Broaden your interview readiness by adding ${nextUntriedDomain} to your practice mix.`,
        priority: "Explore",
        domain: nextUntriedDomain,
        topics: [],
        jobRole: "",
      });
    }

    // Weekly practice goals (Mon-Sun current calendar week)
    const weekStart = getStartOfWeek(new Date());
    const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const dailyActivity = dayNames.map((day, idx) => {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + idx);
      const isoDate = d.toISOString().slice(0, 10);
      return { day, date: isoDate, count: 0, minutes: 0 };
    });

    let completedThisWeek = 0;
    let minutesThisWeek = 0;

    for (const item of interviews) {
      const created = new Date(item.createdAt);
      if (created >= weekStart) {
        const dayIdx = created.getDay() === 0 ? 6 : created.getDay() - 1;
        if (dailyActivity[dayIdx]) {
          dailyActivity[dayIdx].count += 1;
          dailyActivity[dayIdx].minutes += item.duration || 0;
        }
        completedThisWeek += 1;
        minutesThisWeek += item.duration || 0;
      }
    }

    const target = user?.weeklyGoal || 5;
    const progressPercent = Math.min(
      100,
      Math.round((completedThisWeek / target) * 100),
    );

    return res.json({
      summary: {
        totalSessions,
        averageScore,
        bestScore,
        latestScore,
        scoreDelta,
        totalMinutes,
      },
      scoreProgression,
      subjectBreakdown,
      feedbackInsights,
      practiceRecommendations: practiceRecommendations.slice(0, 4),
      weeklyGoal: {
        target,
        completedThisWeek,
        minutesThisWeek,
        remaining: Math.max(0, target - completedThisWeek),
        progressPercent,
        goalMet: completedThisWeek >= target,
        dailyActivity,
      },
    });
  } catch (err) {
    console.error("getAnalytics error:", err);
    res.status(500).json({
      message: "Failed to load performance analytics",
      error: err.message,
    });
  }
};

// ── Update Weekly Practice Goal ──────────────────────────
const updateWeeklyGoal = async (req, res) => {
  try {
    const parsed = parseInt(String(req.body?.weeklyGoal ?? ""), 10);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 30) {
      return res
        .status(400)
        .json({ message: "weeklyGoal must be an integer between 1 and 30" });
    }

    const updated = await User.findByIdAndUpdate(
      req.userId,
      { weeklyGoal: parsed },
      { new: true },
    ).select("weeklyGoal");

    if (!updated) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.json({ weeklyGoal: updated.weeklyGoal });
  } catch (err) {
    console.error("updateWeeklyGoal error:", err);
    res.status(500).json({
      message: "Failed to update weekly goal",
      error: err.message,
    });
  }
};

module.exports = {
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
};