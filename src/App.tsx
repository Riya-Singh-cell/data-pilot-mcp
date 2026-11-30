import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BarChart3, Check, CircleHelp, Database, Download, LayoutDashboard,
  LoaderCircle, Play, RefreshCw, Send, Settings2,
  ShieldCheck, Sparkles, Table2, Upload,
} from 'lucide-react';
import { api, type ChatResponse, type Dataset, type DatasetDetail, type MetricResponse, type QualityReport, type QueryHistoryEntry, type QueryResult } from './api';
import AnalyticsStudio from './AnalyticsStudio';
import DatasetEditor from './DatasetEditor';
import OverviewPage, { GradientHarborLogo } from './OverviewPage';

type View = 'Overview' | 'Datasets' | 'Analytics' | 'Data Quality' | 'MCP Tools' | 'Settings';
type NavigationLabel = 'Overview' | 'Ingest & Prepare' | 'Audit Data Quality' | 'Query & Visualize' | 'Evidence-Grounded AI';
type NavigationTarget = NavigationLabel | View | 'AI Analyst' | 'SQL Workspace';
type ChatItem = { role: 'user' | 'assistant'; text: string; evidence?: ChatResponse };
const NAV: Array<{ label: NavigationLabel; icon: typeof LayoutDashboard }> = [
  { label: 'Overview', icon: LayoutDashboard },
  { label: 'Ingest & Prepare', icon: Database },
  { label: 'Audit Data Quality', icon: ShieldCheck },
  { label: 'Query & Visualize', icon: BarChart3 },
  { label: 'Evidence-Grounded AI', icon: Sparkles },
];
const METRIC_WINDOW_DAYS = 30;
const MCP_TOOLS: Array<{ name: string; category: string; params: string; description: string }> = [
  { name: 'list_datasets', category: 'Catalog', params: 'None', description: 'List available datasets and their dimensions.' },
  { name: 'inspect_dataset', category: 'Catalog', params: 'dataset_id', description: 'Inspect a dataset schema, inferred types, and up to five sample rows.' },
  { name: 'profile_data', category: 'Profiling', params: 'dataset_id', description: 'Review missingness, distinct values, and numeric summary statistics.' },
  { name: 'run_readonly_sql', category: 'SQL', params: 'dataset_id, query', description: 'Run a restricted read-only SELECT query capped at 1,000 rows.' },
  { name: 'detect_anomalies', category: 'Quality', params: 'dataset_id', description: 'Screen non-identifier numeric measures using a 3-sigma z-score threshold.' },
  { name: 'compare_periods', category: 'Analytics', params: 'dataset_id, days', description: 'Compare supported business metrics across two equal-length periods.' },
  { name: 'get_business_metrics', category: 'Analytics', params: 'dataset_id, days', description: 'Calculate supported revenue, customer, order, and basket metrics.' },
  { name: 'search_dataset', category: 'Exploration', params: 'dataset_id, term', description: 'Case-insensitively search dataset values and return up to 100 matching rows.' },
  { name: 'get_data_quality_report', category: 'Quality', params: 'dataset_id', description: 'Assess missing values, duplicates, types, invalid dates, and outliers.' },
  { name: 'recommend_visualizations', category: 'Visualization', params: 'dataset_id', description: 'Recommend charts supported by the selected dataset schema.' },
  { name: 'aggregate_dataset', category: 'Visualization', params: 'dataset_id, config', description: 'Validate, filter, and aggregate data for a chart configuration.' },
];
function App() {
  const [view, setView] = useState<View>('Overview');
  const [section, setSection] = useState<NavigationLabel>('Overview');
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [datasetId, setDatasetId] = useState('');
  const [datasetRevision, setDatasetRevision] = useState(0);
  const [detail, setDetail] = useState<DatasetDetail | null>(null);
  const [metrics, setMetrics] = useState<MetricResponse | null>(null);
  const [quality, setQuality] = useState<QualityReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [chat, setChat] = useState<ChatItem[]>([]);
  const [chatBusy, setChatBusy] = useState(false);
  const [sql, setSql] = useState('');
  const [queryMode, setQueryMode] = useState<'visualizations' | 'sql'>('visualizations');
  const [sqlResult, setSqlResult] = useState<QueryResult | null>(null);
  const [sqlBusy, setSqlBusy] = useState(false);
  const [sqlError, setSqlError] = useState('');
  const [history, setHistory] = useState<QueryHistoryEntry[]>([]);

  const activeDataset = datasets.find((dataset) => dataset.id === datasetId);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 2800);
  };

  const loadDatasets = useCallback(async (chooseFirst = false) => {
    setError('');
    try {
      const result = await api.datasets();
      setDatasets(result);
      if (chooseFirst && result.length) setDatasetId(result[0].id);
      if (datasetId && !result.some((dataset) => dataset.id === datasetId)) {
        setDatasetId(result[0]?.id ?? '');
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not connect to the analytics API.');
    }
  }, [datasetId]);

  const refresh = useCallback(async () => {
    if (!datasetId) {
      await loadDatasets(true);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [nextDatasets, nextMetrics, nextDetail, nextQuality] = await Promise.all([
        api.datasets(),
        api.metrics(datasetId, METRIC_WINDOW_DAYS),
        api.detail(datasetId),
        api.quality(datasetId),
      ]);
      setDatasets(nextDatasets);
      setMetrics(nextMetrics);
      setDetail(nextDetail);
      setQuality(nextQuality);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Refresh failed.');
    } finally {
      setLoading(false);
    }
  }, [datasetId, loadDatasets]);

  useEffect(() => {
    void api.datasets().then((result) => {
      setDatasets(result);
      if (result.length) setDatasetId((current) => current || result[0].id);
    }).catch((reason: unknown) => {
      setError(reason instanceof Error ? reason.message : 'Could not connect to the analytics API.');
    });
  }, []);

  useEffect(() => {
    if (!datasetId) return;
    void refresh();
  }, [datasetId, datasetRevision, refresh]);

  useEffect(() => {
    if (datasetId) {
      setSql(`SELECT * FROM dataset_${datasetId.replace(/-/g, '')} LIMIT 20;`);
      setSqlResult(null);
      setSqlError('');
      void api.sqlHistory(datasetId).then((entries) => {
        setHistory(entries);
      }).catch((reason: unknown) => {
        setSqlError(reason instanceof Error ? reason.message : 'Could not load SQL history.');
      });
    }
  }, [datasetId]);

  const uploadFile = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const uploaded = await api.upload(file);
      const next = await api.datasets();
      setDatasets(next);
      setDatasetId(uploaded.id);
      setView('Datasets');
      setSection('Ingest & Prepare');
      showToast(`Imported ${uploaded.name}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const runSql = async () => {
    if (!datasetId) return;
    setSqlBusy(true);
    setSqlError('');
    try {
      const result = await api.execute(datasetId, sql);
      setSqlResult(result);
      const entries = await api.sqlHistory(datasetId);
      setHistory(entries);
    } catch (reason) {
      setSqlResult(null);
      setSqlError(reason instanceof Error ? reason.message : 'Query failed.');
    } finally {
      setSqlBusy(false);
    }
  };

  const sendChat = async () => {
    const message = chatInput.trim();
    if (!message || !datasetId || chatBusy) return;
    setChat((items) => [...items, { role: 'user', text: message }]);
    setChatInput('');
    setChatBusy(true);
    try {
      const response = await api.ask(datasetId, message);
      setChat((items) => [...items, { role: 'assistant', text: response.answer, evidence: response }]);
    } catch (reason) {
      setChat((items) => [...items, { role: 'assistant', text: `Analysis failed: ${reason instanceof Error ? reason.message : 'unknown error'}` }]);
    } finally {
      setChatBusy(false);
    }
  };

  const exportMetrics = () => {
    if (!datasetId) return;
    const params = new URLSearchParams({ dataset_id: datasetId, days: String(METRIC_WINDOW_DAYS) });
    window.location.assign(`/api/exports/metrics?${params}`);
  };

  const openAnalyst = () => {
    setView('Overview');
    setSection('Evidence-Grounded AI');
  };

  const navigate = (destination: NavigationTarget) => {
    if (destination === 'AI Analyst' || destination === 'Evidence-Grounded AI') {
      openAnalyst();
      return;
    }
    if (destination === 'Overview') {
      setView('Overview');
      setSection('Overview');
      return;
    }
    if (destination === 'Ingest & Prepare' || destination === 'Datasets') {
      setView('Datasets');
      setSection('Ingest & Prepare');
      return;
    }
    if (destination === 'Audit Data Quality' || destination === 'Data Quality') {
      setView('Data Quality');
      setSection('Audit Data Quality');
      return;
    }
    if (destination === 'Query & Visualize' || destination === 'Analytics') {
      setView('Analytics');
      setQueryMode('visualizations');
      setSection('Query & Visualize');
      return;
    }
    if (destination === 'SQL Workspace') {
      setView('Analytics');
      setQueryMode('sql');
      setSection('Query & Visualize');
      return;
    }
    setView(destination);
  };

  const sectionDescriptions: Record<NavigationLabel, string> = {
    Overview: '',
    'Ingest & Prepare': 'Upload, explore, edit, and transform isolated dataset versions.',
    'Audit Data Quality': 'Review completeness, duplicates, type and date validation, and statistical outliers.',
    'Query & Visualize': 'Build interactive charts or run safe, read-only SQLite queries.',
    'Evidence-Grounded AI': 'Ask natural-language questions and get answers grounded in DataPilot MCP tools.',
  };
  const pageTitle = view === 'MCP Tools' ? 'MCP tool catalog' : view === 'Settings' ? 'Workspace settings' : section;

  return (
    <div className="workspace-shell min-h-screen text-slate-200 selection:bg-cyan-400/25">
      <div className="flex min-h-screen">
        <aside className="workspace-sidebar hidden w-60 shrink-0 flex-col border-r px-3 py-4 md:flex">
          <button type="button" onClick={() => navigate('Overview')} aria-label="GradientHarbor Overview" className="mb-6 flex items-center gap-3 rounded-lg px-2 py-1.5 text-left">
            <GradientHarborLogo size={32} />
            <span className="min-w-0"><span className="block text-sm font-semibold text-white">GradientHarbor</span><span className="block text-[10px] text-slate-500">Analytics workspace</span></span>
          </button>
          <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">Workspace</p>
          <nav className="flex flex-1 flex-col gap-1" aria-label="Primary navigation">
            {NAV.map(({ label, icon }) => <SideNavItem key={label} icon={icon} label={label} active={section === label} onClick={() => navigate(label)} />)}
          </nav>
          <div className="mt-4 border-t border-white/[0.07] pt-3">
            <div className="mb-2 flex items-center gap-2 px-2 text-[10px] text-slate-500"><span className={`h-1.5 w-1.5 rounded-full ${error ? 'bg-rose-400' : 'bg-emerald-400'}`} />{error ? 'API unavailable' : 'API connected'}</div>
            <button type="button" onClick={() => showToast('Choose a workspace section or open Workspace settings.')} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-xs text-slate-400 hover:bg-white/[0.04] hover:text-slate-200"><CircleHelp size={15} />Help</button>
            <button type="button" onClick={() => navigate('MCP Tools')} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-xs text-slate-400 hover:bg-white/[0.04] hover:text-slate-200"><Sparkles size={15} />MCP tool catalog</button>
            <button type="button" onClick={() => navigate('Settings')} className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-xs text-slate-400 hover:bg-white/[0.04] hover:text-slate-200"><Settings2 size={15} />Workspace settings</button>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          {section !== 'Evidence-Grounded AI' && <nav className="flex gap-1.5 overflow-x-auto border-b border-white/[0.07] px-3 py-2 md:hidden" aria-label="Mobile navigation">{NAV.map(({ label }) => <button key={label} onClick={() => navigate(label)} className={`shrink-0 rounded-md px-2.5 py-1.5 text-[11px] ${section === label ? 'bg-cyan-400/10 text-cyan-300' : 'text-slate-400'}`}>{label}</button>)}</nav>}

          <div className="flex">
            <section className={`min-w-0 flex-1 ${section === 'Evidence-Grounded AI' ? 'p-0' : 'px-4 py-5 md:px-6 md:py-6'}`}>
              {pageTitle !== 'Overview' && section !== 'Evidence-Grounded AI' && (
                <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                  <div>
                    <p className="mb-1 text-[10px] font-medium uppercase tracking-[0.12em] text-cyan-300">{pageTitle}</p>
                    <h1 className="text-xl font-semibold tracking-tight text-white">{pageTitle}</h1>
                    <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-400">{sectionDescriptions[section]}</p>
                  </div>
                </div>
              )}
              {error && section !== 'Overview' && <div role="alert" className="mb-4 flex items-start justify-between gap-3 rounded-lg border border-rose-400/20 bg-rose-400/[0.05] p-3 text-xs text-rose-200"><div><strong>Analytics service unavailable</strong><p className="mt-1 text-rose-200/75">{error}. Start the API using the README instructions, then refresh.</p></div><button onClick={() => void refresh()} aria-label="Retry"><RefreshCw size={14} /></button></div>}
              {!error && loading && !metrics && <div className="mb-4 flex items-center gap-2 text-xs text-slate-400"><LoaderCircle className="animate-spin" size={15} />Loading dataset analytics…</div>}
              {section === 'Overview' && view === 'Overview' && <OverviewPage onNavigate={navigate} />}
              {section === 'Evidence-Grounded AI' && <AIAnalystWorkspace datasetName={activeDataset?.name} chat={chat} busy={chatBusy} input={chatInput} onInput={setChatInput} onPrompt={setChatInput} onSubmit={() => void sendChat()} disabled={!datasetId} />}
              {!error && !datasets.length && section === 'Ingest & Prepare' && <EmptyState onUpload={uploadFile} uploading={uploading} />}
              {!!datasets.length && section === 'Ingest & Prepare' && view === 'Datasets' && <DatasetView datasets={datasets} activeId={datasetId} detail={detail} onSelect={setDatasetId} onUpload={uploadFile} uploading={uploading} onToast={showToast} onDatasetVersion={(dataset, activate) => {
                void api.datasets().then(setDatasets).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Could not refresh the dataset catalog.'));
                if (activate) {
                  if (datasetId === dataset.id) setDatasetRevision((revision) => revision + 1);
                  setDatasetId(dataset.id);
                }
              }} />}
              {!!datasets.length && section === 'Audit Data Quality' && view === 'Data Quality' && <QualityView quality={quality} datasetId={datasetId} />}
              {!!datasets.length && section === 'Query & Visualize' && view === 'Analytics' && <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 border-b border-white/[0.07]" aria-label="Query and visualization tools">
                  <div className="flex gap-2">
                  <button type="button" onClick={() => setQueryMode('visualizations')} aria-pressed={queryMode === 'visualizations'} className={`border-b-2 px-3 py-2 text-xs ${queryMode === 'visualizations' ? 'border-cyan-400 text-cyan-300' : 'border-transparent text-slate-500 hover:text-slate-300'}`}>Visualizations</button>
                  <button type="button" onClick={() => setQueryMode('sql')} aria-pressed={queryMode === 'sql'} className={`border-b-2 px-3 py-2 text-xs ${queryMode === 'sql' ? 'border-cyan-400 text-cyan-300' : 'border-transparent text-slate-500 hover:text-slate-300'}`}>SQL queries</button>
                  </div>
                  {metrics && <button type="button" onClick={exportMetrics} className="inline-flex items-center gap-1.5 pb-2 text-[11px] text-slate-400 hover:text-cyan-300"><Download size={13} />Export metrics</button>}
                </div>
                {queryMode === 'visualizations'
                  ? <AnalyticsStudio datasets={datasets} datasetId={datasetId} onDatasetChange={setDatasetId} onToast={showToast} />
                  : <SQLView detail={detail} query={sql} setQuery={setSql} onRun={() => void runSql()} busy={sqlBusy} result={sqlResult} error={sqlError} history={history} onHistory={(entry) => setSql(entry.query)} />}
              </div>}
              {view === 'MCP Tools' && <MCPToolsView onNavigate={navigate} onOpenAnalyst={openAnalyst} />}
              {view === 'Settings' && <SettingsView />}
              {!datasets.length && !error && ['Audit Data Quality', 'Query & Visualize'].includes(section) && <EmptyMessage text="Select or upload a dataset to use this workspace." />}
            </section>
          </div>
        </main>
      </div>
      {toast && <div role="status" className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-md border border-emerald-400/20 bg-[#111827] px-4 py-3 text-xs font-medium text-emerald-200 shadow-xl"><Check size={14} />{toast}</div>}
    </div>
  );
}

type IconType = typeof LayoutDashboard;
function SideNavItem({ icon: Icon, label, active, onClick }: { icon: IconType; label: string; active: boolean; onClick: () => void }) {
  return <button type="button" onClick={onClick} aria-current={active ? 'page' : undefined} className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-xs transition ${active ? 'bg-cyan-400/[0.09] font-medium text-cyan-200' : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-200'}`}><Icon size={15} className={active ? 'text-cyan-300' : 'text-slate-500'} /><span>{label}</span></button>;
}

