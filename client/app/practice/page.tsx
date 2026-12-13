"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Sparkles, Check, Plus, RefreshCw, AlertCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import axiosInstance from "@/lib/axios";

interface RecommendedSubject {
  name: string;
  reason: string;
  priority: "Core" | "Recommended" | string;
}

interface RolePreset {
  id: string;
  title: string;
  icon: string;
  domain: string;
  description: string;
  subjects: RecommendedSubject[];
}

interface CachedRecommendation {
  subjects: RecommendedSubject[];
  domain: string;
  warning?: string | null;
}

const FALLBACK_ROLES: RolePreset[] = [
  {
    id: "frontend",
    title: "Frontend Developer",
    icon: "🎨",
    domain: "React",
    description: "UI architecture, React, browser internals, and web performance",
    subjects: [
      {
        name: "React & Component Lifecycle",
        reason: "Core framework patterns, hooks, and rendering behavior",
        priority: "Core",
      },
      {
        name: "JavaScript & TypeScript",
        reason: "Closures, event loop, async patterns, and type safety",
        priority: "Core",
      },
      {
        name: "State Management",
        reason: "Context, reducers, caching, and client/server state sync",
        priority: "Core",
      },
      {
        name: "CSS & Responsive Design",
        reason: "Flexbox, Grid, layout stability, and accessible UI",
        priority: "Recommended",
      },
      {
        name: "Web Performance",
        reason: "Memoization, code splitting, bundle size, and Core Web Vitals",
        priority: "Recommended",
      },
      {
        name: "Browser APIs & Security",
        reason: "DOM events, storage, CORS, and XSS prevention",
        priority: "Recommended",
      },
    ],
  },
  {
    id: "backend",
    title: "Backend Developer",
    icon: "⚙️",
    domain: "JavaScript/Node.js",
    description: "APIs, databases, authentication, scalability, and reliability",
    subjects: [
      {
        name: "API Design (REST & GraphQL)",
        reason: "Routing, validation, status codes, and versioning",
        priority: "Core",
      },
      {
        name: "Database Design & Indexing",
        reason: "SQL/NoSQL modeling, query optimization, and transactions",
        priority: "Core",
      },
      {
        name: "Authentication & Security",
        reason: "JWT, OAuth, password hashing, and rate limiting",
        priority: "Core",
      },
      {
        name: "Concurrency & Async Processing",
        reason: "Event loop, worker queues, and background jobs",
        priority: "Recommended",
      },
      {
        name: "Caching & Performance",
        reason: "Redis caching strategies, invalidation, and latency tuning",
        priority: "Recommended",
      },
      {
        name: "System Design & Scalability",
        reason: "Load balancing, horizontal scaling, and fault tolerance",
        priority: "Recommended",
      },
    ],
  },
  {
    id: "fullstack",
    title: "Full Stack Developer",
    icon: "🧩",
    domain: "System Design",
    description: "End-to-end web apps across UI, backend services, and data",
    subjects: [
      {
        name: "React & Modern Frontend",
        reason: "Component design, forms, routing, and hydration",
        priority: "Core",
      },
      {
        name: "Node.js & REST APIs",
        reason: "Middleware, error handling, and service architecture",
        priority: "Core",
      },
      {
        name: "Database Modeling & Queries",
        reason: "Schema design, relations, aggregations, and indexes",
        priority: "Core",
      },
      {
        name: "Auth & End-to-End Security",
        reason: "Sessions, JWTs, CORS, and input sanitization",
        priority: "Recommended",
      },
      {
        name: "System Integration & Caching",
        reason: "Client-server data flow, optimistic UI, and caching",
        priority: "Recommended",
      },
      {
        name: "Deployment & CI/CD",
        reason: "Docker, environment config, logging, and monitoring",
        priority: "Recommended",
      },
    ],
  },
  {
    id: "python",
    title: "Python Developer",
    icon: "🐍",
    domain: "Python",
    description: "Python internals, frameworks, data structures, and testing",
    subjects: [
      {
        name: "Core Python & OOP",
        reason: "Decorators, generators, context managers, and dunder methods",
        priority: "Core",
      },
      {
        name: "Data Structures & Algorithms",
        reason: "Lists, dicts, sets, complexity analysis, and problem solving",
        priority: "Core",
      },
      {
        name: "FastAPI / Django / Flask",
        reason: "Request lifecycle, dependency injection, and serializers",
        priority: "Core",
      },
      {
        name: "Asyncio & Concurrency",
        reason: "Coroutines, GIL implications, threading, and multiprocessing",
        priority: "Recommended",
      },
      {
        name: "Databases & ORMs",
        reason: "SQLAlchemy/Django ORM queries, N+1 prevention, and migrations",
        priority: "Recommended",
      },
      {
        name: "Testing & Packaging",
        reason: "Pytest fixtures, mocking, virtualenvs, and type hints",
        priority: "Recommended",
      },
    ],
  },
  {
    id: "java",
    title: "Java Developer",
    icon: "☕",
    domain: "System Design",
    description: "Core Java, JVM internals, Spring Boot, and concurrency",
    subjects: [
      {
        name: "Core Java & JVM Internals",
        reason: "Memory model, garbage collection, and OOP principles",
        priority: "Core",
      },
      {
        name: "Spring Boot & Microservices",
        reason: "DI/IoC, REST controllers, filters, and service communication",
        priority: "Core",
      },
      {
        name: "Collections & Streams API",
        reason: "HashMap internals, generics, lambdas, and functional pipelines",
        priority: "Core",
      },
      {
        name: "Multithreading & Concurrency",
        reason: "ExecutorService, locks, CompletableFuture, and thread safety",
        priority: "Recommended",
      },
      {
        name: "SQL, JPA & Hibernate",
        reason: "Entity mapping, fetch types, caching, and transaction management",
        priority: "Recommended",
      },
      {
        name: "Design Patterns & Testing",
        reason: "SOLID principles, JUnit/Mockito, and clean architecture",
        priority: "Recommended",
      },
    ],
  },
];

