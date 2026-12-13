"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Volume2, VolumeX, RotateCcw } from "lucide-react";
import ChatContainer from "@/components/ChatContainer";
import { InputBox } from "@/components/InputBox";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import axiosInstance from "@/lib/axios";

interface Message {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: Date;
}

interface CandidateProfile {
  jobRole: string;
  experienceLevel: string;
  preferredTopics: string[];
}

interface EvaluationResult {
  score: number | null;
  totalMarksEarned?: number;
  maxTotalMarks?: number;
  feedback: string;
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
}

type InterviewStage = "setup" | "interviewing" | "completed";

function createMessage(content: string, isUser: boolean): Message {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    content,
    isUser,
    timestamp: new Date(),
  };
}

function cleanTextForSpeech(text: string): string {
  return text.replace(/`/g, "").replace(/\*\*/g, "").trim();
}

function getSupportedAudioMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) || "";
}

export default function InterviewContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const domain = searchParams.get("domain") || "General";
  const preselectedRole = searchParams.get("role") || "";
  const preselectedLevel = searchParams.get("level") || "";
  const preselectedTopicsParam = searchParams.get("topics") || "";

  const { isLoggedIn, isLoading: authLoading, user } = useAuth();

  const [stage, setStage] = useState<InterviewStage>("setup");
  const [profile, setProfile] = useState<CandidateProfile>({
    jobRole: "",
    experienceLevel: "",
    preferredTopics: [],
  });
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState("AI is thinking...");
  const [questionsAnswered, setQuestionsAnswered] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(3);
  const [currentTopic, setCurrentTopic] = useState<string>("");
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Voice output (TTS)
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Voice input (STT)
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);

  const initializedKeyRef = useRef<string | null>(null);
  const voiceEnabledRef = useRef(voiceEnabled);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    voiceEnabledRef.current = voiceEnabled;
  }, [voiceEnabled]);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const speak = useCallback((text: string, queue = false) => {
    if (
      !voiceEnabledRef.current ||
      typeof window === "undefined" ||
      !("speechSynthesis" in window)
    ) {
      return;
    }

    const cleaned = cleanTextForSpeech(text);
    if (!cleaned) return;

    if (!queue) {
      window.speechSynthesis.cancel();
    }

    const utterance = new SpeechSynthesisUtterance(cleaned);
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice =
      voices.find(
        (v) => v.lang.startsWith("en") && v.name.toLowerCase().includes("natural"),
      ) || voices.find((v) => v.lang.startsWith("en"));
    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }
    utterance.rate = 1;
    utterance.pitch = 1;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  }, []);

  const cleanupRecordingResources = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach((track) => track.stop());
      audioStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
    setIsRecording(false);
    setRecordingSeconds(0);
  }, []);

  useEffect(() => {
    return () => {
      stopSpeaking();
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        mediaRecorderRef.current.stop();
      }
      cleanupRecordingResources();
    };
  }, [cleanupRecordingResources, stopSpeaking]);

  useEffect(() => {
    if (!authLoading && !isLoggedIn) {
      router.push("/login");
    }
  }, [authLoading, isLoggedIn, router]);

  const startInterviewSession = useCallback(
    async (candidateProfile: CandidateProfile) => {
      setIsLoading(true);
      setLoadingLabel("Preparing your first question...");
      setError(null);

      try {
        const { data } = await axiosInstance.post(
          "/api/interviews/start",
          {
            domain,
            jobRole: candidateProfile.jobRole,
            experienceLevel: candidateProfile.experienceLevel,
            preferredTopics: candidateProfile.preferredTopics,
          },
          { timeout: 30000 },
        );

        setSessionId(data.sessionId);
        setTotalQuestions(
          typeof data.totalQuestions === "number" && data.totalQuestions > 0
            ? data.totalQuestions
            : 3,
        );
        setQuestionsAnswered(
          typeof data.questionsAnswered === "number"
            ? data.questionsAnswered
            : 0,
        );
        setCurrentTopic(data.currentTopic || "");
        setStage("interviewing");
        setMessages((prev) => [...prev, createMessage(data.question, false)]);
        speak(data.question, true);
      } catch (err: unknown) {
        const message =
          (err as { response?: { data?: { message?: string } } })?.response
            ?.data?.message || "Failed to start interview. Please try again.";
        setError(message);
      } finally {
        setIsLoading(false);
      }
    },
    [domain, speak],
  );

  const initVoiceGreeting = useCallback(() => {
    stopSpeaking();
    setSessionId(null);
    setQuestionsAnswered(0);
    setTotalQuestions(3);
    setCurrentTopic("");
    setEvaluation(null);
    setError(null);
    setIsLoading(false);

    const firstName = user?.name?.split(" ")[0] || "there";

    if (preselectedRole) {
      const parsedTopics = preselectedTopicsParam
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const preloadedProfile: CandidateProfile = {
        jobRole: preselectedRole,
        experienceLevel: preselectedLevel || "Mid",
        preferredTopics:
          parsedTopics.length > 0
            ? parsedTopics
            : domain !== "General"
              ? [domain]
              : [],
      };
      setProfile(preloadedProfile);
      setStage("interviewing");

      const topicsSummary =
        preloadedProfile.preferredTopics.length > 0
          ? ` focusing on ${preloadedProfile.preferredTopics.join(", ")}`
          : "";
      const greeting = `Hi ${firstName}! Welcome to your ${preloadedProfile.experienceLevel} ${preloadedProfile.jobRole} mock interview${topicsSummary}. Let's begin with your first question.`;

      setMessages([createMessage(greeting, false)]);
      speak(greeting);
      startInterviewSession(preloadedProfile);
      return;
    }

    setStage("setup");
    setProfile({ jobRole: "", experienceLevel: "", preferredTopics: [] });

    const domainHint =
      domain && domain !== "General"
        ? ` We can focus on ${domain}, or adjust topics as you prefer.`
        : "";

    const greeting = `Hi ${firstName}! Welcome to your AI voice mock interview.${domainHint} What target job role are you preparing for?`;

    setMessages([createMessage(greeting, false)]);
    speak(greeting);
  }, [
    domain,
    preselectedLevel,
    preselectedRole,
    preselectedTopicsParam,
    speak,
    startInterviewSession,
    stopSpeaking,
    user?.name,
  ]);

  useEffect(() => {
    if (authLoading || !isLoggedIn) return;
    const initKey = `${domain}|${preselectedRole}|${preselectedLevel}|${preselectedTopicsParam}`;
    if (initializedKeyRef.current === initKey) return;
    initializedKeyRef.current = initKey;
    initVoiceGreeting();
  }, [
    authLoading,
    isLoggedIn,
    domain,
    preselectedRole,
    preselectedLevel,
    preselectedTopicsParam,
    initVoiceGreeting,
  ]);

  const handleUserMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isLoading || stage === "completed") return;

      setError(null);
      const userMsg = createMessage(trimmed, true);
      setMessages((prev) => [...prev, userMsg]);
      setIsLoading(true);

      if (stage === "setup") {
        setLoadingLabel("Understanding your interview preferences...");
        try {
          const historyPayload = messages.slice(-6).map((m) => ({
            role: m.isUser ? "user" : "ai",
            content: m.content,
          }));

          const { data } = await axiosInstance.post(
            "/api/interviews/setup",
            {
              message: trimmed,
              domain,
              currentProfile: profile,
              history: historyPayload,
            },
            { timeout: 30000 },
          );

          const updatedProfile: CandidateProfile = data.profile || profile;
          setProfile(updatedProfile);

          if (data.reply) {
            setMessages((prev) => [...prev, createMessage(data.reply, false)]);
            speak(data.reply);
          }

          if (data.ready) {
            await startInterviewSession(updatedProfile);
          } else {
            setIsLoading(false);
          }
        } catch (err: unknown) {
          const message =
            (err as { response?: { data?: { message?: string } } })?.response
              ?.data?.message ||
            "Failed to process your details. Please try again.";
          setError(message);
          setIsLoading(false);
        }
        return;
      }

      // stage === "interviewing"
      if (!sessionId) {
        setIsLoading(false);
        return;
      }

      setLoadingLabel(
        questionsAnswered >= totalQuestions - 1
          ? "Analyzing all your answers and generating feedback..."
          : "Evaluating your answer and preparing next question...",
      );

      try {
        const { data } = await axiosInstance.post(
          "/api/interviews/submit-answer",
          {
            sessionId,
            answer: trimmed,
            domain,
            questionsAnswered,
          },
          { timeout: 45000 },
        );

        const nextAnswered =
          typeof data.questionsAnswered === "number"
            ? data.questionsAnswered
            : questionsAnswered + 1;
        setQuestionsAnswered(nextAnswered);
        if (typeof data.totalQuestions === "number" && data.totalQuestions > 0) {
          setTotalQuestions(data.totalQuestions);
        }
        if (typeof data.currentTopic === "string") {
          setCurrentTopic(data.currentTopic);
        }

        const marksLabel =
          typeof data.questionMarks === "number" &&
          typeof data.maxMarks === "number"
            ? ` (${data.questionMarks}/${data.maxMarks})`
            : "";

        if (data.isComplete) {
          setCurrentTopic("");
          const result: EvaluationResult = {
            score: typeof data.score === "number" ? data.score : null,
            totalMarksEarned:
              typeof data.totalMarksEarned === "number"
                ? data.totalMarksEarned
                : undefined,
            maxTotalMarks:
              typeof data.maxTotalMarks === "number"
                ? data.maxTotalMarks
                : undefined,
            feedback: data.feedback || "",
            strengths: Array.isArray(data.strengths) ? data.strengths : [],
            weaknesses: Array.isArray(data.weaknesses) ? data.weaknesses : [],
            suggestions: Array.isArray(data.suggestions) ? data.suggestions : [],
          };

          setEvaluation(result);
          setStage("completed");

          const completionMsg = [
            data.answerFeedback
              ? `Feedback${marksLabel}: ${data.answerFeedback}`
              : "",
            `Interview complete! Final score: ${result.score ?? "N/A"}%${
              result.totalMarksEarned !== undefined &&
              result.maxTotalMarks !== undefined
                ? ` (${result.totalMarksEarned}/${result.maxTotalMarks} marks)`
                : ""
            }. ${result.feedback}`,
          ]
            .filter(Boolean)
            .join("\n\n");

          setMessages((prev) => [...prev, createMessage(completionMsg, false)]);
          speak(
            `Interview complete. Your final score is ${result.score ?? 0} percent. ${result.feedback}`,
          );
        } else {
          const aiMessages: Message[] = [];
          if (data.feedback) {
            aiMessages.push(
              createMessage(`Feedback${marksLabel}: ${data.feedback}`, false),
            );
            speak(data.feedback);
          }
          if (data.nextQuestion) {
            aiMessages.push(createMessage(data.nextQuestion, false));
            speak(data.nextQuestion, Boolean(data.feedback));
          }
          if (aiMessages.length > 0) {
            setMessages((prev) => [...prev, ...aiMessages]);
          }
        }
      } catch (err: unknown) {
        const message =
          (err as { response?: { data?: { message?: string } } })?.response
            ?.data?.message || "Failed to submit answer. Please try again.";
        setError(message);
      } finally {
        setIsLoading(false);
      }
    },
    [
      domain,
      isLoading,
      messages,
      profile,
      questionsAnswered,
      sessionId,
      speak,
      stage,
      startInterviewSession,
      totalQuestions,
    ],
  );

  const transcribeAndSend = useCallback(
    async (blob: Blob, mimeType: string) => {
      if (blob.size < 500) {
        setError(
          "Recording was too short. Hold/speak a bit longer or type your response.",
        );
        return;
      }

      setIsTranscribing(true);
      setError(null);

      try {
        const ext = mimeType.includes("mp4")
          ? "mp4"
          : mimeType.includes("ogg")
            ? "ogg"
            : "webm";
        const formData = new FormData();
        formData.append("audio", blob, `answer.${ext}`);

        const { data } = await axiosInstance.post(
          "/api/interviews/transcribe",
          formData,
          {
            headers: { "Content-Type": "multipart/form-data" },
            timeout: 45000,
          },
        );

        const spokenText = (data?.text || "").trim();
        if (!spokenText) {
          setError(
            "No speech detected. Please speak closer to your microphone or type your response.",
          );
          return;
        }

        await handleUserMessage(spokenText);
      } catch (err: unknown) {
        const message =
          (err as { response?: { data?: { message?: string } } })?.response
            ?.data?.message ||
          "Could not transcribe audio. Please try again or type your response.";
        setError(message);
      } finally {
        setIsTranscribing(false);
      }
    },
    [handleUserMessage],
  );

  const handleToggleRecording = useCallback(async () => {
    if (isRecording) {
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        mediaRecorderRef.current.stop();
      }
      return;
    }

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setError(
        "Microphone recording is not supported in this browser. Please type your response.",
      );
      return;
    }

    stopSpeaking();
    setError(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
      audioChunksRef.current = [];

      const mimeType = getSupportedAudioMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const actualMime = recorder.mimeType || mimeType || "audio/webm";
        const blob = new Blob(audioChunksRef.current, { type: actualMime });
        cleanupRecordingResources();
        transcribeAndSend(blob, actualMime);
      };

      recorder.onerror = () => {
        cleanupRecordingResources();
        setError("Microphone error occurred. Please try again.");
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setIsRecording(true);
      setRecordingSeconds(0);
      timerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch {
      cleanupRecordingResources();
      setError(
        "Microphone permission denied or unavailable. Please allow microphone access or type your response.",
      );
    }
  }, [
    cleanupRecordingResources,
    isRecording,
    stopSpeaking,
    transcribeAndSend,
  ]);

  const handleToggleVoiceOutput = () => {
    if (voiceEnabled) {
      stopSpeaking();
      setVoiceEnabled(false);
    } else {
      setVoiceEnabled(true);
      const lastAiMsg = [...messages].reverse().find((m) => !m.isUser);
      if (lastAiMsg) {
        voiceEnabledRef.current = true;
        speak(lastAiMsg.content);
      }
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

  const currentQuestion = Math.min(questionsAnswered + 1, totalQuestions);
  const progressPercent =
    totalQuestions > 0
      ? Math.min(
          100,
          Math.round(
            ((stage === "completed" ? totalQuestions : questionsAnswered) /
              totalQuestions) *
              100,
          ),
        )
      : 0;
  const progressLabel =
    stage === "setup"
      ? "Setup · Details"
      : stage === "completed"
        ? `Completed (${totalQuestions}/${totalQuestions})`
        : `Question ${currentQuestion} of ${totalQuestions}`;

  const lastAiMessage = [...messages].reverse().find((m) => !m.isUser);

  return (
    <div className="flex-1 flex flex-col max-w-4xl w-full mx-auto px-4 py-6 gap-4">
      {/* Header */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Voice Mock Interview
            </p>
            <h1 className="text-2xl font-black text-foreground">
              {profile.jobRole ? `${profile.jobRole} · ${domain}` : domain}
            </h1>
            {(profile.experienceLevel || profile.preferredTopics.length > 0) && (
              <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                {profile.experienceLevel && (
                  <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                    {profile.experienceLevel}
                  </span>
                )}
                {profile.preferredTopics.map((topic) => {
                  const isCurrent =
                    stage === "interviewing" &&
                    currentTopic &&
                    topic.toLowerCase() === currentTopic.toLowerCase();
                  return (
                    <span
                      key={topic}
                      className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${
                        isCurrent
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-muted text-muted-foreground border-transparent"
                      }`}
                    >
                      {isCurrent ? `Active: ${topic}` : topic}
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleToggleVoiceOutput}
              title={voiceEnabled ? "Mute AI voice" : "Enable AI voice"}
              className="gap-1.5"
            >
              {voiceEnabled ? (
                <Volume2 className="w-4 h-4 text-primary" />
              ) : (
                <VolumeX className="w-4 h-4 text-muted-foreground" />
              )}
              <span className="hidden sm:inline">
                {isSpeaking
                  ? "Speaking..."
                  : voiceEnabled
                    ? "Voice On"
                    : "Muted"}
              </span>
            </Button>

            {voiceEnabled && lastAiMessage && !isSpeaking && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => speak(lastAiMessage.content)}
                title="Replay last AI prompt"
                className="gap-1 text-xs"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Replay</span>
              </Button>
            )}

            <span className="text-xs font-medium px-3 py-1 rounded-full bg-muted text-muted-foreground">
              {progressLabel}
            </span>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                stopSpeaking();
                router.push("/dashboard");
              }}
            >
              Back to Dashboard
            </Button>
          </div>
        </div>

        {stage !== "setup" && (
          <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primary to-accent rounded-full transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <span>{error}</span>
          {stage === "interviewing" && !sessionId && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => startInterviewSession(profile)}
              disabled={isLoading}
            >
              Retry
            </Button>
          )}
        </div>
      )}

      {stage === "completed" && evaluation && (
        <Card className="p-5 border border-primary/30 bg-primary/5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="text-base font-black text-foreground">
                AI Interview Evaluation
              </p>
              <p className="text-sm text-muted-foreground mt-0.5">
                {evaluation.feedback}
              </p>
            </div>
            <div className="flex items-center gap-3 flex-shrink-0">
              {evaluation.score !== null && (
                <div className="px-4 py-2 rounded-xl bg-background border border-primary/30 text-center">
                  <p className="text-[11px] text-muted-foreground font-medium">
                    Score
                  </p>
                  <p className="text-xl font-black text-primary">
                    {evaluation.score}%
                  </p>
                  {evaluation.totalMarksEarned !== undefined &&
                    evaluation.maxTotalMarks !== undefined && (
                      <p className="text-[10px] text-muted-foreground">
                        {evaluation.totalMarksEarned}/{evaluation.maxTotalMarks}{" "}
                        marks
                      </p>
                    )}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {evaluation.strengths.length > 0 && (
              <div className="p-3.5 rounded-xl bg-green-500/5 border border-green-500/20">
                <p className="text-xs font-bold text-green-700 dark:text-green-400 mb-2">
                  ✅ Strengths
                </p>
                <ul className="space-y-1.5">
                  {evaluation.strengths.map((item, idx) => (
                    <li
                      key={idx}
                      className="text-xs text-foreground/90 leading-relaxed"
                    >
                      • {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {evaluation.weaknesses.length > 0 && (
              <div className="p-3.5 rounded-xl bg-orange-500/5 border border-orange-500/20">
                <p className="text-xs font-bold text-orange-700 dark:text-orange-400 mb-2">
                  ⚠️ Areas to Improve
                </p>
                <ul className="space-y-1.5">
                  {evaluation.weaknesses.map((item, idx) => (
                    <li
                      key={idx}
                      className="text-xs text-foreground/90 leading-relaxed"
                    >
                      • {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {evaluation.suggestions.length > 0 && (
              <div className="p-3.5 rounded-xl bg-blue-500/5 border border-blue-500/20">
                <p className="text-xs font-bold text-blue-700 dark:text-blue-400 mb-2">
                  💡 Suggestions
                </p>
                <ul className="space-y-1.5">
                  {evaluation.suggestions.map((item, idx) => (
                    <li
                      key={idx}
                      className="text-xs text-foreground/90 leading-relaxed"
                    >
                      • {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button variant="outline" size="sm" onClick={initVoiceGreeting}>
              New Voice Interview
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push("/history")}
            >
              View My Sessions
            </Button>
            <Button size="sm" onClick={() => router.push("/dashboard")}>
              Back to Dashboard
            </Button>
          </div>
        </Card>
      )}

      {/* Chat & Voice Controls */}
      <Card className="flex-1 flex flex-col overflow-hidden min-h-[480px] border border-border/60 p-0">
        <ChatContainer
          messages={messages}
          isLoading={isLoading}
          loadingLabel={loadingLabel}
        />
        <InputBox
          onSend={handleUserMessage}
          disabled={
            isLoading ||
            stage === "completed" ||
            (stage === "interviewing" && !sessionId)
          }
          isRecording={isRecording}
          isTranscribing={isTranscribing}
          recordingSeconds={recordingSeconds}
          onToggleRecording={handleToggleRecording}
          placeholder={
            stage === "setup"
              ? "Speak or type your response..."
              : "Speak or type your answer..."
          }
        />
      </Card>
    </div>
  );
}