function Panel({ title, eyebrow, action, children }: { title: string; eyebrow: string; action?: React.ReactNode; children: React.ReactNode }) {
  return <div className="rounded-lg border border-white/[0.08] bg-[#111827] p-4"><div className="flex items-start justify-between"><div><h2 className="text-sm font-medium text-white">{title}</h2><p className="mt-1 text-[10px] text-slate-500">{eyebrow}</p></div>{action}</div>{children}</div>;
}

function MCPToolsView({
  onNavigate,
  onOpenAnalyst,
}: {
  onNavigate: (destination: NavigationTarget) => void;
  onOpenAnalyst: () => void;
}) {
  return (
    <div className="space-y-5">
      <Panel
        title="DataPilot MCP Server"
        eyebrow="Model Context Protocol · FastMCP over stdio · 11 registered analytical tools"
        action={
          <button
            type="button"
            onClick={onOpenAnalyst}
            className="flex items-center gap-1.5 rounded-lg bg-sky-400 px-3 py-2 text-xs font-semibold text-[#07101b] transition hover:bg-sky-300"
          >
            <Sparkles size={13} />
            <span>Open AI Analyst</span>
          </button>
        }
      >
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Snapshot label="Registered tools" value="11 tools" />
          <Snapshot label="Resource catalog" value="datapilot://datasets" />
          <Snapshot label="Prompt template" value="business_summary" />
        </div>
        <p className="mt-4 text-xs leading-5 text-slate-400">
          When you query the AI Analyst or Analytics Assistant, the backend invokes a registered{' '}
          <code className="text-sky-300">FastMCP</code> tool over stdio and returns structured dataset evidence.
          External MCP clients can connect directly via <code className="text-sky-300">python -m backend.mcp_server</code>.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate('SQL Workspace')}
            className="rounded-lg border border-white/[0.1] bg-white/[0.03] px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-400/40 hover:text-white"
          >
            Open SQL Workspace
          </button>
          <button
            type="button"
            onClick={() => onNavigate('Analytics')}
            className="rounded-lg border border-white/[0.1] bg-white/[0.03] px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-400/40 hover:text-white"
          >
            Open Analytics Studio
          </button>
        </div>
      </Panel>

      <Panel title="Registered Analytical Tools" eyebrow="Validated schemas backed by SQLite & Python analytics">
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {MCP_TOOLS.map((tool) => (
            <div
              key={tool.name}
              className="flex flex-col justify-between rounded-xl border border-white/[0.07] bg-white/[0.02] p-4 transition hover:border-cyan-400/30 hover:bg-white/[0.04]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <code className="text-xs font-semibold text-cyan-300">{tool.name}</code>
                  <span className="rounded-full border border-sky-400/20 bg-sky-400/10 px-2 py-0.5 text-[10px] font-medium text-sky-300">
                    {tool.category}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-5 text-slate-300">{tool.description}</p>
              </div>
              <p className="mt-3 border-t border-white/[0.06] pt-2 font-mono text-[10px] text-slate-500">
                Args: {tool.params}
              </p>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function Snapshot({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg bg-white/[0.03] p-3"><p className="text-[10px] text-slate-500">{label}</p><p className="mt-1 text-sm font-medium text-white">{value}</p></div>;
}

function DatasetView({
  datasets, activeId, detail, onSelect, onUpload, uploading, onToast, onDatasetVersion,
}: {
  datasets: Dataset[];
  activeId: string;
  detail: DatasetDetail | null;
  onSelect: (value: string) => void;
  onUpload: (file?: File) => void;
  uploading: boolean;
  onToast: (message: string) => void;
  onDatasetVersion: (dataset: Dataset, activate: boolean) => void;
}) {
  const [offset, setOffset] = useState(0);
  const [search, setSearch] = useState('');
  const [records, setRecords] = useState<{ total: number; columns: string[]; rows: Array<Record<string, unknown>>; limit: number } | null>(null);
  const [recordsBusy, setRecordsBusy] = useState(false);
  const [recordsError, setRecordsError] = useState('');
  const [editorDataset, setEditorDataset] = useState<Dataset | null>(null);
  const [editorBusy, setEditorBusy] = useState(false);
  const [editorError, setEditorError] = useState('');
  useEffect(() => {
    if (!activeId) return;
    let alive = true;
    setRecordsBusy(true);
    api.records(activeId, offset, 50, search).then((result) => {
      if (alive) {
        setRecords(result);
        setRecordsError('');
      }
    }).catch((reason: unknown) => {
      if (alive) setRecordsError(reason instanceof Error ? reason.message : 'Could not load dataset records.');
    }).finally(() => { if (alive) setRecordsBusy(false); });
    return () => { alive = false; };
  }, [activeId, offset, search]);
  const openEditor = useCallback(async (dataset: Dataset) => {
    setEditorBusy(true);
    setEditorError('');
    try {
      const workingCopy = await api.createEditorWorkingCopy(dataset.id);
      onDatasetVersion(workingCopy, true);
      setEditorDataset(workingCopy);
    } catch (reason) {
      setEditorError(reason instanceof Error ? reason.message : 'Could not create the editor working copy.');
    } finally {
      setEditorBusy(false);
    }
  }, [onDatasetVersion]);
  return <div className="space-y-5">
    <Panel title="Your datasets" eyebrow={`${datasets.length} imported dataset${datasets.length === 1 ? '' : 's'}`} action={<label className="flex cursor-pointer items-center gap-2 rounded-lg bg-sky-400 px-3 py-2 text-xs font-semibold text-[#07101b]"><Upload size={13} />{uploading ? 'Uploading…' : 'Upload CSV'}<input type="file" accept=".csv,text/csv" className="sr-only" disabled={uploading} onChange={(event) => onUpload(event.target.files?.[0])} /></label>}>
      <div className="mt-4 space-y-2">{datasets.map((dataset) => <div key={dataset.id} className={`flex items-center gap-3 rounded-lg border p-3 transition ${dataset.id === activeId ? 'border-sky-400/30 bg-sky-400/[0.06]' : 'border-white/[0.06]'}`}>
        <button onClick={() => { onSelect(dataset.id); setOffset(0); }} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <div className="rounded-lg bg-sky-400/10 p-2 text-sky-300"><Table2 size={16} /></div>
          <div className="min-w-0 flex-1"><p className="truncate text-xs font-medium text-white">{dataset.name}</p><p className="mt-1 text-[10px] text-slate-500">{dataset.row_count.toLocaleString()} rows · {dataset.column_count} columns · imported {new Date(dataset.uploaded_at).toLocaleDateString()}</p></div>
          {dataset.role && <span className="rounded-full bg-violet-400/10 px-2 py-1 text-[10px] text-violet-300">{dataset.role === 'working_copy' ? 'Working copy' : 'Saved copy'}</span>}
          <span className="rounded-full bg-emerald-400/10 px-2 py-1 text-[10px] text-emerald-300">{dataset.status}</span>
        </button>
        <button onClick={() => void openEditor(dataset)} disabled={editorBusy} className="flex shrink-0 items-center gap-1.5 rounded-lg border border-sky-400/20 px-3 py-2 text-[10px] font-medium text-sky-300 hover:bg-sky-400/[0.06] disabled:opacity-50">{editorBusy ? <LoaderCircle size={13} className="animate-spin" /> : <Table2 size={13} />}{editorBusy ? 'Opening…' : 'Edit Dataset'}</button>
      </div>)}</div>
      {editorError && <p role="alert" className="mt-3 text-xs text-rose-300">{editorError}</p>}
    </Panel>
    {detail && <><Panel title="Schema" eyebrow={`${detail.shape.rows.toLocaleString()} rows × ${detail.shape.columns} columns`}><div className="mt-4 overflow-x-auto"><table className="w-full text-left text-xs"><thead className="text-[10px] uppercase text-slate-500"><tr><th className="pb-2">Column</th><th className="pb-2">Inferred type</th></tr></thead><tbody>{detail.columns.map((column) => <tr key={column.name} className="border-t border-white/[0.06]"><td className="py-2 font-medium text-slate-200">{column.name}</td><td className="py-2 text-slate-500">{column.type}</td></tr>)}</tbody></table></div></Panel>
      <Panel title="Dataset records" eyebrow={records ? `${records.total.toLocaleString()} matching rows` : 'Search and page through the source data'} action={<input value={search} onChange={(event) => { setSearch(event.target.value); setOffset(0); }} placeholder="Search records…" aria-label="Search dataset records" className="w-40 rounded-lg border border-white/10 bg-[#111624] px-3 py-2 text-[10px] text-white" />}>
        {recordsError && <p role="alert" className="my-3 text-xs text-rose-300">{recordsError}</p>}
        {recordsBusy ? <div className="py-8 text-center text-xs text-slate-500">Loading records…</div> : records ? <><DataTable rows={records.rows} columns={records.columns} /><div className="mt-3 flex items-center justify-between text-[10px] text-slate-500"><span>{records.total ? `${offset + 1}–${Math.min(offset + records.rows.length, records.total)} of ${records.total}` : 'No matching records'}</span><div className="flex gap-2"><button onClick={() => setOffset((value) => Math.max(0, value - 50))} disabled={offset === 0} className="rounded border border-white/10 px-2 py-1 disabled:opacity-30">Previous</button><button onClick={() => setOffset((value) => value + 50)} disabled={offset + 50 >= records.total} className="rounded border border-white/10 px-2 py-1 disabled:opacity-30">Next</button></div></div></> : <EmptyMessage text="No data loaded." />}
      </Panel></>}
    {editorDataset && <DatasetEditor dataset={editorDataset} onClose={() => setEditorDataset(null)} onSaved={(updated) => onDatasetVersion(updated, updated.role === 'working_copy')} onToast={onToast} />}
  </div>;
}

function SQLView({ detail, query, setQuery, onRun, busy, result, error, history, onHistory }: { detail: DatasetDetail | null; query: string; setQuery: (value: string) => void; onRun: () => void; busy: boolean; result: QueryResult | null; error: string; history: QueryHistoryEntry[]; onHistory: (value: QueryHistoryEntry) => void }) {
  return <div className="grid gap-4 xl:grid-cols-[280px_1fr]"><Panel title="Schema explorer" eyebrow={detail?.dataset.name ?? 'Selected dataset'}><div className="mt-4 space-y-2">{detail?.columns.map((column) => <div key={column.name} className="flex justify-between gap-3 rounded bg-white/[0.03] px-3 py-2 text-xs"><span className="text-slate-200">{column.name}</span><span className="text-slate-500">{column.type}</span></div>)}</div>{history.length > 0 && <><p className="mb-2 mt-6 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Recent queries</p>{history.map((item, index) => <button key={`${item.executed_at}-${index}`} onClick={() => onHistory(item)} className="mb-2 block w-full truncate rounded bg-white/[0.03] px-2 py-2 text-left font-mono text-[10px] text-slate-400 hover:text-cyan-300" title={`${item.row_count} rows · ${item.duration_ms} ms`}>{item.query}</button>)}</>}</Panel><div className="space-y-4"><Panel title="SQL workspace" eyebrow="One SELECT statement · read-only · 1,000 row maximum"><textarea aria-label="SQL query" value={query} onChange={(event) => setQuery(event.target.value)} spellCheck={false} className="mt-4 min-h-44 w-full resize-y rounded-md border border-white/[0.08] bg-[#090d16] p-4 font-mono text-xs leading-6 text-cyan-100 outline-none focus:border-cyan-400/50" /><div className="mt-3 flex flex-wrap items-center justify-between gap-3"><p className="text-[10px] text-slate-500">Dataset table: <code className="font-mono text-cyan-300">dataset_&lt;internal_id&gt;</code></p><button onClick={onRun} disabled={busy} className="flex items-center gap-2 rounded-md bg-cyan-400 px-4 py-2 text-xs font-semibold text-[#07101b] disabled:opacity-50"><Play size={13} fill="currentColor" />{busy ? 'Running…' : 'Run query'}</button></div>{error && <p role="alert" className="rounded-lg border border-rose-400/20 bg-rose-400/[0.05] p-3 text-xs text-rose-200">{error}</p>}</Panel>{result && <Panel title="Query results" eyebrow={`${result.row_count} rows · ${result.duration_ms} ms · read-only`} action={<button onClick={() => downloadCsv(result.rows, result.columns, 'query-results.csv')} className="flex items-center gap-1 text-xs text-cyan-300"><Download size={13} />CSV</button>}><DataTable rows={result.rows} columns={result.columns} /></Panel>}</div></div>;
}

function AIAnalystWorkspace({
  datasetName,
  chat,
  busy,
  input,
  onInput,
  onPrompt,
  onSubmit,
  disabled,
}: {
  datasetName?: string;
  chat: ChatItem[];
  busy: boolean;
  input: string;
  onInput: (value: string) => void;
  onPrompt: (prompt: string) => void;
  onSubmit: () => void;
  disabled: boolean;
}) {
  const prompts = ['Summarize the dataset', 'Check for data quality issues', 'Compare recent business metrics'];
  const messagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesRef.current?.scrollTo({ top: messagesRef.current.scrollHeight, behavior: 'smooth' });
  }, [chat, busy]);

  return (
    <div className="ai-chat-page flex min-h-screen flex-col items-center px-4">
      <header className="w-full max-w-3xl border-b border-[#e3dfd5] py-3">
        <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#665d49]">Evidence-Grounded AI</p>
        <p className="mt-1 text-[11px] text-[#625e54]">{datasetName ? `Dataset: ${datasetName}` : 'Select a dataset in Ingest & Prepare before asking a question.'}</p>
      </header>
      <div ref={messagesRef} className="w-full max-w-3xl flex-1 overflow-y-auto py-6">
        {!chat.length ? (
          <div className="flex min-h-[55vh] flex-col items-center justify-center text-center">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-full border border-[#d7d2c7] bg-[#eeeae1] text-[#665d49]"><Sparkles size={18} /></div>
            <h1 className="text-xl font-semibold tracking-tight text-[#27271f]">What would you like to know?</h1>
            <p className="mt-2 max-w-lg text-xs leading-5 text-[#625e54]">Ask questions about metrics, trends, data quality, or your dataset structure. Responses are based on evidence from DataPilot MCP tools.</p>
            <div className="mt-6 grid w-full gap-2 sm:grid-cols-3">
              {prompts.map((prompt) => <button type="button" key={prompt} onClick={() => onPrompt(prompt)} className="rounded-lg border border-[#e3dfd5] bg-[#fffdf9] px-3 py-3 text-left text-[11px] text-[#45443d] hover:border-[#bdb6a8] hover:bg-[#f5f2eb]">{prompt}</button>)}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {chat.map((item, index) => <article key={`${index}-${item.role}`} className={`flex gap-3 ${item.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {item.role === 'assistant' && <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#d7d2c7] bg-[#eeeae1] text-[#665d49]"><Sparkles size={13} /></span>}
              <div className={`max-w-[88%] text-sm leading-6 ${item.role === 'user' ? 'rounded-2xl border border-[#d7d2c7] bg-[#eeeae1] px-4 py-3 text-[#27271f]' : 'min-w-0 flex-1 text-[#27271f]'}`}>
                {item.role === 'user' && <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-[#625e54]">You</p>}
                <p className="whitespace-pre-wrap">{item.text}</p>
                {item.evidence && <details className="mt-3 rounded-lg border border-[#e3dfd5] bg-[#fffdf9] p-3 text-[11px] text-[#45443d]"><summary className="cursor-pointer font-medium text-[#665d49]">Evidence: {item.evidence.provider} · {item.evidence.tool}</summary><pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap font-mono text-[10px] leading-5 text-[#27271f]">{JSON.stringify(item.evidence.evidence, null, 2)}</pre><p className="mt-2 text-[#625e54]">{item.evidence.limitations}</p></details>}
              </div>
            </article>)}
            {busy && <p className="pl-10 text-xs text-[#625e54]">Analyzing dataset evidence…</p>}
          </div>
        )}
      </div>
      <form onSubmit={(event) => { event.preventDefault(); onSubmit(); }} className="w-full max-w-3xl pb-2">
        <div className="flex items-end gap-2 rounded-2xl border border-[#d7d2c7] bg-[#fffdf9] px-4 py-3 shadow-sm shadow-black/5 focus-within:border-[#746b58]">
          <textarea
            value={input}
            onChange={(event) => onInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
            rows={1}
            placeholder={disabled ? 'Select a dataset in Ingest & Prepare first' : 'Ask a question about your data…'}
            aria-label="Ask the AI Analyst"
            className="max-h-40 min-h-8 flex-1 resize-y bg-transparent py-1 text-sm leading-6 text-[#27271f] outline-none placeholder:text-[#625e54]"
          />
          <button type="submit" disabled={disabled || busy || !input.trim()} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#27271f] text-[#fffdf9] transition hover:bg-[#45443d] disabled:cursor-not-allowed disabled:opacity-40" aria-label="Send question"><Send size={15} /></button>
        </div>
        <p className="py-2 text-center text-[10px] text-[#625e54]">AI responses can be imperfect. Verify results against the displayed evidence.</p>
      </form>
      <div className="h-2" />
    </div>
  );
}

function QualityView({ quality, datasetId }: { quality: QualityReport | null; datasetId: string }) {
  return <div className="space-y-4"><Panel title="Data quality report" eyebrow={quality?.calculation ?? 'Reproducible data validation and statistical warnings'} action={<button onClick={() => window.location.assign(`/api/exports/quality?dataset_id=${encodeURIComponent(datasetId)}`)} disabled={!quality} className="flex items-center gap-1 text-xs text-sky-300 disabled:opacity-40"><Download size={13} />Export report</button>}>{quality ? <><div className="mt-5 grid gap-3 sm:grid-cols-3"><Snapshot label="Quality score" value={quality.score === null ? 'N/A' : `${quality.score}%`} /><Snapshot label="Missing cells" value={quality.missing_values.toLocaleString()} /><Snapshot label="Duplicate rows" value={quality.duplicate_count.toLocaleString()} /></div><p className="mt-4 text-[10px] leading-5 text-slate-500">{quality.calculation} The score uses missingness and exact duplicates; type/date checks are validations and outliers are statistical warnings.</p></> : <EmptyMessage text="Quality report is loading or unavailable." />}</Panel>{quality && <Panel title="Column checks" eyebrow="Observed values; no source data is modified"><div className="mt-3 overflow-x-auto"><table className="w-full text-left text-xs"><thead className="text-[10px] uppercase text-slate-500"><tr><th className="py-2">Column</th><th>Type</th><th>Missing</th><th>Type flags</th><th>Invalid dates</th><th>Distinct</th><th>Mean (numeric)</th></tr></thead><tbody>{quality.columns.map((column) => <tr key={column.name} className="border-t border-white/[0.06]"><td className="py-3 font-medium text-white">{column.name}</td><td className="text-slate-400">{column.type}</td><td className={column.missing ? 'text-amber-300' : 'text-emerald-300'}>{column.missing} ({column.missing_percent}%)</td><td className={column.type_inconsistencies ? 'text-amber-300' : 'text-slate-400'}>{column.type_inconsistencies}</td><td className={column.invalid_dates ? 'text-amber-300' : 'text-slate-400'}>{column.invalid_dates}</td><td className="text-slate-400">{column.unique}</td><td className="text-slate-400">{column.statistics.mean ?? '—'}</td></tr>)}</tbody></table></div></Panel>}{quality && <Panel title={`Detected issues (${quality.issues.length})`} eyebrow="Objective checks and statistical warnings"><div className="mt-3 space-y-2">{quality.issues.length ? quality.issues.map((issue, index) => <div key={`${issue.type}-${issue.column}-${index}`} className="rounded-lg border border-amber-400/15 bg-amber-400/[0.04] p-3"><div className="flex justify-between gap-3"><p className="text-xs font-medium text-slate-200">{issue.description}</p><span className="text-[10px] uppercase text-amber-300">{issue.severity}</span></div><p className="mt-1 text-[10px] text-slate-500">{issue.recommendation}</p></div>) : <p className="py-5 text-center text-xs text-emerald-300">No quality checks produced findings.</p>}</div></Panel>}</div>;
}

function SettingsView() {
  return <Panel title="Workspace configuration" eyebrow="Local demo mode"><div className="mt-4 space-y-3 text-xs leading-5 text-slate-400"><p>Datasets are stored in the local SQLite database configured by <code className="text-sky-300">DATAPILOT_DB_PATH</code>. This demo does not implement user accounts or dataset ownership.</p><p>The Evidence-Grounded AI analyst uses Groq for MCP tool selection and evidence-based answers. Configure the Groq API key and model in the backend environment; it does not fall back to rule-based answers.</p><p>Configure allowed browser origins with <code className="text-sky-300">DATAPILOT_CORS_ORIGINS</code>. Keep this local service behind an authenticated gateway before deployment.</p><p>CSV import is limited to 10 MB. XLSX import is not enabled.</p></div></Panel>;
}

function EmptyState({ onUpload, uploading }: { onUpload: (file?: File) => void; uploading: boolean }) {
  return <div className="rounded-2xl border border-dashed border-white/10 bg-[#0e1421] px-6 py-16 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-sky-400/10 text-sky-300"><Database size={22} /></div><h2 className="mt-4 text-lg font-medium text-white">No dataset available</h2><p className="mx-auto mt-2 max-w-md text-sm text-slate-500">When the API starts, it seeds a sample sales dataset. You can also upload a UTF-8 CSV to begin analysis.</p><label className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-sky-400 px-4 py-2.5 text-xs font-semibold text-[#07101b]"><Upload size={14} />{uploading ? 'Uploading…' : 'Upload CSV'}<input type="file" accept=".csv,text/csv" className="sr-only" onChange={(event) => onUpload(event.target.files?.[0])} /></label></div>;
}

function EmptyMessage({ text }: { text: string }) {
  return <p className="py-8 text-center text-xs text-slate-500">{text}</p>;
}

function DataTable({ rows, columns }: { rows: Array<Record<string, unknown>>; columns?: string[] }) {
  if (!rows.length) return <EmptyMessage text="No rows to display." />;
  const names = columns ?? Object.keys(rows[0]);
  return <div className="mt-4 max-h-[420px] overflow-auto"><table className="w-full min-w-max text-left text-xs"><thead className="sticky top-0 bg-[#101725] text-[10px] uppercase text-slate-500"><tr>{names.map((name) => <th key={name} className="px-3 py-2">{name}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={index} className="border-t border-white/[0.06]">{names.map((name) => <td key={name} className="max-w-64 truncate px-3 py-2 text-slate-300">{row[name] === null || row[name] === undefined ? <span className="text-slate-600">NULL</span> : String(row[name])}</td>)}</tr>)}</tbody></table></div>;
}

function downloadCsv(rows: Array<Record<string, unknown>>, columns: string[], filename: string) {
  const escape = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const csv = [columns.map(escape).join(','), ...rows.map((row) => columns.map((column) => escape(row[column])).join(','))].join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export default App;
