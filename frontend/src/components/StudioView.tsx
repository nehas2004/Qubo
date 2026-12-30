import { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileCode2,
  Play,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { PRESET_PROBLEMS, SOLVER_CATALOG } from '../data/presets';
import type {
  CompileResponse,
  PresetProblem,
  SolveResponse,
  SolverId,
} from '../types/qubo';

interface StudioViewProps {
  activePresetId: string;
  code: string;
  onSelectPreset: (preset: PresetProblem) => void;
  onChangeCode: (next: string) => void;
  penalty: string;
  onChangePenalty: (v: string) => void;
  reads: string;
  onChangeReads: (v: string) => void;
  maxVars: string;
  onChangeMaxVars: (v: string) => void;
  selectedSolver: SolverId;
  onChangeSolver: (solver: SolverId) => void;
  compiled: CompileResponse | null;
  solveResult: SolveResponse | null;
  isCompiling: boolean;
  isVerifying: boolean;
  isSolving: boolean;
  error: string | null;
  onCompile: () => void;
  onVerify: () => void;
  onSolve: () => void;
}

export function StudioView({
  activePresetId,
  code,
  onSelectPreset,
  onChangeCode,
  penalty,
  onChangePenalty,
  reads,
  onChangeReads,
  maxVars,
  onChangeMaxVars,
  selectedSolver,
  onChangeSolver,
  compiled,
  solveResult,
  isCompiling,
  isVerifying,
  isSolving,
  error,
  onCompile,
  onVerify,
  onSolve,
}: StudioViewProps) {
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [varFilter, setVarFilter] = useState('');
  const [valueFilter, setValueFilter] = useState<'all' | '1' | '0'>('all');
  const [copied, setCopied] = useState(false);

  const lines = useMemo(() => code.split(/\r?\n/), [code]);

  const dslCue = useMemo(() => {
    const hasMax = /\bMAXIMIZE\b/i.test(code);
    const hasMin = /\bMINIMIZE\b/i.test(code);
    const constraintCount = (code.match(/(==|<=|>=)/g) ?? []).length;
    return {
      sense: hasMax ? 'MAXIMIZE' : hasMin ? 'MINIMIZE' : 'UNSPECIFIED',
      constraintCount,
    };
  }, [code]);

  const filteredAssignments = useMemo(() => {
    if (!solveResult) return [];
    return Object.entries(solveResult.assignment)
      .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
      .filter(([name, val]) => {
        if (varFilter && !name.toLowerCase().includes(varFilter.toLowerCase())) {
          return false;
        }
        if (valueFilter === '1' && val !== 1) return false;
        if (valueFilter === '0' && val !== 0) return false;
        return true;
      });
  }, [solveResult, varFilter, valueFilter]);

  const handleCopyJson = async () => {
    if (!solveResult) return;
    await navigator.clipboard.writeText(JSON.stringify(solveResult, null, 2));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadCsv = () => {
    if (!solveResult) return;
    const rows = [
      'variable,value',
      ...Object.entries(solveResult.assignment).map(([k, v]) => `${k},${v}`),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${compiled?.problem_name ?? 'qubo'}_${solveResult.solver_key}_assignment.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const mlRec = compiled?.ml_recommendation;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Collapsible Examples & Parameters Drawer */}
      <aside
        className={`${
          drawerOpen ? 'lg:col-span-3' : 'lg:col-span-1'
        } flex flex-col rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-panel)]`}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-3 py-2.5">
          {drawerOpen ? (
            <div className="flex items-center gap-2">
              <FileCode2 className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.75} />
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Presets &amp; Params
              </span>
            </div>
          ) : (
            <span className="sr-only">Presets</span>
          )}
          <button
            type="button"
            onClick={() => setDrawerOpen((o) => !o)}
            aria-label={drawerOpen ? 'Collapse presets panel' : 'Expand presets panel'}
            className="flex h-6 w-6 items-center justify-center rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            {drawerOpen ? (
              <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            )}
          </button>
        </div>

        {drawerOpen ? (
          <div className="flex flex-1 flex-col justify-between gap-4 p-3">
            <div className="space-y-1.5">
              <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                Built-in .opt Problems
              </div>
              {PRESET_PROBLEMS.map((preset) => {
                const active = preset.id === activePresetId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectPreset(preset)}
                    className={`w-full rounded-[4px] border px-2.5 py-2 text-left transition-colors ${
                      active
                        ? 'border-[var(--accent-indigo)] bg-[var(--accent-indigo)]/10 text-[var(--text-primary)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]/50 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium">{preset.label}</span>
                      <span className="font-mono-tabular text-[10px] text-[var(--text-muted)]">
                        {preset.category}
                      </span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-[var(--text-muted)]">
                      {preset.description}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="space-y-3 border-t border-[var(--border-hairline)] pt-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
                Compiler &amp; Solver Parameters
              </div>

              <label className="block space-y-1">
                <span className="text-[11px] text-[var(--text-secondary)]">
                  Penalty Multiplier P (blank = auto)
                </span>
                <input
                  type="number"
                  step="any"
                  placeholder="Auto"
                  value={penalty}
                  onChange={(e) => onChangePenalty(e.target.value)}
                  className="font-mono-tabular w-full rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-indigo)] focus:outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] text-[var(--text-secondary)]">
                  Shots / Reads (SA, SQA, SBM, QPU)
                </span>
                <input
                  type="number"
                  min={1}
                  max={10000}
                  value={reads}
                  onChange={(e) => onChangeReads(e.target.value)}
                  className="font-mono-tabular w-full rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-indigo)] focus:outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] text-[var(--text-secondary)]">
                  Max Vars (Exhaustive Verification)
                </span>
                <input
                  type="number"
                  min={4}
                  max={24}
                  value={maxVars}
                  onChange={(e) => onChangeMaxVars(e.target.value)}
                  className="font-mono-tabular w-full rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-indigo)] focus:outline-none"
                />
              </label>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 py-4">
            <span className="font-mono-tabular text-[10px] text-[var(--text-muted)] [writing-mode:vertical-rl]">
              PRESETS ({PRESET_PROBLEMS.length})
            </span>
          </div>
        )}
      </aside>

      {/* Center: .opt DSL Editor */}
      <section
        className={`${
          drawerOpen ? 'lg:col-span-5' : 'lg:col-span-7'
        } flex flex-col rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-panel)]`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-3 py-2.5">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              DSL Editor (.opt)
            </span>
            <span className="font-mono-tabular rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]">
              {dslCue.sense}
            </span>
            <span className="font-mono-tabular rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]">
              {dslCue.constraintCount} constraints
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onCompile}
              disabled={isCompiling}
              className="flex items-center gap-1.5 rounded-[4px] border border-[var(--accent-indigo)] bg-[var(--accent-indigo)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-on-primary)] transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              <Wrench className="h-3.5 w-3.5" strokeWidth={1.75} />
              {isCompiling ? 'Compiling...' : 'Compile'}
            </button>
            <button
              type="button"
              onClick={onVerify}
              disabled={isVerifying}
              className="flex items-center gap-1.5 rounded-[4px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface-hover)] disabled:opacity-50"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--status-emerald)]" strokeWidth={1.75} />
              {isVerifying ? 'Verifying...' : 'Verify'}
            </button>
          </div>
        </div>

        {/* Code area with line numbers */}
        <div className="relative flex flex-1 overflow-hidden bg-[var(--bg-canvas)]">
          <div
            aria-hidden="true"
            className="font-mono-tabular select-none border-r border-[var(--border-hairline)] bg-[var(--bg-panel)]/60 px-2.5 py-3 text-right text-xs leading-6 text-[var(--text-muted)]"
          >
            {lines.map((_, idx) => (
              <div key={idx}>{idx + 1}</div>
            ))}
          </div>
          <textarea
            value={code}
            onChange={(e) => onChangeCode(e.target.value)}
            spellCheck={false}
            aria-label="Optimization DSL code editor"
            className="font-mono-tabular min-h-[420px] w-full flex-1 resize-none bg-transparent p-3 text-xs leading-6 text-[var(--text-primary)] focus:outline-none"
          />
        </div>

        {/* Bottom solver runner bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] bg-[var(--bg-panel)] px-3 py-2.5">
          <div className="flex items-center gap-2">
            <label
              htmlFor="solver-select"
              className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]"
            >
              Solver
            </label>
            <select
              id="solver-select"
              value={selectedSolver}
              onChange={(e) => onChangeSolver(e.target.value as SolverId)}
              className="font-mono-tabular rounded-[4px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs text-[var(--text-primary)] focus:border-[var(--accent-indigo)] focus:outline-none"
            >
              <option value="auto">auto (ML Solver Selector)</option>
              {SOLVER_CATALOG.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.id} | {s.label} ({s.category})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onSolve}
            disabled={isSolving}
            className="flex items-center gap-1.5 rounded-[4px] border border-[var(--accent-cyan)] bg-[var(--accent-cyan)]/15 px-3 py-1.5 text-xs font-medium text-[var(--accent-cyan)] transition-colors hover:bg-[var(--accent-cyan)]/25 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
            {isSolving ? 'Running...' : 'Run Solver'}
          </button>
        </div>

        {error && (
          <div className="border-t border-[var(--status-rose)]/40 bg-[var(--status-rose)]/10 px-3 py-2 text-xs text-[var(--status-rose)]">
            {error}
          </div>
        )}
      </section>

      {/* Right Column: ML Selector Card + Execution Result Panel */}
      <div className="flex flex-col gap-4 lg:col-span-4">
        {/* ML Solver Selector Card */}
        <section className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-panel)] p-3.5">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-2.5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--accent-indigo)]" strokeWidth={1.75} />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                ML Solver Selector
              </h2>
            </div>
            {mlRec && (
              <span className="font-mono-tabular rounded-[4px] border border-[var(--accent-indigo)] bg-[var(--accent-indigo)]/15 px-2 py-0.5 text-[11px] font-semibold uppercase text-[var(--accent-indigo)]">
                Recommended: {mlRec.predicted_solver}
              </span>
            )}
          </div>

          {mlRec ? (
            <div className="mt-3 space-y-3">
              <div className="space-y-2">
                {Object.entries(mlRec.confidence)
                  .sort(([, a], [, b]) => b - a)
                  .map(([solverKey, prob]) => {
                    const isTop = solverKey === mlRec.predicted_solver;
                    const isQuantum = solverKey === 'sbm' || solverKey === 'sqa';
                    return (
                      <div key={solverKey} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono-tabular font-medium uppercase text-[var(--text-primary)]">
                            {solverKey}
                          </span>
                          <span className="font-mono-tabular text-[var(--text-secondary)]">
                            {(prob * 100).toFixed(1)}%
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-[2px] bg-[var(--bg-canvas)]">
                          <div
                            className={`h-full ${
                              isTop
                                ? isQuantum
                                  ? 'bg-[var(--accent-cyan)]'
                                  : 'bg-[var(--accent-indigo)]'
                                : 'bg-[var(--text-muted)]/45'
                            }`}
                            style={{ width: `${Math.max(2, prob * 100)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
              </div>

              <div className="border-t border-[var(--border-hairline)] pt-2.5">
                <div className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  Top Driving Features
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {mlRec.top_features.map((feat) => (
                    <div
                      key={feat.name}
                      className="flex items-center justify-between rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-1 text-xs"
                    >
                      <span className="font-mono-tabular text-[11px] text-[var(--text-secondary)]">
                        {feat.name}
                      </span>
                      <span className="font-mono-tabular text-[11px] text-[var(--text-primary)]">
                        {feat.value.toFixed(2)}{' '}
                        <span className="text-[var(--text-muted)]">
                          ({(feat.importance * 100).toFixed(1)}% imp)
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <p className="mt-3 text-xs text-[var(--text-muted)]">
              Compile a problem to compute Set A and Set B features and ML routing confidence.
            </p>
          )}
        </section>

        {/* Execution Result Panel */}
        <section className="flex flex-1 flex-col rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-panel)] p-3.5">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-2.5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Execution Result
            </h2>
            {solveResult && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyJson}
                  className="flex items-center gap-1 rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  {copied ? (
                    <Check className="h-3 w-3 text-[var(--status-emerald)]" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  {copied ? 'Copied' : 'JSON'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="flex items-center gap-1 rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <Download className="h-3 w-3" />
                  CSV
                </button>
              </div>
            )}
          </div>

          {solveResult ? (
            <div className="mt-3 flex flex-1 flex-col gap-3">
              {/* Status & Feasibility badges */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-tabular rounded-[4px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-0.5 text-xs font-medium text-[var(--text-primary)]">
                  {solveResult.solver_name}
                </span>
                <span
                  className={`font-mono-tabular rounded-[4px] border px-2 py-0.5 text-[11px] font-semibold uppercase ${
                    solveResult.is_feasible
                      ? 'border-[var(--status-emerald)]/40 bg-[var(--status-emerald)]/15 text-[var(--status-emerald)]'
                      : 'border-[var(--status-amber)]/40 bg-[var(--status-amber)]/15 text-[var(--status-amber)]'
                  }`}
                >
                  {solveResult.is_feasible
                    ? 'Feasible'
                    : `Infeasible (${solveResult.num_violations} violations)`}
                </span>
                <span className="font-mono-tabular rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]">
                  {solveResult.status}
                </span>
              </div>

              {/* KPI grid */}
              <div className="grid grid-cols-3 gap-2">
                <MetricBox
                  label="Objective"
                  value={
                    solveResult.objective_value !== null
                      ? solveResult.objective_value.toFixed(2)
                      : 'N/A'
                  }
                />
                <MetricBox
                  label="QUBO Energy"
                  value={
                    solveResult.qubo_energy !== null
                      ? solveResult.qubo_energy.toFixed(2)
                      : 'N/A'
                  }
                />
                <MetricBox
                  label="Runtime"
                  value={`${(solveResult.wall_time_sec * 1000).toFixed(2)} ms`}
                />
              </div>

              {/* Assignment filter & table */}
              <div className="flex flex-1 flex-col gap-2">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                    <input
                      type="text"
                      value={varFilter}
                      onChange={(e) => setVarFilter(e.target.value)}
                      placeholder="Filter variables (e.g. x[0])"
                      className="font-mono-tabular w-full rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-1 pl-7 pr-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-indigo)] focus:outline-none"
                    />
                  </div>
                  <div className="flex rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5">
                    {(['all', '1', '0'] as const).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setValueFilter(opt)}
                        className={`font-mono-tabular rounded-[3px] px-2 py-0.5 text-[11px] ${
                          valueFilter === opt
                            ? 'bg-[var(--bg-surface)] font-medium text-[var(--text-primary)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                        }`}
                      >
                        {opt === 'all' ? 'All' : `=${opt}`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="max-h-56 overflow-y-auto rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="sticky top-0 border-b border-[var(--border-hairline)] bg-[var(--bg-panel)] text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                      <tr>
                        <th className="px-2.5 py-1.5 font-medium">Variable</th>
                        <th className="px-2.5 py-1.5 text-right font-medium">Assignment</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-hairline)] font-mono-tabular">
                      {filteredAssignments.map(([name, val]) => (
                        <tr key={name} className="hover:bg-[var(--bg-surface)]/50">
                          <td className="px-2.5 py-1.5 text-[var(--text-secondary)]">{name}</td>
                          <td className="px-2.5 py-1.5 text-right">
                            <span
                              className={`inline-block min-w-[24px] rounded-[3px] px-1.5 py-0.5 text-center text-[11px] font-semibold ${
                                val === 1
                                  ? 'bg-[var(--status-emerald)]/15 text-[var(--status-emerald)]'
                                  : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
                              }`}
                            >
                              {val}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {filteredAssignments.length === 0 && (
                        <tr>
                          <td
                            colSpan={2}
                            className="px-2.5 py-4 text-center text-xs text-[var(--text-muted)]"
                          >
                            No variables match the current filter.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-1 items-center justify-center py-10 text-center text-xs text-[var(--text-muted)]">
              Select a solver and click Run Solver to inspect objective, energy, and variable assignments.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function MetricBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2">
      <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
        {label}
      </div>
      <div className="font-mono-tabular mt-0.5 text-sm font-semibold text-[var(--text-primary)]">
        {value}
      </div>
    </div>
  );
}
