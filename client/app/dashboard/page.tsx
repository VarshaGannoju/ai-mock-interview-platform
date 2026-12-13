"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  PerformanceAnalytics,
  type AnalyticsData,
} from "@/components/PerformanceAnalytics";
import { useAuth } from "@/hooks/useAuth";
import axiosInstance from "@/lib/axios";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

interface Interview {
  id: string;
  date: string;
  score: number;
  duration: number;
  topic: string;
}

interface ResumeAnalysis {
  summary: string;
  strengths: string[];
  areasToImprove?: string[];
  nextSteps?: string[];
  recommendedDomains: { label: string; reason: string; confidence: number }[];
  experienceLevel: "Junior" | "Mid" | "Senior";
  skillsDetected: string[];
}

const INTERVIEW_DOMAINS = [
  {
    label: "JavaScript/Node.js",
    icon: "🟨",
    desc: "ES6+, async, Node runtime",
  },
  { label: "React", icon: "⚛️", desc: "Hooks, state, lifecycle" },
  { label: "Python", icon: "🐍", desc: "OOP, data structures, stdlib" },
  { label: "Data Science", icon: "📊", desc: "ML, pandas, statistics" },
  { label: "DevOps", icon: "⚙️", desc: "CI/CD, Docker, Kubernetes" },
  { label: "System Design", icon: "🏗️", desc: "Scalability, architecture" },
  { label: "Database Design", icon: "🗄️", desc: "SQL, NoSQL, indexing" },
  { label: "General", icon: "🎯", desc: "Behavioural & fundamentals" },
];
function ResumePanel({
  onDomainSelect,
}: {
  onDomainSelect: (d: string, level?: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [analysis, setAnalysis] = useState<ResumeAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<"upload" | "analyzing" | "results">(
    "upload",
  );
  const [analyzingStep, setAnalyzingStep] = useState(0);

  const analyzingSteps = [
    "Reading your resume…",
    "Detecting skills & technologies…",
    "Mapping to interview domains…",
    "Generating recommendations…",
  ];
  const handleFile = (f: File) => {
    const allowed = [
      "application/pdf",
      "text/plain",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];
    if (!allowed.includes(f.type)) {
      setError("Please upload a PDF, DOC, DOCX, or TXT file.");
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      setError("File must be under 5MB.");
      return;
    }
    setFile(f);
    setError(null);
    setAnalysis(null);
    setStep("upload");
  };
  const handleAnalyze = async () => {
    if (!file) return;
    setStep("analyzing");
    setError(null);
    let idx = 0;
    const interval = setInterval(() => {
      idx = (idx + 1) % analyzingSteps.length;
      setAnalyzingStep(idx);
    }, 1100);
    try {
      const formData = new FormData();
      formData.append("resume", file);
      const { data } = await axiosInstance.post(
        "/api/resume/analyze",
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        },
      );
      setAnalysis(data.analysis);
      setStep("results");
    } catch (error: any) {
      setError(error?.response?.data?.message);
      setStep("upload");
    } finally {
      clearInterval(interval);
    }
  };
  const reset = () => {
    setFile(null);
    setAnalysis(null);
    setError(null);
    setStep("upload");
  };
  const levelColor = (l: string) =>
    l === "Senior"
      ? "text-purple-500"
      : l === "Mid"
        ? "text-blue-500"
        : "text-green-500";

  return (
    <Card className="border border-border/50 overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-border/40 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 border border-primary/20 flex items-center justify-center text-lg">
            📄
          </div>
          <div>
            <p className="text-sm font-bold text-foreground">
              AI Resume Analysis
            </p>
            <p className="text-xs text-muted-foreground">
              Upload your resume · Get domain recommendations
            </p>
          </div>
        </div>
        {step === "results" && (
          <button
            onClick={reset}
            className="text-xs text-muted-foreground hover:text-foreground border border-border/60 px-3 py-1 rounded-full transition-colors"
          >
            Upload new ↑
          </button>
        )}
      </div>

      <div className="p-5">
        {/* Upload */}
        {step === "upload" && (
          <div className="space-y-4">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const f = e.dataTransfer.files[0];
                if (f) handleFile(f);
              }}
              onClick={() => fileRef.current?.click()}
              className={`relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200 ${
                dragging
                  ? "border-primary bg-primary/5 scale-[1.01]"
                  : file
                    ? "border-primary/40 bg-primary/[0.03]"
                    : "border-border/50 hover:border-primary/40 hover:bg-muted/30"
              }`}
            >
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.doc,.docx,.txt"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFile(f);
                }}
              />

              {file ? (
                <div className="flex items-center justify-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-2xl">
                    📋
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-semibold text-foreground truncate max-w-[200px]">
                      {file.name}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {(file.size / 1024).toFixed(0)} KB ·{" "}
                      {file.type.includes("pdf") ? "PDF" : "Document"}
                    </p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      reset();
                    }}
                    className="ml-1 w-7 h-7 rounded-full bg-muted hover:bg-muted/60 flex items-center justify-center text-xs text-muted-foreground flex-shrink-0"
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="text-4xl mb-3">☁️</div>
                  <p className="text-sm font-semibold text-foreground">
                    Drop your resume here
                  </p>
                  <p className="text-xs text-muted-foreground">
                    or click to browse · PDF, DOC, DOCX, TXT · Max 5 MB
                  </p>
                </div>
              )}
            </div>

            {error && (
              <p className="text-xs text-destructive bg-destructive/10 border border-destructive/20 px-3 py-2.5 rounded-xl">
                ⚠️ {error}
              </p>
            )}

            {!file && (
              <div className="grid grid-cols-2 gap-2">
                {[
                  {
                    icon: "🔍",
                    label: "Skills Detection",
                    desc: "Frameworks, languages, tools",
                  },
                  {
                    icon: "📊",
                    label: "Experience Level",
                    desc: "Junior / Mid / Senior",
                  },
                  {
                    icon: "🎯",
                    label: "Domain Matching",
                    desc: "Best-fit interview areas",
                  },
                  {
                    icon: "💪",
                    label: "Strength Analysis",
                    desc: "Your competitive edge",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-start gap-2 p-3 rounded-xl bg-muted/30 border border-border/40"
                  >
                    <span className="text-base flex-shrink-0">{item.icon}</span>
                    <div>
                      <p className="text-xs font-semibold text-foreground">
                        {item.label}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <Button
              onClick={handleAnalyze}
              disabled={!file}
              className="w-full rounded-xl bg-gradient-to-r from-primary to-accent hover:opacity-90 text-white font-semibold py-5 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              🤖 Analyse Resume with AI
            </Button>
          </div>
        )}

        {/* Analyzing */}
        {step === "analyzing" && (
          <div className="py-10 flex flex-col items-center gap-6">
            <div className="relative w-16 h-16">
              <div className="absolute inset-0 rounded-full border-4 border-primary/20" />
              <div className="absolute inset-0 rounded-full border-4 border-primary border-t-transparent animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center text-2xl">
                🤖
              </div>
            </div>
            <div className="text-center space-y-1.5">
              <p className="text-sm font-bold text-foreground">
                Groq AI is reading your resume…
              </p>
              <p className="text-xs text-muted-foreground transition-all duration-300">
                {analyzingSteps[analyzingStep]}
              </p>
            </div>
            <div className="w-64 bg-border/50 rounded-full h-1.5 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-primary to-accent rounded-full animate-pulse"
                style={{ width: "70%" }}
              />
            </div>
            <p className="text-[11px] text-muted-foreground">
              This usually takes 5–10 seconds
            </p>
          </div>
        )}

        {/* Results */}
        {step === "results" && analysis && (
          <div className="space-y-5">
            {/* Summary */}
            <div className="p-4 bg-gradient-to-br from-primary/5 to-accent/5 border border-primary/20 rounded-xl">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-lg">🧠</span>
                <p className="text-xs font-bold text-foreground">AI Summary</p>
                <span
                  className={`ml-auto text-xs font-bold px-2 py-0.5 rounded-full border ${
                    analysis.experienceLevel === "Senior"
                      ? "bg-purple-500/10 text-purple-500 border-purple-500/20"
                      : analysis.experienceLevel === "Mid"
                        ? "bg-blue-500/10 text-blue-500 border-blue-500/20"
                        : "bg-green-500/10 text-green-600 border-green-500/20"
                  }`}
                >
                  {analysis.experienceLevel} Level
                </span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {analysis.summary}
              </p>
            </div>

            {/* Skills */}
            {analysis.skillsDetected.length > 0 && (
              <div>
                <p className="text-xs font-bold text-foreground mb-2">
                  🛠 Skills Detected
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.skillsDetected.map((skill) => (
                    <span
                      key={skill}
                      className="text-xs bg-primary/10 text-primary border border-primary/20 px-2.5 py-0.5 rounded-full font-medium"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Recommended domains */}
            <div>
              <div className="mb-2.5">
                <p className="text-xs font-bold text-foreground">
                  🎯 Recommended Interview Domains
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                  AI-estimated relevance based on the skills, projects, and
                  experience identified in your resume. This does not represent
                  guaranteed proficiency.
                </p>
              </div>
              <div className="space-y-2.5">
                {analysis.recommendedDomains.map((rec, i) => {
                  const meta = INTERVIEW_DOMAINS.find(
                    (d) => d.label === rec.label,
                  );
                  return (
                    <button
                      key={rec.label}
                      type="button"
                      onClick={() =>
                        onDomainSelect(rec.label, analysis.experienceLevel)
                      }
                      className="w-full flex items-start sm:items-center gap-3 p-3.5 rounded-xl border border-border/60 hover:border-primary hover:bg-primary/5 transition-all group text-left"
                    >
                      <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-muted/50 border border-border/40 flex items-center justify-center text-xl group-hover:border-primary/30 transition-colors">
                        {meta?.icon || "🎯"}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center flex-wrap gap-2 mb-0.5">
                          {i === 0 && (
                            <span className="text-[10px] bg-gradient-to-r from-primary to-accent text-white font-bold px-2 py-0.5 rounded-full">
                              TOP PICK
                            </span>
                          )}
                          <p className="text-sm font-semibold text-foreground break-words">
                            {rec.label}
                          </p>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed break-words">
                          {rec.reason}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0 pt-0.5 sm:pt-0">
                        <div className="flex flex-col items-end gap-1">
                          <p className="text-xs font-bold text-primary">
                            {rec.confidence}%
                          </p>
                          <div className="w-14 h-1.5 bg-border rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-primary to-accent rounded-full"
                              style={{ width: `${rec.confidence}%` }}
                            />
                          </div>
                        </div>
                        <span className="text-primary opacity-0 group-hover:opacity-100 transition-opacity text-sm">
                          →
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Strengths */}
            {analysis.strengths.length > 0 && (
              <div className="p-4 bg-green-500/5 border border-green-500/20 rounded-xl">
                <p className="text-xs font-bold text-green-600 dark:text-green-400 mb-2.5">
                  ✅ Your Strengths
                </p>
                <ul className="space-y-1.5">
                  {analysis.strengths.map((s) => (
                    <li
                      key={s}
                      className="text-xs text-muted-foreground flex items-start gap-2 leading-relaxed"
                    >
                      <span className="text-green-500 mt-0.5 flex-shrink-0">
                        •
                      </span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Areas to Improve */}
            {analysis.areasToImprove && analysis.areasToImprove.length > 0 && (
              <div className="p-4 bg-amber-500/5 border border-amber-500/20 rounded-xl">
                <p className="text-xs font-bold text-amber-600 dark:text-amber-400 mb-2.5">
                  📈 Areas to Improve
                </p>
                <ul className="space-y-1.5">
                  {analysis.areasToImprove.map((area) => (
                    <li
                      key={area}
                      className="text-xs text-muted-foreground flex items-start gap-2 leading-relaxed"
                    >
                      <span className="text-amber-500 mt-0.5 flex-shrink-0">
                        •
                      </span>
                      <span>{area}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Recommended Next Steps */}
            {(() => {
              const topDomain =
                analysis.recommendedDomains[0]?.label || "General";
              const steps =
                analysis.nextSteps && analysis.nextSteps.length > 0
                  ? analysis.nextSteps
                  : analysis.recommendedDomains.map(
                      (d) => `Practice ${d.label} interview questions`,
                    );
              return (
                <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl space-y-3">
                  <p className="text-xs font-bold text-primary">
                    🎯 Recommended Next Steps
                  </p>
                  {steps.length > 0 && (
                    <ul className="space-y-1.5">
                      {steps.map((stepItem) => (
                        <li
                          key={stepItem}
                          className="text-xs text-muted-foreground flex items-start gap-2 leading-relaxed"
                        >
                          <span className="text-primary mt-0.5 flex-shrink-0">
                            •
                          </span>
                          <span>{stepItem}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <Button
                    type="button"
                    onClick={() =>
                      onDomainSelect(topDomain, analysis.experienceLevel)
                    }
                    className="w-full sm:w-auto rounded-full bg-gradient-to-r from-primary to-accent hover:opacity-90 text-white font-semibold px-5 text-xs"
                  >
                    Start {topDomain} Interview →
                  </Button>
                </div>
              );
            })()}

            <p className="text-[11px] text-muted-foreground text-center">
              Click any domain above to open Practice with that domain selected
            </p>
          </div>
        )}
      </div>
    </Card>
  );
}
const page = () => {
  const router = useRouter();
  const { isLoggedIn, isLoading: authLoading, user } = useAuth();
  const [interviews, setIntervies] = useState<Interview[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);
  const [ShowDomainSelector, setShowDomainSelector] = useState(false);
  const [hoveredDomain, setHoveredDomain] = useState<string | null>(null);
  const [filterDomain, setFilterDomain] = useState<String>("All");
  const [activeTab, setActiveTab] = useState<"history" | "resume">("history");

  useEffect(() => {
    if (!authLoading && !isLoggedIn) {
      router.push("/login");
    }
  }, [isLoggedIn, authLoading, router]);

  const fetchDashboardData = useCallback(async () => {
    try {
      setDataLoading(true);
      setAnalyticsLoading(true);
      setAnalyticsError(null);

      const [interviewsRes, analyticsRes] = await Promise.allSettled([
        axiosInstance.get("/api/interviews"),
        axiosInstance.get("/api/interviews/analytics"),
      ]);

      if (interviewsRes.status === "fulfilled") {
        setIntervies(interviewsRes.value.data.interviews || []);
      }

      if (analyticsRes.status === "fulfilled") {
        setAnalytics(analyticsRes.value.data);
      } else {
        setAnalyticsError("Failed to load performance analytics.");
      }
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
    } finally {
      setDataLoading(false);
      setAnalyticsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isLoggedIn) return;
    fetchDashboardData();

    const onFocus = () => {
      fetchDashboardData();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [isLoggedIn, fetchDashboardData]);

  const handleSelectDomain = (domain: string) => {
    router.push(`/interview?domain=${encodeURIComponent(domain)}`);
  };

  const handleStartRecommendedPractice = (rec: {
    domain: string;
    topics?: string[];
    jobRole?: string;
  }) => {
    const params = new URLSearchParams({ domain: rec.domain || "General" });
    if (rec.jobRole) params.set("role", rec.jobRole);
    if (rec.topics && rec.topics.length > 0) {
      params.set("topics", rec.topics.join(","));
    }
    router.push(`/interview?${params.toString()}`);
  };

  const handleGoalUpdated = (newGoal: number) => {
    setAnalytics((prev) => {
      if (!prev) return prev;
      const completed = prev.weeklyGoal.completedThisWeek;
      return {
        ...prev,
        weeklyGoal: {
          ...prev.weeklyGoal,
          target: newGoal,
          remaining: Math.max(0, newGoal - completed),
          progressPercent: Math.min(100, Math.round((completed / newGoal) * 100)),
          goalMet: completed >= newGoal,
        },
      };
    });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          <p className="text-sm text-muted-foreground">Loading…</p>
        </div>
      </div>
    );
  }
  if (!isLoggedIn) return null;

  const avgScore =
    analytics?.summary.averageScore ??
    (interviews.length
      ? Math.round(
          interviews.reduce((s, i) => s + i.score, 0) / interviews.length,
        )
      : null);
  const totalMinutes =
    analytics?.summary.totalMinutes ??
    interviews.reduce((s, i) => s + i.duration, 0);
  const bestScore =
    analytics?.summary.bestScore ??
    (interviews.length ? Math.max(...interviews.map((i) => i.score)) : null);
  const uniqueDomains = [
    "All",
    ...Array.from(new Set(interviews.map((i) => i.topic))),
  ];
  const filtered =
    filterDomain === "All"
      ? interviews
      : interviews.filter((i) => i.topic === filterDomain);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 space-y-8">
        {/* ── Header ── */}
        <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground font-medium mb-1">
              👋 Welcome back{user?.name ? `, ${user.name.split(" ")[0]}` : ""}
            </p>
            <h1 className="text-3xl md:text-4xl font-black text-foreground">
              Your Dashboard
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <Button
              size="lg"
              variant="outline"
              onClick={() => router.push("/practice")}
              className="rounded-full px-5 font-semibold"
            >
              🎯 Role-Based Prep
            </Button>
            <Button
              size="lg"
              onClick={() => setShowDomainSelector(true)}
              className="bg-gradient-to-r from-primary to-accent hover:opacity-90 text-white rounded-full px-6 font-semibold shadow-md hover:shadow-lg transition-all"
            >
              ⚡ New Interview
            </Button>
          </div>
        </section>
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: "Total Sessions",
              value: interviews.length.toString(),
              sub: `${interviews.length} session${interviews.length !== 1 ? "s" : ""}`,
              icon: "📋",
            },
            {
              label: "Average Score",
              value: avgScore !== null ? `${avgScore}%` : "—",
              sub:
                avgScore !== null
                  ? avgScore >= 80
                    ? "Excellent 🔥"
                    : avgScore >= 60
                      ? "Good 👍"
                      : "Keep going 💪"
                  : "No data yet",
              icon: "📊",
              accent: true,
            },
            {
              label: "Best Score",
              value: bestScore !== null ? `${bestScore}%` : "—",
              sub: bestScore !== null ? "Personal best" : "No data yet",
              icon: "🏆",
            },
            {
              label: "Practice Time",
              value:
                totalMinutes >= 60
                  ? `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m`
                  : `${totalMinutes}m`,
              sub: "Total invested",
              icon: "⏱",
            },
          ].map((stat, i) => (
            <Card
              key={i}
              className={`p-5 border ${
                (stat as any).accent
                  ? "border-primary/30 bg-primary/[0.03]"
                  : "border-border/50"
              } hover:border-primary/40 transition-colors`}
            >
              <div className="flex items-start justify-between mb-3">
                <p className="text-xs text-muted-foreground font-medium">
                  {stat.label}
                </p>
                <span className="text-lg">{stat.icon}</span>
              </div>
              <p
                className={`text-2xl font-black mb-0.5 ${
                  (stat as any).accent
                    ? "bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent"
                    : "text-foreground"
                }`}
              >
                {stat.value}
              </p>
              <p className="text-xs text-muted-foreground">{stat.sub}</p>
            </Card>
          ))}
        </section>
        <PerformanceAnalytics
          analytics={analytics}
          loading={analyticsLoading}
          error={analyticsError}
          onRetry={fetchDashboardData}
          onGoalUpdated={handleGoalUpdated}
          onStartPractice={handleStartRecommendedPractice}
        />
        <section>
          <div className="flex items-center gap-1 mb-6 border-b border-border/50">
            {(["history", "resume"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition-all ${
                  activeTab === tab
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab === "history"
                  ? "📋 Interview History"
                  : "📄 Resume Analysis"}
              </button>
            ))}
          </div>
          {activeTab === "history" && (
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                <p className="text-sm text-muted-foreground">
                  Your recent practice sessions
                </p>
                {uniqueDomains.length > 1 && (
                  <div className="flex flex-wrap gap-2">
                    {uniqueDomains.map((d) => (
                      <button
                        key={d}
                        onClick={() => setFilterDomain(d)}
                        className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-all ${
                          filterDomain === d
                            ? "bg-primary text-primary-foreground border-primary"
                            : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground"
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {dataLoading ? (
                <div>
                  {[1, 2, 3].map((i) => (
                    <Card key={i} className="p-5 border border-border/50">
                      <div className="animate-pulse flex gap-4">
                        <div className="w-10 h-10 rounded-xl bg-muted flex-shrink-0" />
                        <div className="flex-1 space-y-2">
                          <div className="h-4 bg-muted rounded w-1/3" />
                          <div className="h-3 bg-muted rounded w-1/2" />
                        </div>
                        <div className="w-16 h-8 bg-muted rounded-full" />
                      </div>
                    </Card>
                  ))}
                </div>
              ) : filtered.length === 0 && interviews.length === 0 ? (
                <Card className="p-12 text-center border-2 border-dashed border-border">
                  <div className="text-5xl mb-4">📝</div>
                  <h3 className="text-lg font-bold text-foreground mb-2">
                    No sessions yet
                  </h3>
                  <p className="text-sm text-muted-foreground mb-5 max-w-xs mx-auto">
                    Start a practice interview or upload your resume for
                    personalised domain suggestions.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2 justify-center">
                    <Button
                      onClick={() => setShowDomainSelector(true)}
                      className="bg-gradient-to-r from-primary to-accent hover:opacity-90 text-white rounded-full px-5 text-sm"
                    >
                      ⚡ Start Interview
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setActiveTab("resume")}
                      className="rounded-full px-5 text-sm"
                    >
                      📄 Analyse Resume
                    </Button>
                  </div>
                </Card>
              ) : filtered.length === 0 ? (
                <Card className="p-8 text-center border border-border/50">
                  <p className="text-muted-foreground text-sm">
                    No sessions for "{filterDomain}"
                  </p>
                </Card>
              ) : (
                <div>
                  {[...filtered].reverse().map((interview) => {
                    const meta = INTERVIEW_DOMAINS.find(
                      (d) => d.label === interview.topic,
                    );
                    return (
                      <Card
                        key={interview.id}
                        className="p-5 border border-border/50 hover:border-primary/40 hover:shadow-sm transition-all group"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-11 h-11 rounded-xl bg-muted/50 border border-border/60 flex items-center justify-center text-xl flex-shrink-0 group-hover:border-primary/30 transition-colors">
                            {meta?.icon || "🎯"}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <p className="font-semibold text-foreground text-sm truncate">
                                {interview.topic}
                              </p>
                              <ScoreBadge score={interview.score} />
                            </div>
                            <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-muted-foreground">
                              <span>
                                📅{" "}
                                {new Date(interview.date).toLocaleDateString(
                                  "en-IN",
                                  {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                  },
                                )}
                              </span>
                              <span>⏱ {interview.duration} min</span>
                            </div>
                          </div>
                          <div className="hidden md:flex flex-col items-end gap-1 w-28">
                            <p className="text-xs text-muted-foreground">
                              Score
                            </p>
                            <div className="w-full h-1.5 bg-border rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-primary to-accent rounded-full"
                                style={{ width: `${interview.score}%` }}
                              />
                            </div>
                            <p className="text-xs font-semibold text-foreground">
                              {interview.score}%
                            </p>
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => router.push("/history")}
                              className="rounded-full text-xs border-border/60 hidden sm:flex"
                            >
                              Details
                            </Button>
                            <Button
                              size="sm"
                              className="rounded-full text-xs bg-gradient-to-r from-primary to-accent hover:opacity-90 text-white"
                              onClick={() =>
                                handleSelectDomain(interview.topic)
                              }
                            >
                              Retake
                            </Button>
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          )}
          {activeTab === "resume" && (
            <ResumePanel
              onDomainSelect={(domain, level) => {
                const params = new URLSearchParams({ domain });
                if (level) params.set("level", level);
                router.push(`/practice?${params.toString()}`);
              }}
            />
          )}
        </section>
      </div>
      {ShowDomainSelector && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowDomainSelector(false);
          }}
        >
          <Card className="w-full max-w-xl p-6 border border-border shadow-2xl">
            <div className="flex items-start justify-between mb-6">
              <div>
                <h2 className="text-xl font-black text-foreground mb-1">
                  Pick a Domain
                </h2>
                <p className="text-sm text-muted-foreground">
                  Choose what you want to practice today
                </p>
              </div>
              <button
                onClick={() => setShowDomainSelector(false)}
                className="w-8 h-8 rounded-full bg-muted hover:bg-muted/80 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors text-sm"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-5">
              {INTERVIEW_DOMAINS.map((domain) => (
                <button
                  key={domain.label}
                  onMouseEnter={() => setHoveredDomain(domain.label)}
                  onMouseLeave={() => setHoveredDomain(null)}
                  onClick={() => {
                    setShowDomainSelector(false);
                    handleSelectDomain(domain.label);
                  }}
                  className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-all duration-150 ${
                    hoveredDomain === domain.label
                      ? "border-primary bg-primary/5 shadow-sm"
                      : "border-border/60 hover:border-primary/40"
                  }`}
                >
                  <span className="text-2xl flex-shrink-0">{domain.icon}</span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {domain.label}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {domain.desc}
                    </p>
                  </div>
                  <span
                    className={`ml-auto text-primary transition-opacity text-xs ${hoveredDomain === domain.label ? "opacity-100" : "opacity-0"}`}
                  >
                    →
                  </span>
                </button>
              ))}
            </div>

            <Button
              variant="ghost"
              className="w-full rounded-xl text-muted-foreground hover:text-foreground text-sm"
              onClick={() => setShowDomainSelector(false)}
            >
              Cancel
            </Button>
          </Card>
        </div>
      )}
    </div>
  );
};

function ScoreBadge({ score }: { score: number }) {
  const color =
    score >= 80
      ? "bg-green-500/10 text-green-600 border-green-500/20 dark:text-green-400"
      : score >= 60
        ? "bg-blue-500/10 text-blue-600 border-blue-500/20 dark:text-blue-400"
        : "bg-orange-500/10 text-orange-600 border-orange-500/20 dark:text-orange-400";
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-xs font-bold ${color}`}
    >
      {score >= 80 ? "🟢" : score >= 60 ? "🔵" : "🟠"} {score}%
    </span>
  );
}
export default page;