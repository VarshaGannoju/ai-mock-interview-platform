"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import axiosInstance from "@/lib/axios";

interface InterviewSummary {
  id: string;
  topic: string;
  score: number;
  duration: number;
  date: string;
}

interface InterviewMessage {
  _id?: string;
  role: "ai" | "user";
  content: string;
  timestamp: string;
}

interface InterviewDetail {
  _id: string;
  domain: string;
  jobRole?: string;
  experienceLevel?: string;
  preferredTopics?: string[];
  score: number;
  duration: number;
  questionsAnswered: number;
  feedback: string;
  strengths?: string[];
  weaknesses?: string[];
  suggestions?: string[];
  messages: InterviewMessage[];
  createdAt: string;
}

const DOMAIN_ICONS: Record<string, string> = {
  "JavaScript/Node.js": "🟨",
  React: "⚛️",
  Python: "🐍",
  "Data Science": "📊",
  DevOps: "⚙️",
  "System Design": "🏗️",
  "Database Design": "🗄️",
  General: "🎯",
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

export default function HistoryPage() {
  const router = useRouter();
  const { isLoggedIn, isLoading: authLoading } = useAuth();

  const [interviews, setInterviews] = useState<InterviewSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterDomain, setFilterDomain] = useState("All");

  const [selectedSession, setSelectedSession] = useState<InterviewDetail | null>(
    null,
  );
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    if (!authLoading && !isLoggedIn) {
      router.push("/login");
    }
  }, [authLoading, isLoggedIn, router]);

  useEffect(() => {
    if (!isLoggedIn) return;

    const fetchSessions = async () => {
      try {
        setLoading(true);
        setError(null);
        const { data } = await axiosInstance.get("/api/interviews");
        setInterviews(data.interviews || []);
      } catch (err: unknown) {
        const message =
          (err as { response?: { data?: { message?: string } } })?.response
            ?.data?.message || "Failed to load your interview sessions.";
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    fetchSessions();
  }, [isLoggedIn]);

  const handleViewDetails = async (id: string) => {
    try {
      setDetailLoading(true);
      const { data } = await axiosInstance.get(`/api/interviews/${id}`);
      setSelectedSession(data.interview);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Failed to load session details.";
      setError(message);
    } finally {
      setDetailLoading(false);
    }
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
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-foreground">My Sessions</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Review your completed mock interviews, scores, and transcripts
            </p>
          </div>
          <Button
            onClick={() => router.push("/dashboard")}
            className="bg-gradient-to-r from-primary to-accent hover:opacity-90 text-white rounded-full px-5 font-semibold self-start sm:self-auto"
          >
            ⚡ New Interview
          </Button>
        </div>

        {uniqueDomains.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {uniqueDomains.map((domain) => (
              <button
                key={domain}
                onClick={() => setFilterDomain(domain)}
                className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-all ${
                  filterDomain === domain
                    ? "bg-primary text-primary-foreground border-primary"
                    : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground"
                }`}
              >
                {domain}
              </button>
            ))}
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <Card key={n} className="p-5 border border-border/50">
                <div className="animate-pulse flex gap-4 items-center">
                  <div className="w-11 h-11 rounded-xl bg-muted flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-muted rounded w-1/3" />
                    <div className="h-3 bg-muted rounded w-1/2" />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <Card className="p-12 text-center border-2 border-dashed border-border">
            <div className="text-5xl mb-4">📊</div>
            <h2 className="text-lg font-bold text-foreground mb-2">
              {interviews.length === 0
                ? "No completed sessions yet"
                : `No sessions for "${filterDomain}"`}
            </h2>
            <p className="text-sm text-muted-foreground mb-5 max-w-sm mx-auto">
              Complete a mock interview to see your score, AI feedback, and
              conversation history here.
            </p>
            <Button
              onClick={() => router.push("/dashboard")}
              className="bg-gradient-to-r from-primary to-accent hover:opacity-90 text-white rounded-full px-5 text-sm"
            >
              Go to Dashboard
            </Button>
          </Card>
        ) : (
          <div className="space-y-3">
            {filtered.map((interview) => (
              <Card
                key={interview.id}
                className="p-5 border border-border/50 hover:border-primary/40 transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-muted/50 border border-border/60 flex items-center justify-center text-xl flex-shrink-0">
                      {DOMAIN_ICONS[interview.topic] || "🎯"}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <p className="font-semibold text-foreground text-sm truncate">
                          {interview.topic}
                        </p>
                        <ScoreBadge score={interview.score} />
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-muted-foreground">
                        <span>
                          📅{" "}
                          {new Date(interview.date).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                        <span>⏱ {interview.duration} min</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={detailLoading}
                      onClick={() => handleViewDetails(interview.id)}
                      className="rounded-full text-xs"
                    >
                      Details
                    </Button>
                    <Button
                      size="sm"
                      onClick={() =>
                        router.push(
                          `/interview?domain=${encodeURIComponent(interview.topic)}`,
                        )
                      }
                      className="rounded-full text-xs bg-gradient-to-r from-primary to-accent hover:opacity-90 text-white"
                    >
                      Retake
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {selectedSession && (
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedSession(null);
            }}
          >
            <Card className="w-full max-w-2xl max-h-[85vh] flex flex-col border border-border shadow-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-border/60 flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-black text-foreground">
                      {selectedSession.domain}
                    </h2>
                    <ScoreBadge score={selectedSession.score} />
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {selectedSession.jobRole
                      ? `${selectedSession.jobRole}${selectedSession.experienceLevel ? ` (${selectedSession.experienceLevel})` : ""} · `
                      : ""}
                    {new Date(selectedSession.createdAt).toLocaleString("en-IN")}{" "}
                    · {selectedSession.duration} min
                  </p>
                </div>
                <button
                  onClick={() => setSelectedSession(null)}
                  className="w-8 h-8 rounded-full bg-muted hover:bg-muted/80 flex items-center justify-center text-muted-foreground hover:text-foreground text-sm"
                >
                  ✕
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-4">
                {selectedSession.feedback && (
                  <div className="p-4 rounded-xl bg-primary/5 border border-primary/20">
                    <p className="text-xs font-bold text-primary mb-1">
                      Final Feedback
                    </p>
                    <p className="text-sm text-foreground">
                      {selectedSession.feedback}
                    </p>
                  </div>
                )}

                {((selectedSession.strengths &&
                  selectedSession.strengths.length > 0) ||
                  (selectedSession.weaknesses &&
                    selectedSession.weaknesses.length > 0) ||
                  (selectedSession.suggestions &&
                    selectedSession.suggestions.length > 0)) && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {selectedSession.strengths &&
                      selectedSession.strengths.length > 0 && (
                        <div className="p-3 rounded-xl bg-green-500/5 border border-green-500/20">
                          <p className="text-xs font-bold text-green-700 dark:text-green-400 mb-1.5">
                            ✅ Strengths
                          </p>
                          <ul className="space-y-1 text-xs text-foreground">
                            {selectedSession.strengths.map((s, i) => (
                              <li key={i}>• {s}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    {selectedSession.weaknesses &&
                      selectedSession.weaknesses.length > 0 && (
                        <div className="p-3 rounded-xl bg-orange-500/5 border border-orange-500/20">
                          <p className="text-xs font-bold text-orange-700 dark:text-orange-400 mb-1.5">
                            ⚠️ Weaknesses
                          </p>
                          <ul className="space-y-1 text-xs text-foreground">
                            {selectedSession.weaknesses.map((w, i) => (
                              <li key={i}>• {w}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    {selectedSession.suggestions &&
                      selectedSession.suggestions.length > 0 && (
                        <div className="p-3 rounded-xl bg-blue-500/5 border border-blue-500/20">
                          <p className="text-xs font-bold text-blue-700 dark:text-blue-400 mb-1.5">
                            💡 Suggestions
                          </p>
                          <ul className="space-y-1 text-xs text-foreground">
                            {selectedSession.suggestions.map((sg, i) => (
                              <li key={i}>• {sg}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                  </div>
                )}

                <div className="space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Transcript
                  </p>
                  {selectedSession.messages.map((msg, idx) => (
                    <div
                      key={msg._id || idx}
                      className={`p-3 rounded-xl text-sm ${
                        msg.role === "user"
                          ? "bg-primary/10 border border-primary/20 ml-6"
                          : "bg-muted/50 border border-border/50 mr-6"
                      }`}
                    >
                      <p className="text-[11px] font-semibold text-muted-foreground mb-1">
                        {msg.role === "user" ? "You" : "AI Interviewer"}
                      </p>
                      <p className="text-foreground whitespace-pre-wrap">
                        {msg.content}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