const INTERVIEW_DOMAINS = [
  {
    label: "JavaScript/Node.js",
    icon: "🟨",
    desc: "ES6+, async programming, closures, and Node.js runtime internals",
  },
  {
    label: "React",
    icon: "⚛️",
    desc: "Hooks, state management, rendering lifecycle, and performance",
  },
  {
    label: "Python",
    icon: "🐍",
    desc: "OOP, data structures, generators, and standard library",
  },
  {
    label: "Data Science",
    icon: "📊",
    desc: "Machine learning concepts, pandas, modeling, and statistics",
  },
  {
    label: "DevOps",
    icon: "⚙️",
    desc: "CI/CD pipelines, Docker, Kubernetes, and cloud operations",
  },
  {
    label: "System Design",
    icon: "🏗️",
    desc: "Scalability, caching, load balancing, and distributed architecture",
  },
  {
    label: "Database Design",
    icon: "🗄️",
    desc: "SQL, NoSQL, schema modeling, indexing, and transactions",
  },
  {
    label: "General",
    icon: "🎯",
    desc: "Behavioural questions, communication, and engineering fundamentals",
  },
];

const EXPERIENCE_LEVELS = ["Junior", "Mid", "Senior"] as const;

// Module-level caches survive React StrictMode re-mounts and SPA route switches
let cachedRolesList: RolePreset[] | null = null;
let rolesInFlight: Promise<RolePreset[]> | null = null;
const recommendationCache = new Map<string, CachedRecommendation>();
const recommendationInFlight = new Map<string, Promise<CachedRecommendation>>();

function getCacheKey(role: string, level: string): string {
  return `${role.trim().toLowerCase()}::${level.trim().toLowerCase()}`;
}

function getCoreSelection(list: RecommendedSubject[]): string[] {
  const core = list
    .filter((s) => s.priority === "Core")
    .slice(0, 3)
    .map((s) => s.name);
  return core.length > 0 ? core : list.slice(0, 3).map((s) => s.name);
}

const DOMAIN_TO_ROLE: Record<string, string> = {
  "JavaScript/Node.js": "Backend Developer",
  React: "Frontend Developer",
  Python: "Python Developer",
  "Data Science": "Data Scientist",
  DevOps: "DevOps Engineer",
  "System Design": "Full Stack Developer",
  "Database Design": "Backend Developer",
  General: "Software Developer",
};

function PracticeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const domainParam = searchParams.get("domain") || "";
  const levelParam = searchParams.get("level") || "";

  const { isLoggedIn, isLoading: authLoading } = useAuth();

  const [roles, setRoles] = useState<RolePreset[]>(
    cachedRolesList || FALLBACK_ROLES,
  );
  const rolesRef = useRef<RolePreset[]>(roles);
  useEffect(() => {
    rolesRef.current = roles;
  }, [roles]);

  const initialRole = domainParam
    ? DOMAIN_TO_ROLE[domainParam] || domainParam
    : "Frontend Developer";
  const initialLevel: (typeof EXPERIENCE_LEVELS)[number] =
    levelParam === "Junior" || levelParam === "Mid" || levelParam === "Senior"
      ? levelParam
      : "Mid";

  const [selectedDomain, setSelectedDomain] = useState<string>(domainParam);
  const [selectedRole, setSelectedRole] = useState<string>(initialRole);
  const [customRoleInput, setCustomRoleInput] = useState("");
  const [experienceLevel, setExperienceLevel] =
    useState<(typeof EXPERIENCE_LEVELS)[number]>(initialLevel);

  const [subjects, setSubjects] = useState<RecommendedSubject[]>(
    FALLBACK_ROLES[0].subjects,
  );
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(
    getCoreSelection(FALLBACK_ROLES[0].subjects),
  );
  const [recommendedDomain, setRecommendedDomain] = useState<string>(
    domainParam || "React",
  );
  const [loadingSubjects, setLoadingSubjects] = useState(false);
  const [customSubjectInput, setCustomSubjectInput] = useState("");
  const [subjectError, setSubjectError] = useState<string | null>(null);

  const activeCacheKeyRef = useRef<string>(
    getCacheKey(initialRole, initialLevel),
  );

  useEffect(() => {
    if (!domainParam) return;
    setSelectedDomain(domainParam);
    setSelectedRole(DOMAIN_TO_ROLE[domainParam] || domainParam);
    setRecommendedDomain(domainParam);
    if (
      levelParam === "Junior" ||
      levelParam === "Mid" ||
      levelParam === "Senior"
    ) {
      setExperienceLevel(levelParam);
    }
  }, [domainParam, levelParam]);

  useEffect(() => {
    if (!authLoading && !isLoggedIn) {
      router.push("/login");
    }
  }, [authLoading, isLoggedIn, router]);

  // Fetch preset roles once and cache at module level
  useEffect(() => {
    if (!isLoggedIn || cachedRolesList) return;

    if (!rolesInFlight) {
      rolesInFlight = axiosInstance
        .get("/api/interviews/roles")
        .then(({ data }) => {
          const list =
            Array.isArray(data.roles) && data.roles.length > 0
              ? (data.roles as RolePreset[])
              : FALLBACK_ROLES;
          cachedRolesList = list;
          return list;
        })
        .catch(() => FALLBACK_ROLES)
        .finally(() => {
          rolesInFlight = null;
        });
    }

    let cancelled = false;
    rolesInFlight.then((list) => {
      if (!cancelled) {
        setRoles(list);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [isLoggedIn]);

  const applyRecommendation = useCallback((entry: CachedRecommendation) => {
    setSubjects(entry.subjects);
    setSelectedSubjects(getCoreSelection(entry.subjects));
    setRecommendedDomain(entry.domain);
    setSubjectError(entry.warning || null);
  }, []);

  const loadRecommendations = useCallback(
    async (roleName: string, level: string, forceRefresh = false) => {
      const trimmed = roleName.trim();
      if (!trimmed) return;

      const cacheKey = getCacheKey(trimmed, level);
      activeCacheKeyRef.current = cacheKey;
      setSubjectError(null);

      // 1. Serve immediately from client cache when available
      if (!forceRefresh) {
        const cached = recommendationCache.get(cacheKey);
        if (cached) {
          applyRecommendation(cached);
          setLoadingSubjects(false);
          return;
        }
      }

      // 2. Show preset subjects immediately if role matches a known preset (non-blocking)
      const preset = rolesRef.current.find(
        (r) => r.title.toLowerCase() === trimmed.toLowerCase(),
      );
      if (preset) {
        setSubjects(preset.subjects);
        setSelectedSubjects(getCoreSelection(preset.subjects));
        setRecommendedDomain(preset.domain);
      } else if (!forceRefresh) {
        // Custom role with no cached/preset subjects yet -> show loading skeleton
        setSubjects([]);
        setSelectedSubjects([]);
        setRecommendedDomain("General");
      }

      setLoadingSubjects(true);

      try {
        // Deduplicate concurrent identical requests (e.g., StrictMode double-effect)
        let pending = !forceRefresh
          ? recommendationInFlight.get(cacheKey)
          : undefined;

        if (!pending) {
          pending = axiosInstance
            .post(
              "/api/interviews/recommend-subjects",
              {
                jobRole: trimmed,
                experienceLevel: level,
                forceRefresh,
              },
              { timeout: 30000 },
            )
            .then(({ data }) => {
              const entry: CachedRecommendation = {
                subjects: Array.isArray(data.subjects) ? data.subjects : [],
                domain: data.domain || preset?.domain || "General",
                warning: data.fallback
                  ? data.warning ||
                    "AI service unavailable; showing curated subjects."
                  : null,
              };
              if (!data.fallback && entry.subjects.length > 0) {
                recommendationCache.set(cacheKey, entry);
              }
              return entry;
            })
            .finally(() => {
              recommendationInFlight.delete(cacheKey);
            });

          recommendationInFlight.set(cacheKey, pending);
        }

        const result = await pending;
        if (activeCacheKeyRef.current !== cacheKey) return;

        if (result.subjects.length > 0) {
          applyRecommendation(result);
        }
      } catch (err: unknown) {
        if (activeCacheKeyRef.current !== cacheKey) return;

        const errData = (
          err as {
            response?: {
              data?: {
                message?: string;
                fallbackSubjects?: RecommendedSubject[];
                domain?: string;
              };
            };
          }
        )?.response?.data;

        if (errData?.fallbackSubjects && errData.fallbackSubjects.length > 0) {
          setSubjects(errData.fallbackSubjects);
          setSelectedSubjects(getCoreSelection(errData.fallbackSubjects));
          setRecommendedDomain(errData.domain || "General");
        }

        setSubjectError(
          errData?.message ||
            "Could not load AI subject recommendations. You can retry or continue with available topics.",
        );
      } finally {
        if (activeCacheKeyRef.current === cacheKey) {
          setLoadingSubjects(false);
        }
      }
    },
    [applyRecommendation],
  );

  useEffect(() => {
    if (!isLoggedIn) return;
    loadRecommendations(selectedRole, experienceLevel, false);
  }, [isLoggedIn, selectedRole, experienceLevel, loadRecommendations]);

  const toggleSubject = (name: string) => {
    setSelectedSubjects((prev) =>
      prev.includes(name) ? prev.filter((s) => s !== name) : [...prev, name],
    );
  };

  const handleApplyCustomRole = () => {
    const trimmed = customRoleInput.trim();
    if (!trimmed) return;
    setSelectedRole(trimmed);
  };

  const handleAddCustomSubject = () => {
    const trimmed = customSubjectInput.trim();
    if (!trimmed) return;
    if (!subjects.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
      setSubjects((prev) => [
        ...prev,
        {
          name: trimmed,
          reason: "Custom topic added by you",
          priority: "Recommended",
        },
      ]);
    }
    if (!selectedSubjects.includes(trimmed)) {
      setSelectedSubjects((prev) => [...prev, trimmed]);
    }
    setCustomSubjectInput("");
  };

  const handleStartRoleInterview = () => {
    const topicsToUse =
      selectedSubjects.length > 0
        ? selectedSubjects
        : subjects.slice(0, 3).map((s) => s.name);

    const params = new URLSearchParams({
      role: selectedRole,
      level: experienceLevel,
      topics: topicsToUse.join(","),
      domain: recommendedDomain || "General",
    });
    router.push(`/interview?${params.toString()}`);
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

  const showSkeleton = loadingSubjects && subjects.length === 0;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 space-y-10">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-1">
              Role-Based Interview Preparation
            </p>
            <h1 className="text-3xl font-black text-foreground">
              Practice by Target Job Role
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Pick your target role and experience level to get AI-recommended
              subjects and role-specific interview questions.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => router.push("/history")}
            className="rounded-full px-5 self-start sm:self-auto"
          >
            📊 View My Sessions
          </Button>
        </div>

        {selectedDomain && (
          <Card className="p-4 border border-primary/30 bg-primary/5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-primary uppercase tracking-wider">
                Selected Interview Domain
              </p>
              <p className="text-sm font-bold text-foreground mt-0.5">
                {selectedDomain} ({experienceLevel} Level)
              </p>
              <p className="text-xs text-muted-foreground">
                Relevant subjects are pre-loaded below—customize them or start
                practicing immediately.
              </p>
            </div>
            <Button
              onClick={() => {
                const topicsToUse =
                  selectedSubjects.length > 0
                    ? selectedSubjects
                    : [selectedDomain];
                const params = new URLSearchParams({
                  domain: selectedDomain,
                  role: selectedRole,
                  level: experienceLevel,
                  topics: topicsToUse.join(","),
                });
                router.push(`/interview?${params.toString()}`);
              }}
              className="rounded-full bg-gradient-to-r from-primary to-accent hover:opacity-90 text-white font-semibold px-5 flex-shrink-0"
            >
              Start {selectedDomain} Interview →
            </Button>
          </Card>
        )}

        {/* Role-Based Preparation Builder */}
        <Card className="p-6 border border-border/60 space-y-6">
          {/* Step 1: Target Job Role */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <h2 className="text-sm font-bold text-foreground">
                1. Select Target Job Role
              </h2>
              <div className="flex gap-2">
                <Input
                  type="text"
                  placeholder="Or type custom role (e.g. Android Developer)..."
                  value={customRoleInput}
                  onChange={(e) => setCustomRoleInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleApplyCustomRole();
                  }}
                  className="h-8 text-xs w-64"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleApplyCustomRole}
                  disabled={!customRoleInput.trim()}
                >
                  Apply
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {roles.map((role) => {
                const isSelected =
                  selectedRole.toLowerCase() === role.title.toLowerCase();
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => setSelectedRole(role.title)}
                    className={`p-4 rounded-xl border text-left transition-all ${
                      isSelected
                        ? "border-primary bg-primary/10 shadow-sm ring-1 ring-primary/30"
                        : "border-border/60 hover:border-primary/40 hover:bg-muted/30"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-2xl">{role.icon}</span>
                      {isSelected && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary text-primary-foreground">
                          Selected
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-bold text-foreground">
                      {role.title}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                      {role.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Experience Level */}
          <div className="space-y-2.5">
            <h2 className="text-sm font-bold text-foreground">
              2. Experience Level
            </h2>
            <div className="flex flex-wrap gap-2">
              {EXPERIENCE_LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setExperienceLevel(lvl)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                    experienceLevel === lvl
                      ? "bg-primary text-primary-foreground border-primary"
                      : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground"
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          {/* Step 3: Dynamically Recommended Subjects */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                <h2 className="text-sm font-bold text-foreground">
                  3. Recommended Subjects for {experienceLevel} {selectedRole}
                </h2>
                {loadingSubjects && (
                  <span className="inline-flex items-center gap-1 text-xs text-primary">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Personalizing with AI...
                  </span>
                )}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  loadRecommendations(selectedRole, experienceLevel, true)
                }
                disabled={loadingSubjects}
                className="text-xs gap-1"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${loadingSubjects ? "animate-spin" : ""}`}
                />
                Refresh Recommendations
              </Button>
            </div>

            {subjectError && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive">
                <span className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {subjectError}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={loadingSubjects}
                  onClick={() =>
                    loadRecommendations(selectedRole, experienceLevel, true)
                  }
                  className="h-7 text-xs gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  Retry
                </Button>
              </div>
            )}

            {showSkeleton ? (
              <div
                aria-label="Loading recommended subjects"
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3"
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div
                    key={n}
                    className="p-3.5 rounded-xl border border-border/50 space-y-2.5 animate-pulse"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="h-3.5 bg-muted rounded w-2/3" />
                      <div className="h-5 w-5 rounded-full bg-muted" />
                    </div>
                    <div className="h-3 bg-muted rounded w-full" />
                    <div className="h-3 bg-muted rounded w-4/5" />
                    <div className="h-4 bg-muted rounded-full w-16" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {subjects.map((subj) => {
                  const active = selectedSubjects.includes(subj.name);
                  return (
                    <button
                      key={subj.name}
                      type="button"
                      onClick={() => toggleSubject(subj.name)}
                      className={`p-3.5 rounded-xl border text-left transition-all flex flex-col justify-between gap-2 ${
                        active
                          ? "border-primary bg-primary/5"
                          : "border-border/60 hover:border-primary/40"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-bold text-foreground">
                          {subj.name}
                        </p>
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 border ${
                            active
                              ? "bg-primary border-primary text-primary-foreground"
                              : "border-border"
                          }`}
                        >
                          {active && <Check className="w-3 h-3" />}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        {subj.reason}
                      </p>
                      <div>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            subj.priority === "Core"
                              ? "bg-primary/10 text-primary"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {subj.priority}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-border/50">
              <div className="flex gap-2">
                <Input
                  type="text"
                  placeholder="Add custom subject..."
                  value={customSubjectInput}
                  onChange={(e) => setCustomSubjectInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleAddCustomSubject();
                  }}
                  className="h-8 text-xs w-56"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleAddCustomSubject}
                  disabled={!customSubjectInput.trim()}
                  className="gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </Button>
              </div>

              <Button
                onClick={handleStartRoleInterview}
                disabled={subjects.length === 0}
                className="rounded-full bg-gradient-to-r from-primary to-accent hover:opacity-90 text-white font-semibold px-6"
              >
                {(() => {
                  const topicCount =
                    selectedSubjects.length > 0
                      ? selectedSubjects.length
                      : Math.min(3, subjects.length) || 1;
                  const perTopic =
                    experienceLevel === "Senior"
                      ? 5
                      : experienceLevel === "Mid"
                        ? 4
                        : 3;
                  const totalQ = topicCount * perTopic;
                  return `Start ${selectedRole} Interview (${totalQ} questions · ${topicCount} topic${topicCount !== 1 ? "s" : ""}) →`;
                })()}
              </Button>
            </div>
          </div>
        </Card>

        {/* Quick Practice by Domain (preserved existing feature) */}
        <div className="space-y-4">
          <div>
            <h2 className="text-xl font-black text-foreground">
              Quick Practice by Domain
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Or jump straight into a topic-based voice interview
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {INTERVIEW_DOMAINS.map((domain) => {
              const isSelected =
                selectedDomain.toLowerCase() === domain.label.toLowerCase();
              return (
                <Card
                  key={domain.label}
                  className={`p-5 border transition-all flex flex-col justify-between gap-4 ${
                    isSelected
                      ? "border-primary bg-primary/5 ring-1 ring-primary/30 shadow-md"
                      : "border-border/50 hover:border-primary/50 hover:shadow-md"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-11 h-11 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-2xl">
                        {domain.icon}
                      </div>
                      {isSelected && (
                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-primary text-primary-foreground">
                          Selected
                        </span>
                      )}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-foreground">
                        {domain.label}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                        {domain.desc}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant={isSelected ? "default" : "outline"}
                    onClick={() =>
                      router.push(
                        `/interview?domain=${encodeURIComponent(domain.label)}&level=${encodeURIComponent(experienceLevel)}`,
                      )
                    }
                    className={`w-full rounded-full text-xs ${
                      isSelected
                        ? "bg-gradient-to-r from-primary to-accent text-white"
                        : ""
                    }`}
                  >
                    Start {domain.label} →
                  </Button>
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PracticePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="w-10 h-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
        </div>
      }
    >
      <PracticeContent />
    </Suspense>
  );
}
