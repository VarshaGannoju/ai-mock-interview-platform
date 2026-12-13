"use client";

import { useState } from "react";
import {
  TrendingUp,
  Target,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  RefreshCw,
  ArrowRight,
  Pencil,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import axiosInstance from "@/lib/axios";

export interface ScorePoint {
  id: string;
  date: string;
  domain: string;
  jobRole: string;
  score: number;
  duration: number;
}

export interface SubjectSkill {
  subject: string;
  domain: string;
  averageScore: number;
  bestScore: number;
  latestScore: number;
  sessionsCount: number;
  totalMinutes: number;
}

export interface FeedbackInsights {
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
  latestFeedback: string;
  analyzedSessionsCount: number;
}

export interface PracticeRecommendation {
  id: string;
  title: string;
  reason: string;
  priority: "High" | "Medium" | "Explore" | string;
  domain: string;
  topics: string[];
  jobRole: string;
}

export interface DailyActivity {
  day: string;
  date: string;
  count: number;
  minutes: number;
}

export interface WeeklyGoalData {
  target: number;
  completedThisWeek: number;
  minutesThisWeek: number;
  remaining: number;
  progressPercent: number;
  goalMet: boolean;
  dailyActivity: DailyActivity[];
}

export interface AnalyticsData {
  summary: {
    totalSessions: number;
    averageScore: number | null;
    bestScore: number | null;
    latestScore: number | null;
    scoreDelta: number | null;
    totalMinutes: number;
  };
  scoreProgression: ScorePoint[];
  subjectBreakdown: SubjectSkill[];
  feedbackInsights: FeedbackInsights;
  practiceRecommendations: PracticeRecommendation[];
  weeklyGoal: WeeklyGoalData;
}

interface PerformanceAnalyticsProps {
  analytics: AnalyticsData | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onGoalUpdated: (newGoal: number) => void;
  onStartPractice: (rec: {
    domain: string;
    topics?: string[];
    jobRole?: string;
  }) => void;
}

function ScoreProgressionChart({
  points,
  averageScore,
}: {
  points: ScorePoint[];
  averageScore: number | null;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (points.length === 0) {
    return (
      <div className="h-52 flex flex-col items-center justify-center text-center border border-dashed border-border rounded-xl p-6">
        <p className="text-sm font-semibold text-foreground">
          No score progression data yet
        </p>
        <p className="text-xs text-muted-foreground mt-1 max-w-xs">
          Complete your first interview session to track your score progression
          over time.
        </p>
      </div>
    );
  }

  const width = 620;
  const height = 210;
  const padLeft = 36;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const coords = points.map((pt, idx) => {
    const x =
      points.length === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (points.length - 1)) * plotW;
    const clamped = Math.max(0, Math.min(100, pt.score));
    const y = padTop + plotH - (clamped / 100) * plotH;
    return { x, y, pt };
  });

  const linePoints = coords.map((c) => `${c.x},${c.y}`).join(" ");
  const areaPoints =
    coords.length >= 2
      ? `${coords[0].x},${padTop + plotH} ${linePoints} ${coords[coords.length - 1].x},${padTop + plotH}`
      : "";

  const avgY =
    averageScore !== null
      ? padTop + plotH - (Math.max(0, Math.min(100, averageScore)) / 100) * plotH
      : null;

  const activePoint =
    hoveredIdx !== null && coords[hoveredIdx]
      ? coords[hoveredIdx]
      : coords[coords.length - 1];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-foreground">
            {activePoint.pt.jobRole || activePoint.pt.domain}
          </span>
          <span className="text-muted-foreground">
            {new Date(activePoint.pt.date).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
            })}
          </span>
        </div>
        <span className="font-bold text-primary">
          {activePoint.pt.score}% score
        </span>
      </div>

      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-48 overflow-visible"
          role="img"
          aria-label="Interview score progression chart"
        >
          <defs>
            <linearGradient id="scoreAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.22" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {[0, 25, 50, 75, 100].map((tick) => {
            const y = padTop + plotH - (tick / 100) * plotH;
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="currentColor"
                  className="text-border/70"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-muted-foreground text-[10px]"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {avgY !== null && coords.length >= 2 && (
            <line
              x1={padLeft}
              y1={avgY}
              x2={width - padRight}
              y2={avgY}
              stroke="currentColor"
              className="text-accent/60"
              strokeDasharray="5 4"
              strokeWidth="1.5"
            />
          )}

          {areaPoints && (
            <polygon
              points={areaPoints}
              fill="url(#scoreAreaGrad)"
              className="text-primary"
            />
          )}

          {coords.length >= 2 && (
            <polyline
              points={linePoints}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-primary"
            />
          )}

          {coords.map(({ x, y, pt }, idx) => {
            const isSelected =
              hoveredIdx === idx ||
              (hoveredIdx === null && idx === coords.length - 1);
            return (
              <g
                key={pt.id}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                <circle cx={x} cy={y} r="12" fill="transparent" />
                <circle
                  cx={x}
                  cy={y}
                  r={isSelected ? 5.5 : 3.8}
                  className={
                    isSelected
                      ? "fill-primary stroke-background"
                      : "fill-background stroke-primary"
                  }
                  strokeWidth="2.2"
                />
                {(idx === 0 ||
                  idx === coords.length - 1 ||
                  coords.length <= 6) && (
                  <text
                    x={x}
                    y={height - 6}
                    textAnchor="middle"
                    className="fill-muted-foreground text-[10px]"
                  >
                    {new Date(pt.date).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                    })}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export function PerformanceAnalytics({
  analytics,
  loading,
  error,
  onRetry,
  onGoalUpdated,
  onStartPractice,
}: PerformanceAnalyticsProps) {
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState("5");
  const [savingGoal, setSavingGoal] = useState(false);
  const [goalError, setGoalError] = useState<string | null>(null);

  const handleOpenGoalEditor = () => {
    setGoalInput(String(analytics?.weeklyGoal.target ?? 5));
    setGoalError(null);
    setEditingGoal(true);
  };

  const handleSaveGoal = async () => {
    const parsed = parseInt(goalInput, 10);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 30) {
      setGoalError("Enter a goal between 1 and 30 sessions.");
      return;
    }

    try {
      setSavingGoal(true);
      setGoalError(null);
      const { data } = await axiosInstance.patch("/api/interviews/weekly-goal", {
        weeklyGoal: parsed,
      });
      onGoalUpdated(data.weeklyGoal);
      setEditingGoal(false);
    } catch {
      setGoalError("Failed to save goal. Please try again.");
    } finally {
      setSavingGoal(false);
    }
  };

  if (loading && !analytics) {
    return (
      <section className="space-y-4" aria-label="Loading performance analytics">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <Card className="lg:col-span-8 p-5 border border-border/50 animate-pulse space-y-4">
            <div className="h-4 bg-muted rounded w-44" />
            <div className="h-48 bg-muted rounded-xl" />
          </Card>
          <Card className="lg:col-span-4 p-5 border border-border/50 animate-pulse space-y-4">
            <div className="h-4 bg-muted rounded w-36" />
            <div className="h-24 bg-muted rounded-xl" />
            <div className="h-16 bg-muted rounded-xl" />
          </Card>
        </div>
      </section>
    );
  }

  if (error && !analytics) {
    return (
      <Card className="p-5 border border-destructive/30 bg-destructive/5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-destructive">{error}</p>
        <Button
          size="sm"
          variant="outline"
          onClick={onRetry}
          className="gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </Button>
      </Card>
    );
  }

  if (!analytics) return null;

  const {
    summary,
    scoreProgression,
    subjectBreakdown,
    feedbackInsights,
    practiceRecommendations,
    weeklyGoal,
  } = analytics;

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-black text-foreground">
            Performance Analytics
          </h2>
          <p className="text-xs text-muted-foreground">
            Live insights calculated from your completed interview sessions
          </p>
        </div>
        {loading && (
          <span className="text-xs text-muted-foreground">Refreshing…</span>
        )}
      </div>

      {/* Row 1: Score Progression Chart + Weekly Practice Goal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-8 p-5 border border-border/50 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              <div>
                <h3 className="text-sm font-bold text-foreground">
                  Score Progression
                </h3>
                <p className="text-xs text-muted-foreground">
                  Last {scoreProgression.length} completed session
                  {scoreProgression.length !== 1 ? "s" : ""}
                </p>
              </div>
            </div>
            {summary.scoreDelta !== null && (
              <span
                className={`text-xs font-bold px-2.5 py-1 rounded-full border ${
                  summary.scoreDelta >= 0
                    ? "bg-green-500/10 text-green-600 border-green-500/20 dark:text-green-400"
                    : "bg-orange-500/10 text-orange-600 border-orange-500/20 dark:text-orange-400"
                }`}
              >
                {summary.scoreDelta >= 0
                  ? `+${summary.scoreDelta}%`
                  : `${summary.scoreDelta}%`}{" "}
                vs prev
              </span>
            )}
          </div>

          <ScoreProgressionChart
            points={scoreProgression}
            averageScore={summary.averageScore}
          />
        </Card>

        <Card className="lg:col-span-4 p-5 border border-border/50 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-primary" />
                <div>
                  <h3 className="text-sm font-bold text-foreground">
                    Weekly Practice Goal
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Mon–Sun activity
                  </p>
                </div>
              </div>
              {!editingGoal && (
                <button
                  type="button"
                  onClick={handleOpenGoalEditor}
                  className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-muted/50 transition-colors"
                >
                  <Pencil className="w-3 h-3" />
                  Edit
                </button>
              )}
            </div>

            {editingGoal ? (
              <div className="p-3 rounded-xl bg-muted/40 border border-border/60 space-y-2">
                <label className="text-xs font-medium text-foreground block">
                  Sessions per week (1–30)
                </label>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    min={1}
                    max={30}
                    value={goalInput}
                    onChange={(e) => setGoalInput(e.target.value)}
                    className="h-8 text-xs"
                  />
                  <Button
                    size="sm"
                    onClick={handleSaveGoal}
                    disabled={savingGoal}
                    className="h-8 text-xs"
                  >
                    {savingGoal ? "Saving..." : "Save"}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setEditingGoal(false)}
                    className="h-8 text-xs"
                  >
                    Cancel
                  </Button>
                </div>
                {goalError && (
                  <p className="text-[11px] text-destructive">{goalError}</p>
                )}
              </div>
            ) : (
              <div>
                <div className="flex items-baseline justify-between mb-1.5">
                  <p className="text-2xl font-black text-foreground">
                    {weeklyGoal.completedThisWeek}
                    <span className="text-sm font-semibold text-muted-foreground">
                      {" "}
                      / {weeklyGoal.target} sessions
                    </span>
                  </p>
                  <span className="text-xs font-bold text-primary">
                    {weeklyGoal.progressPercent}%
                  </span>
                </div>
                <div className="w-full h-2.5 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-primary to-accent rounded-full transition-all duration-500"
                    style={{ width: `${weeklyGoal.progressPercent}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  {weeklyGoal.goalMet
                    ? `Weekly goal reached! ${weeklyGoal.minutesThisWeek} min practiced this week.`
                    : `${weeklyGoal.remaining} more session${weeklyGoal.remaining !== 1 ? "s" : ""} to hit your weekly target · ${weeklyGoal.minutesThisWeek} min so far`}
                </p>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-border/50">
            <p className="text-[11px] font-medium text-muted-foreground mb-2">
              This Week
            </p>
            <div className="grid grid-cols-7 gap-1.5">
              {weeklyGoal.dailyActivity.map((day) => (
                <div key={day.date} className="flex flex-col items-center gap-1">
                  <div
                    title={`${day.day}: ${day.count} session(s), ${day.minutes} min`}
                    className={`w-full h-7 rounded-md flex items-center justify-center text-[11px] font-bold border ${
                      day.count > 0
                        ? "bg-primary/15 text-primary border-primary/30"
                        : "bg-muted/30 text-muted-foreground/60 border-border/40"
                    }`}
                  >
                    {day.count > 0 ? day.count : "·"}
                  </div>
                  <span className="text-[10px] text-muted-foreground">
                    {day.day}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Row 2: Subject-Wise Skill Breakdown + Strengths & Weaknesses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5 border border-border/50 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-foreground">
                Subject-Wise Skill Breakdown
              </h3>
              <p className="text-xs text-muted-foreground">
                Average performance by practiced subject & domain
              </p>
            </div>
          </div>

          {subjectBreakdown.length === 0 ? (
            <div className="p-6 text-center border border-dashed border-border rounded-xl">
              <p className="text-xs text-muted-foreground">
                Complete mock interviews to see your skill scores per subject.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {subjectBreakdown.slice(0, 6).map((item) => {
                const barClass =
                  item.averageScore >= 80
                    ? "from-green-500 to-emerald-500"
                    : item.averageScore >= 60
                      ? "from-primary to-accent"
                      : "from-orange-500 to-amber-500";
                return (
                  <div key={item.subject} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <span className="font-semibold text-foreground truncate block">
                          {item.subject}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {item.sessionsCount} session
                          {item.sessionsCount !== 1 ? "s" : ""} · Best{" "}
                          {item.bestScore}%
                        </span>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="font-bold text-foreground">
                          {item.averageScore}%
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onStartPractice({
                              domain: item.domain,
                              topics:
                                item.subject !== item.domain
                                  ? [item.subject]
                                  : undefined,
                            })
                          }
                          className="text-[11px] text-primary hover:underline font-medium"
                        >
                          Practice
                        </button>
                      </div>
                    </div>
                    <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full bg-gradient-to-r ${barClass} rounded-full transition-all duration-500`}
                        style={{ width: `${item.averageScore}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="p-5 border border-border/50 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-foreground">
              Strengths & Weaknesses (AI Feedback)
            </h3>
            <p className="text-xs text-muted-foreground">
              Aggregated from your interview evaluations
            </p>
          </div>

          {feedbackInsights.strengths.length === 0 &&
          feedbackInsights.weaknesses.length === 0 ? (
            <div className="space-y-3">
              {feedbackInsights.latestFeedback ? (
                <div className="p-4 rounded-xl bg-primary/5 border border-primary/20">
                  <p className="text-xs font-bold text-primary mb-1">
                    Latest AI Feedback
                  </p>
                  <p className="text-xs text-foreground leading-relaxed">
                    {feedbackInsights.latestFeedback}
                  </p>
                </div>
              ) : (
                <div className="p-6 text-center border border-dashed border-border rounded-xl">
                  <p className="text-xs text-muted-foreground">
                    Complete a voice or mock interview to unlock AI strengths
                    and weakness insights.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {feedbackInsights.strengths.length > 0 && (
                <div className="p-3.5 rounded-xl bg-green-500/5 border border-green-500/20">
                  <p className="text-xs font-bold text-green-700 dark:text-green-400 mb-2 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Key Strengths
                  </p>
                  <ul className="space-y-1">
                    {feedbackInsights.strengths.map((s, idx) => (
                      <li
                        key={idx}
                        className="text-xs text-foreground/90 leading-relaxed"
                      >
                        • {s}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {feedbackInsights.weaknesses.length > 0 && (
                <div className="p-3.5 rounded-xl bg-orange-500/5 border border-orange-500/20">
                  <p className="text-xs font-bold text-orange-700 dark:text-orange-400 mb-2 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Areas to Improve
                  </p>
                  <ul className="space-y-1">
                    {feedbackInsights.weaknesses.map((w, idx) => (
                      <li
                        key={idx}
                        className="text-xs text-foreground/90 leading-relaxed"
                      >
                        • {w}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {feedbackInsights.suggestions.length > 0 && (
                <div className="p-3.5 rounded-xl bg-blue-500/5 border border-blue-500/20">
                  <p className="text-xs font-bold text-blue-700 dark:text-blue-400 mb-2 flex items-center gap-1.5">
                    <Lightbulb className="w-3.5 h-3.5" />
                    AI Improvement Tips
                  </p>
                  <ul className="space-y-1">
                    {feedbackInsights.suggestions.slice(0, 3).map((sg, idx) => (
                      <li
                        key={idx}
                        className="text-xs text-foreground/90 leading-relaxed"
                      >
                        • {sg}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </Card>
      </div>

      {/* Row 3: Personalized Practice Recommendations */}
      {practiceRecommendations.length > 0 && (
        <Card className="p-5 border border-border/50 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-foreground">
              Personalized Practice Recommendations
            </h3>
            <p className="text-xs text-muted-foreground">
              Tailored next steps based on your scores and AI feedback
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {practiceRecommendations.map((rec) => (
              <div
                key={rec.id}
                className="p-4 rounded-xl border border-border/60 hover:border-primary/40 transition-all flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-foreground">
                      {rec.title}
                    </p>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        rec.priority === "High"
                          ? "bg-orange-500/10 text-orange-600 dark:text-orange-400"
                          : rec.priority === "Medium"
                            ? "bg-primary/10 text-primary"
                            : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {rec.priority}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {rec.reason}
                  </p>
                </div>

                <div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      onStartPractice({
                        domain: rec.domain,
                        topics: rec.topics,
                        jobRole: rec.jobRole,
                      })
                    }
                    className="rounded-full text-xs gap-1.5"
                  >
                    Practice Now
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </section>
  );
}
