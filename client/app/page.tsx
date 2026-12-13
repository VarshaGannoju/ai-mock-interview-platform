import Image from "next/image";
import Link from "next/link";
import {
  Sparkles,
  ArrowRight,
  BarChart3,
  BrainCircuit,
  MessageSquareText,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const FEATURES = [
  {
    title: "Practice Smart",
    description: "Improve your technical and HR interview skills.",
    icon: BrainCircuit,
  },
  {
    title: "Get AI Feedback",
    description: "Understand your strengths and weaknesses.",
    icon: MessageSquareText,
  },
  {
    title: "Track Progress",
    description: "Monitor your interview preparation journey.",
    icon: TrendingUp,
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Choose Role or Domain",
    description:
      "Select a target job role, pick a domain, or upload your resume for tailored topic recommendations.",
  },
  {
    step: "02",
    title: "Answer by Voice or Text",
    description:
      "Respond naturally using your microphone or keyboard while AI adapts questions to your experience level.",
  },
  {
    step: "03",
    title: "Review Score & Feedback",
    description:
      "Get instant per-question feedback, strengths, improvement areas, and track your growth over time.",
  },
];

const DOMAINS = [
  {
    label: "JavaScript/Node.js",
    icon: "🟨",
    desc: "ES6+, async patterns, and Node runtime",
  },
  { label: "React", icon: "⚛️", desc: "Hooks, state, and rendering lifecycle" },
  { label: "Python", icon: "🐍", desc: "OOP, data structures, and stdlib" },
  { label: "Data Science", icon: "📊", desc: "ML, pandas, and statistics" },
  { label: "DevOps", icon: "⚙️", desc: "CI/CD, Docker, and Kubernetes" },
  {
    label: "System Design",
    icon: "🏗️",
    desc: "Scalability and distributed systems",
  },
  { label: "Database Design", icon: "🗄️", desc: "SQL, NoSQL, and indexing" },
  { label: "General", icon: "🎯", desc: "Behavioural and HR fundamentals" },
];

export default function Home() {
  return (
    <main className="relative flex-1 overflow-x-hidden bg-gradient-to-br from-blue-50 via-white to-sky-50/90 dark:from-slate-950 dark:via-background dark:to-blue-950/20">
      {/* Subtle decorative background glows & abstract shapes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-28 -left-24 h-96 w-96 rounded-full bg-blue-200/45 blur-3xl dark:bg-blue-600/15" />
        <div className="absolute top-1/4 -right-24 h-[28rem] w-[28rem] rounded-full bg-sky-200/40 blur-3xl dark:bg-sky-500/15" />
        <div className="absolute -bottom-24 left-1/3 h-80 w-80 rounded-full bg-indigo-100/50 blur-3xl dark:bg-indigo-600/10" />
        <div
          className="absolute inset-0 opacity-[0.35] dark:opacity-[0.08]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgb(59 130 246 / 0.14) 1px, transparent 0)",
            backgroundSize: "28px 28px",
          }}
        />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20 space-y-16 lg:space-y-20">
        {/* ── Hero Section ── */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Hero Content */}
          <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-100/80 dark:bg-blue-500/15 border border-blue-200/80 dark:border-blue-500/30 text-blue-700 dark:text-blue-300 text-xs font-semibold shadow-xs">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI-Powered Interview Preparation</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[3.25rem] font-black tracking-tight text-slate-900 dark:text-foreground leading-[1.12]">
              Your Journey to{" "}
              <span className="bg-gradient-to-r from-blue-600 via-primary to-sky-500 bg-clip-text text-transparent">
                Interview Success
              </span>{" "}
              Starts Here!
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-muted-foreground leading-relaxed max-w-xl mx-auto lg:mx-0">
              Prepare smarter, practice better, and build the confidence to
              crack your dream job. Let AI guide you at every step of your
              interview preparation.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2">
              <Link href="/practice" className="w-full sm:w-auto">
                <Button
                  size="lg"
                  className="w-full sm:w-auto h-12 px-7 rounded-full bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 text-white font-semibold shadow-lg shadow-blue-500/25 hover:shadow-xl hover:shadow-blue-500/30 hover:-translate-y-0.5 transition-all duration-200 gap-2"
                >
                  <span>Start Practicing</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>

              <Link href="/history" className="w-full sm:w-auto">
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full sm:w-auto h-12 px-7 rounded-full border-blue-200 dark:border-border bg-white/80 dark:bg-card/80 backdrop-blur-sm hover:bg-blue-50/80 dark:hover:bg-muted text-slate-800 dark:text-foreground font-semibold shadow-sm hover:-translate-y-0.5 transition-all duration-200 gap-2"
                >
                  <BarChart3 className="w-4 h-4 text-blue-600 dark:text-primary" />
                  <span>Explore My Sessions</span>
                </Button>
              </Link>
            </div>
          </div>

          {/* Right Side Illustration */}
          <div className="lg:col-span-6 flex justify-center">
            <div className="relative w-full max-w-lg group">
              <div
                aria-hidden="true"
                className="absolute -inset-4 rounded-[2rem] bg-gradient-to-tr from-blue-400/25 via-sky-300/20 to-indigo-300/25 blur-2xl group-hover:opacity-90 transition-opacity duration-500"
              />
              <div className="relative rounded-3xl bg-white/85 dark:bg-card/80 backdrop-blur-xl border border-blue-100/90 dark:border-border/60 p-3 sm:p-4 shadow-2xl shadow-blue-500/10 transition-transform duration-500 group-hover:-translate-y-1">
                <div className="overflow-hidden rounded-2xl bg-gradient-to-b from-blue-50/60 to-white">
                  <Image
                    src="/hero-interview.jpg"
                    alt="Person preparing for an AI-powered mock interview on a laptop with an AI assistant"
                    width={960}
                    height={720}
                    priority
                    className="w-full h-auto object-cover rounded-2xl"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Feature Cards Section ── */}
        <section
          id="features"
          className="scroll-mt-24 grid grid-cols-1 md:grid-cols-3 gap-5"
        >
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="group rounded-2xl bg-white/85 dark:bg-card/80 backdrop-blur-md border border-blue-100/90 dark:border-border/60 p-6 shadow-md shadow-blue-500/5 hover:shadow-xl hover:shadow-blue-500/10 hover:border-blue-300/80 dark:hover:border-primary/40 hover:-translate-y-1 transition-all duration-300"
              >
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-600/10 to-sky-500/15 border border-blue-200/70 dark:border-primary/25 flex items-center justify-center text-blue-600 dark:text-primary mb-4 group-hover:scale-105 transition-transform duration-300">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="text-base font-bold text-slate-900 dark:text-foreground mb-1.5">
                  {feature.title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </section>

        {/* ── How It Works Section ── */}
        <section id="how-it-works" className="scroll-mt-24 space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-primary">
              Simple 3-Step Flow
            </p>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-foreground">
              How It Works
            </h2>
            <p className="text-sm text-slate-600 dark:text-muted-foreground">
              Go from setup to personalized AI interview evaluation in minutes.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {HOW_IT_WORKS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl bg-white/85 dark:bg-card/80 backdrop-blur-md border border-blue-100/90 dark:border-border/60 p-6 shadow-md shadow-blue-500/5 hover:shadow-xl hover:shadow-blue-500/10 hover:border-blue-300/80 dark:hover:border-primary/40 hover:-translate-y-1 transition-all duration-300"
              >
                <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-full bg-blue-100/80 dark:bg-primary/15 text-blue-700 dark:text-primary text-xs font-black mb-4">
                  Step {item.step}
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-foreground mb-1.5">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-muted-foreground leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* ── Domains Section ── */}
        <section id="domains" className="scroll-mt-24 space-y-8 pb-4">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-primary">
              Technical & Behavioural Tracks
            </p>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-foreground">
              Explore Interview Domains
            </h2>
            <p className="text-sm text-slate-600 dark:text-muted-foreground">
              Pick a domain to start practicing role-specific questions with AI
              feedback.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {DOMAINS.map((domain) => (
              <Link
                key={domain.label}
                href={`/practice?domain=${encodeURIComponent(domain.label)}`}
                className="group rounded-2xl bg-white/85 dark:bg-card/80 backdrop-blur-md border border-blue-100/90 dark:border-border/60 p-5 shadow-md shadow-blue-500/5 hover:shadow-xl hover:shadow-blue-500/10 hover:border-blue-300/80 dark:hover:border-primary/40 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-primary/10 border border-blue-100 dark:border-primary/20 flex items-center justify-center text-xl mb-3 group-hover:scale-105 transition-transform duration-300">
                    {domain.icon}
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-foreground">
                    {domain.label}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-muted-foreground mt-1 leading-relaxed">
                    {domain.desc}
                  </p>
                </div>
                <span className="text-xs font-semibold text-blue-600 dark:text-primary inline-flex items-center gap-1">
                  Practice {domain.label}
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
