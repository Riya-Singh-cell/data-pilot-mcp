import {
  Activity,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Database,
  Layers,
  ShieldCheck,
  Sparkles,
  TerminalSquare,
  Workflow,
} from 'lucide-react';

export type OverviewTarget =
  | 'Datasets'
  | 'Analytics'
  | 'Data Quality'
  | 'SQL Workspace'
  | 'AI Analyst'
  | 'MCP Tools';

interface OverviewPageProps {
  onNavigate: (destination: OverviewTarget) => void;
  onOpenAnalyst: () => void;
  datasetCount: number;
  apiConnected: boolean;
}

const CAPABILITIES: Array<{
  title: string;
  description: string;
  icon: typeof Database;
  target: OverviewTarget;
  cta: string;
  accent: string;
}> = [
  {
    title: 'Dataset Management',
    description:
      'Upload CSV datasets, inspect schemas, explore records, edit data, and perform transformations.',
    icon: Database,
    target: 'Datasets',
    cta: 'Open Datasets',
    accent: 'from-cyan-400/20 to-sky-500/10 text-cyan-300 border-cyan-400/25',
  },
  {
    title: 'Intelligent Analytics',
    description:
      'Generate business metrics, explore trends, identify patterns, and visualize meaningful insights from your datasets.',
    icon: BarChart3,
    target: 'Analytics',
    cta: 'Open Analytics',
    accent: 'from-sky-400/20 to-blue-500/10 text-sky-300 border-sky-400/25',
  },
  {
    title: 'AI Data Analyst',
    description:
      'Interact with your datasets using natural language and receive intelligent, evidence-based analytical insights.',
    icon: Sparkles,
    target: 'AI Analyst',
    cta: 'Launch AI Analyst',
    accent: 'from-blue-400/20 to-indigo-500/10 text-blue-300 border-blue-400/25',
  },
  {
    title: 'MCP-Powered Tools',
    description:
      'Leverage Model Context Protocol integration to access analytical tools for dataset inspection, SQL execution, transformations, and intelligent analysis.',
    icon: Workflow,
    target: 'MCP Tools',
    cta: 'Explore MCP Tools',
    accent: 'from-teal-400/20 to-cyan-500/10 text-teal-300 border-teal-400/25',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Ingest & Prepare',
    detail: 'Normalize CSV headers, infer types, and edit or transform data inside isolated working copies.',
    icon: Layers,
  },
  {
    step: '02',
    title: 'Audit Data Quality',
    detail: 'Detect missing cells, duplicate rows, invalid dates, type mismatches, and statistical outliers.',
    icon: ShieldCheck,
  },
  {
    step: '03',
    title: 'Query & Visualize',
    detail: 'Build schema-aware charts in Analytics Studio or run safe, read-only SQLite queries.',
    icon: TerminalSquare,
  },
  {
    step: '04',
    title: 'Evidence-Grounded AI',
    detail: 'Route natural-language questions through 11 registered DataPilot MCP tools for verified answers.',
    icon: CheckCircle2,
  },
];

const WORKSPACE_MODULES: Array<{
  title: string;
  subtitle: string;
  description: string;
  icon: typeof Activity;
  target: OverviewTarget;
  cta: string;
}> = [
  {
    title: 'Data Quality Diagnostics',
    subtitle: 'Reproducible validation & outlier screening',
    description:
      'Inspect column-level completeness, type consistency, date parsing checks, and exportable quality reports before making decisions.',
    icon: Activity,
    target: 'Data Quality',
    cta: 'Open Data Quality',
  },
  {
    title: 'Read-Only SQL Workspace',
    subtitle: 'Authorizer-enforced SQLite exploration',
    description:
      'Query the active dataset table with approved analytical functions, automatic query history, and one-click CSV result exports.',
    icon: TerminalSquare,
    target: 'SQL Workspace',
    cta: 'Open SQL Workspace',
  },
];

