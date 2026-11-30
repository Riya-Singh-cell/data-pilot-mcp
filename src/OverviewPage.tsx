import { BarChart3, Database, ShieldCheck, Sparkles } from 'lucide-react';

const WORKFLOW = [
  {
    step: '01',
    title: 'Ingest & Prepare',
    description:
      'Upload CSVs, normalize headers, infer types, inspect rows, and stage reversible edits.',
    icon: Database,
  },
  {
    step: '02',
    title: 'Audit Data Quality',
    description:
      'Profile missing values, duplicates, types, invalid dates, and statistical outliers.',
    icon: ShieldCheck,
  },
  {
    step: '03',
    title: 'Query & Visualize',
    description:
      'Build interactive charts, query safely with read-only SQL, and export results.',
    icon: BarChart3,
  },
  {
    step: '04',
    title: 'Evidence-Grounded AI',
    description:
      'Ask natural-language questions and receive answers grounded in MCP evidence.',
    icon: Sparkles,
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
      <rect x="2" y="2" width="36" height="36" rx="8" fill="#746b58" />
      <rect x="10" y="21" width="4" height="9" rx="1" fill="#fffdf8" />
      <rect x="18" y="15" width="4" height="15" rx="1" fill="#fffdf8" />
      <rect x="26" y="10" width="4" height="20" rx="1" fill="#fffdf8" />
      <path d="M8 30C12 27 16 27 20 29C24 31 28 31 32 28" stroke="#e8e2d6" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export default function OverviewPage({
  onNavigate,
}: {
  onNavigate: (target: 'Ingest & Prepare' | 'Evidence-Grounded AI') => void;
}) {
  return (
    <div className="overview-page mx-auto max-w-[1400px] space-y-10">
      <section className="overview-hero">
        <div className="overview-hero-copy">
          <p className="overview-kicker">Business intelligence &amp; data analytics</p>
          <h1 className="overview-heading">GradientHarbor</h1>
          <p className="overview-lede">
            Turn prepared data into clear, evidence-backed decisions.
          </p>
          <p className="overview-description">
            GradientHarbor takes your data from CSV ingestion and quality checks to interactive
            charts, read-only SQL, and AI analysis grounded in your dataset.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <button type="button" className="overview-button overview-button-primary" onClick={() => onNavigate('Ingest & Prepare')}>
              Explore your data
            </button>
            <button type="button" className="overview-button overview-button-secondary" onClick={() => onNavigate('Evidence-Grounded AI')}>
              Open AI analyst
            </button>
          </div>
        </div>
      </section>

      <section id="workflow" className="overview-panel overview-flow">
        <div className="mb-4 border-b border-white/[0.06] pb-3">
          <h2 className="text-sm font-semibold text-white">How the project works</h2>
          <p className="mt-1 text-[11px] text-slate-500">
            Four stages, from raw data to evidence-backed insight.
          </p>
        </div>
        <ol className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {WORKFLOW.map(({ step, title, description, icon: Icon }) => (
            <li key={step} className="overview-flow-step">
              <span className="overview-flow-icon">
                <Icon size={16} />
              </span>
              <div className="min-w-0">
                <p className="font-mono text-[10px] text-slate-500">{step}</p>
                <h3 className="mt-0.5 text-xs font-semibold text-slate-200">{title}</h3>
                <p className="mt-1 text-xs leading-5 text-slate-400">{description}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
