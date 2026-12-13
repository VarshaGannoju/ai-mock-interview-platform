const Groq = require("groq-sdk");
const pdfjslib = require("pdfjs-dist/legacy/build/pdf.js");

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const DOMAINS = [
  "JavaScript/Node.js",
  "React",
  "Python",
  "Data Science",
  "DevOps",
  "System Design",
  "Database Design",
  "General",
];

async function extractTextFromPDF(buffer) {
  const uint8Array = new Uint8Array(buffer);
  const loadingTask = pdfjslib.getDocument({ data: uint8Array });
  const pdf = await loadingTask.promise;
  let textContent = "";
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const strings = content.items.map((item) => item.str);
    textContent += strings.join(" ") + "\n";
  }
  return textContent;
}

const analyzeResume = async (req, res) => {
  try {
    if (!req.file) {
      return res
        .status(400)
        .json({ message: "No file uploaded", error: "No file uploaded" });
    }

    let resumeText;
    if (req.file.mimetype === "application/pdf") {
      const parsed = await extractTextFromPDF(req.file.buffer);
      resumeText = parsed || "No text extracted from PDF.";
    } else {
      resumeText = req.file.buffer.toString("utf-8");
    }

    if (!resumeText || resumeText.trim().length < 50) {
      return res.status(400).json({
        message: "Failed to extract enough text from resume",
        error: "Failed to extract text from resume",
      });
    }

    const truncated = resumeText.slice(0, 6000);
    const prompt = `
You are an expert technical recruiter and career coach.
Analyze ONLY the following resume text and respond ONLY with a valid JSON object. No text outside JSON.

Available interview domains: ${DOMAINS.join(", ")}

Resume text:
"""
${truncated}
"""

Respond with this exact JSON structure:
{
  "summary": "2-3 sentence professional summary strictly grounded in the uploaded resume",
  "experienceLevel": "Junior" | "Mid" | "Senior",
  "skillsDetected": ["skill1", "skill2", "skill3"],
  "strengths": ["strength1", "strength2", "strength3"],
  "areasToImprove": ["improvement1", "improvement2", "improvement3"],
  "nextSteps": ["nextStep1", "nextStep2", "nextStep3"],
  "recommendedDomains": [
    {
      "label": "exact domain name from the available list",
      "reason": "one concise sentence grounded in the candidate's actual projects/skills",
      "confidence": 85
    }
  ]
}

Rules:
- experienceLevel must be exactly "Junior", "Mid", or "Senior".
- skillsDetected: list up to 12 actual skills explicitly found in the resume.
- strengths: list 3 specific strengths directly supported by the resume.
- areasToImprove: list 3 specific, constructive improvement areas grounded in the resume's actual projects, depth, or focus areas. Do NOT invent or claim the candidate lacks an unrelated skill unless the resume provides clear evidence; avoid generic filler.
- nextSteps: list 3 actionable interview preparation steps tied directly to the candidate's actual resume and recommended domains.
- recommendedDomains: recommend 3 domains from the available list ordered descending by relevance (confidence 0-100). Confidence scores must be realistic and distinct.
- domain label must exactly match one from: ${DOMAINS.join(", ")}.
`.trim();

    const response = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || "qwen/qwen3.8-27b",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.4,
      max_tokens: 900,
    });

    const raw = response.choices[0]?.message?.content || "{}";
    let analysis;
    try {
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      analysis = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
    } catch {
      return res.status(500).json({
        message: "Failed to parse analysis result",
        error: "Failed to parse analysis result",
      });
    }

    if (!analysis || typeof analysis !== "object") {
      return res.status(500).json({
        message: "Invalid analysis format",
        error: "Invalid analysis format",
      });
    }

    const validDomains = DOMAINS;
    const normalizedDomains = Array.isArray(analysis.recommendedDomains)
      ? analysis.recommendedDomains
          .filter((d) => d && validDomains.includes(d.label))
          .map((d) => ({
            label: d.label,
            reason: String(d.reason || "").trim(),
            confidence: Math.max(
              0,
              Math.min(100, Math.round(Number(d.confidence) || 0)),
            ),
          }))
          .sort((a, b) => b.confidence - a.confidence)
      : [];

    const normalizedAnalysis = {
      summary: String(analysis.summary || "").trim(),
      experienceLevel: ["Junior", "Mid", "Senior"].includes(
        analysis.experienceLevel,
      )
        ? analysis.experienceLevel
        : "Junior",
      skillsDetected: Array.isArray(analysis.skillsDetected)
        ? analysis.skillsDetected.map(String).filter(Boolean).slice(0, 12)
        : [],
      strengths: Array.isArray(analysis.strengths)
        ? analysis.strengths.map(String).filter(Boolean).slice(0, 4)
        : [],
      areasToImprove: Array.isArray(analysis.areasToImprove)
        ? analysis.areasToImprove.map(String).filter(Boolean).slice(0, 4)
        : [],
      nextSteps: Array.isArray(analysis.nextSteps)
        ? analysis.nextSteps.map(String).filter(Boolean).slice(0, 4)
        : [],
      recommendedDomains: normalizedDomains,
    };

    res.json({ analysis: normalizedAnalysis });
  } catch (error) {
    console.error("Error analyzing resume:", error);
    res.status(500).json({
      message: "Internal server error while analyzing resume",
      error: "Internal server error",
    });
  }
};

module.exports = {
  analyzeResume,
};