export function GradientHarborLogo({ size = 40 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="gh-bg" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop stopColor="#22D3EE" />
          <stop offset="0.55" stopColor="#38BDF8" />
          <stop offset="1" stopColor="#2563EB" />
        </linearGradient>
        <linearGradient id="gh-beam" x1="12" y1="10" x2="29" y2="29" gradientUnits="userSpaceOnUse">
          <stop stopColor="#07101B" stopOpacity="0.95" />
          <stop offset="1" stopColor="#081326" stopOpacity="0.88" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="36" height="36" rx="10" fill="url(#gh-bg)" />
      <rect
        x="2.5"
        y="2.5"
        width="35"
        height="35"
        rx="9.5"
        stroke="white"
        strokeOpacity="0.24"
      />
      <rect x="10.5" y="20" width="4.2" height="9" rx="1.5" fill="url(#gh-beam)" />
      <rect x="17.9" y="14.5" width="4.2" height="14.5" rx="1.5" fill="url(#gh-beam)" />
      <rect x="25.3" y="10" width="4.2" height="19" rx="1.5" fill="url(#gh-beam)" />
      <path
        d="M8.5 29.5C12.5 26.8 16.5 26.8 20 28.5C23.5 30.2 27.5 30.2 31.5 27.5"
        stroke="#ECFEFF"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function OverviewPage({
  onNavigate,
  onOpenAnalyst,
  datasetCount,
  apiConnected,
}: OverviewPageProps) {
  const handleCapabilityClick = (target: OverviewTarget) => {
    if (target === 'AI Analyst') {
      onOpenAnalyst();
      return;
    }
    onNavigate(target);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-10 pb-8">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#0e1729] via-[#0b111f] to-[#080c15] p-6 sm:p-8 lg:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl"
        />

        <div className="relative grid gap-8 lg:grid-cols-[1.25fr_0.95fr] lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/[0.08] px-3 py-1 text-[11px] font-medium text-cyan-300">
              <Sparkles size={12} />
              <span>AI-Powered Business Intelligence · DataPilot MCP</span>
            </div>

            <div className="mt-5 flex items-center gap-3.5">
              <GradientHarborLogo size={46} />
              <div>
                <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                  Gradient<span className="bg-gradient-to-r from-cyan-300 to-blue-400 bg-clip-text text-transparent">Harbor</span>
                </h1>
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                  Business Intelligence &amp; DataPilot MCP
                </p>
              </div>
            </div>

            <p className="mt-5 text-lg font-medium tracking-tight text-sky-100 sm:text-xl">
              Turn Raw Data Into Intelligent Decisions.
            </p>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300/90">
              GradientHarbor is an AI-powered Business Intelligence platform that enables users to
              upload, explore, transform, analyze, and understand datasets through intelligent
              analytics, automated data quality assessment, SQL execution, and AI-driven insights.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('Datasets')}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400 px-4 py-2.5 text-xs font-semibold text-[#06111d] shadow-[0_10px_28px_-10px_rgba(34,211,238,0.6)] transition hover:from-cyan-300 hover:to-sky-300"
              >
                <Database size={15} />
                <span>Explore Datasets</span>
                <ArrowRight size={14} />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('Analytics')}
                className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.03] px-4 py-2.5 text-xs font-medium text-slate-200 transition hover:border-cyan-400/40 hover:bg-cyan-400/[0.06] hover:text-white"
              >
                <BarChart3 size={15} className="text-cyan-300" />
                <span>Open Analytics</span>
              </button>

              <button
                type="button"
                onClick={onOpenAnalyst}
                className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/25 bg-cyan-400/[0.06] px-4 py-2.5 text-xs font-medium text-cyan-200 transition hover:border-cyan-300/50 hover:bg-cyan-400/[0.12]"
              >
                <Sparkles size={14} />
                <span>Ask AI Analyst</span>
              </button>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/[0.07] pt-4 text-xs text-slate-400">
              <span className="inline-flex items-center gap-2">
                <span
                  className={`h-2 w-2 rounded-full ${apiConnected ? 'bg-emerald-400' : 'bg-amber-400'}`}
                />
                {apiConnected
                  ? `${datasetCount} workspace dataset${datasetCount === 1 ? '' : 's'} ready`
                  : 'Workspace ready — start API to inspect live datasets'}
              </span>
              <span className="text-slate-600">•</span>
              <span>11 MCP Analytical Tools</span>
              <span className="text-slate-600">•</span>
              <span>Read-Only SQLite &amp; Reversible Edits</span>
            </div>
          </div>

          {/* Structured Problem-to-Solution Workflow Summary */}
          <div className="rounded-xl border border-white/[0.08] bg-[#090e1a]/90 p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                  Platform Workflow
                </p>
                <h2 className="mt-0.5 text-sm font-medium text-white">
                  From Raw CSVs to Verified Insights
                </h2>
              </div>
              <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-1 text-[10px] font-medium text-slate-400">
                4 Stages
              </span>
            </div>

            <div className="space-y-3">
              {WORKFLOW_STEPS.map(({ step, title, detail, icon: Icon }) => (
                <div
                  key={step}
                  className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 transition hover:border-cyan-400/20 hover:bg-white/[0.04]"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-cyan-400/20 bg-cyan-400/10 text-cyan-300">
                    <Icon size={15} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] text-cyan-400/80">{step}</span>
                      <h3 className="text-xs font-semibold text-white">{title}</h3>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Product Capabilities Section */}
      <section aria-labelledby="capabilities-heading">
        <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
              Product Capabilities
            </p>
            <h2
              id="capabilities-heading"
              className="mt-1 text-xl font-semibold tracking-tight text-white sm:text-2xl"
            >
              Everything You Need to Understand Your Data
            </h2>
          </div>
          <p className="max-w-md text-xs leading-5 text-slate-400">
            Select any workspace capability below to begin preparing, analyzing, or querying your datasets.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {CAPABILITIES.map(({ title, description, icon: Icon, target, cta, accent }) => (
            <button
              key={title}
              type="button"
              onClick={() => handleCapabilityClick(target)}
              className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0e1421] p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-400/35 hover:bg-[#11192b] hover:shadow-[0_14px_32px_-16px_rgba(34,211,238,0.28)]"
            >
              <div>
                <div
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border bg-gradient-to-br ${accent} transition-transform duration-200 group-hover:scale-105`}
                >
                  <Icon size={20} />
                </div>
                <h3 className="mt-4 text-base font-semibold tracking-tight text-white">
                  {title}
                </h3>
                <p className="mt-2 text-xs leading-5 text-slate-400">{description}</p>
              </div>

              <div className="mt-5 flex items-center gap-1.5 text-xs font-medium text-cyan-300 transition-colors group-hover:text-cyan-200">
                <span>{cta}</span>
                <ArrowRight
                  size={13}
                  className="transition-transform duration-200 group-hover:translate-x-0.5"
                />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Dedicated Analytical Workspaces */}
      <section aria-labelledby="workspaces-heading" className="grid gap-4 lg:grid-cols-2">
        <h2 id="workspaces-heading" className="sr-only">
          Additional analytical workspaces
        </h2>
        {WORKSPACE_MODULES.map(({ title, subtitle, description, icon: Icon, target, cta }) => (
          <div
            key={title}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#0e1421] p-5 transition hover:border-white/[0.15] sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-400/20 bg-sky-400/10 text-sky-300">
                <Icon size={18} />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">{title}</h3>
                <p className="text-[11px] font-medium text-sky-300/80">{subtitle}</p>
                <p className="mt-1.5 text-xs leading-5 text-slate-400">{description}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(target)}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-400/40 hover:bg-cyan-400/[0.06] hover:text-white"
            >
              <span>{cta}</span>
              <ArrowRight size={13} />
            </button>
          </div>
        ))}
      </section>
    </div>
  );
}
