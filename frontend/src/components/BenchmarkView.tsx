import { BarChart3, Play, Sparkles } from 'lucide-react';
import { SOLVER_CATALOG } from '../data/presets';
import type { BenchmarkResponse, ConcreteSolverId } from '../types/qubo';

interface BenchmarkViewProps {
  selectedSolvers: ConcreteSolverId[];
  onToggleSolver: (id: ConcreteSolverId) => void;
  benchmark: BenchmarkResponse | null;
  isBenchmarking: boolean;
  onRunBenchmark: () => void;
}

export function BenchmarkView({
  selectedSolvers,
  onToggleSolver,
  benchmark,
  isBenchmarking,
  onRunBenchmark,
}: BenchmarkViewProps) {
  const maxTimeMs = benchmark
    ? Math.max(...benchmark.results.map((r) => r.wall_time_sec * 1000), 1)
    : 1;

  const validObjectives = benchmark
    ? benchmark.results
        .map((r) => r.objective)
        .filter((v): v is number => v !== null && !Number.isNaN(v))
    : [];
  const maxAbsObj = validObjectives.length
    ? Math.max(...validObjectives.map((v) => Math.abs(v)), 1)
    : 1;

  return (
    <div className="space-y-4">
      {/* Solver selector bar */}
      <div className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-panel)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Multi-Solver Benchmark Lab
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Compare classical exact, heuristic, quantum-inspired, and hardware solvers on the active .opt formulation.
            </p>
          </div>
          <button
            type="button"
            onClick={onRunBenchmark}
            disabled={isBenchmarking || selectedSolvers.length === 0}
            className="flex items-center gap-1.5 rounded-[4px] border border-[var(--accent-indigo)] bg-[var(--accent-indigo)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-on-primary)] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
            {isBenchmarking
              ? 'Benchmarking...'
              : `Run Benchmark (${selectedSolvers.length})`}
          </button>
        </div>

        {/* Rectangular solver toggles */}
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--border-hairline)] pt-3">
          {SOLVER_CATALOG.map((solver) => {
            const active = selectedSolvers.includes(solver.id);
            const isAutoPick = benchmark?.auto_recommended === solver.id;
            return (
              <button
                key={solver.id}
                type="button"
                onClick={() => onToggleSolver(solver.id)}
                className={`flex items-center gap-2 rounded-[4px] border px-2.5 py-1.5 text-xs transition-colors ${
                  active
                    ? solver.isQuantum
                      ? 'border-[var(--accent-cyan)] bg-[var(--accent-cyan)]/15 text-[var(--text-primary)]'
                      : 'border-[var(--accent-indigo)] bg-[var(--accent-indigo)]/15 text-[var(--text-primary)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-secondary)]'
                }`}
              >
                <span className="font-mono-tabular font-semibold uppercase">{solver.id}</span>
                <span className="text-[11px] text-[var(--text-secondary)]">{solver.label}</span>
                {solver.requiresHardware && (
                  <span className="font-mono-tabular rounded-[3px] border border-[var(--status-amber)]/40 bg-[var(--status-amber)]/10 px-1 py-0.5 text-[10px] text-[var(--status-amber)]">
                    Queue
                  </span>
                )}
                {isAutoPick && (
                  <span className="flex items-center gap-0.5 rounded-[3px] border border-[var(--accent-indigo)]/50 bg-[var(--accent-indigo)]/20 px-1 py-0.5 text-[10px] font-medium text-[var(--accent-indigo)]">
                    <Sparkles className="h-2.5 w-2.5" />
                    ML Auto
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {!benchmark ? (
        <div className="flex flex-col items-center justify-center rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-panel)] py-16 text-center">
          <BarChart3 className="h-7 w-7 text-[var(--text-muted)]" strokeWidth={1.5} />
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Select two or more solvers and run a benchmark to inspect side-by-side results.
          </p>
        </div>
      ) : (
        <>
          {/* Comparison Table */}
          <div className="overflow-x-auto rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-panel)]">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/50 text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                <tr>
                  <th className="px-3.5 py-2.5 font-medium">Solver</th>
                  <th className="px-3.5 py-2.5 font-medium">Category</th>
                  <th className="px-3.5 py-2.5 font-medium">Status</th>
                  <th className="px-3.5 py-2.5 font-medium">Feasibility</th>
                  <th className="px-3.5 py-2.5 text-right font-medium">Objective</th>
                  <th className="px-3.5 py-2.5 text-right font-medium">QUBO Energy</th>
                  <th className="px-3.5 py-2.5 text-right font-medium">Wall Time (ms)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {benchmark.results.map((row) => {
                  const isQuantum =
                    row.category === 'Quantum-Inspired' || row.category === 'Quantum Hardware';
                  const isAuto = row.solver_key === benchmark.auto_recommended;
                  return (
                    <tr key={row.solver_key} className="hover:bg-[var(--bg-surface)]/40">
                      <td className="px-3.5 py-2.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-tabular font-semibold uppercase text-[var(--text-primary)]">
                            {row.solver_key}
                          </span>
                          <span className="text-[var(--text-secondary)]">{row.solver}</span>
                          {isAuto && (
                            <span className="font-mono-tabular rounded-[3px] border border-[var(--accent-indigo)]/50 bg-[var(--accent-indigo)]/15 px-1.5 py-0.5 text-[10px] text-[var(--accent-indigo)]">
                              ML Auto
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5">
                        <span
                          className={`font-mono-tabular rounded-[3px] border px-1.5 py-0.5 text-[10px] ${
                            isQuantum
                              ? 'border-[var(--accent-cyan)]/40 bg-[var(--accent-cyan)]/10 text-[var(--accent-cyan)]'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {row.category}
                        </span>
                      </td>
                      <td className="font-mono-tabular px-3.5 py-2.5 text-[var(--text-secondary)]">
                        {row.status}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <span
                          className={`font-mono-tabular rounded-[3px] border px-1.5 py-0.5 text-[10px] font-medium ${
                            row.is_feasible
                              ? 'border-[var(--status-emerald)]/40 bg-[var(--status-emerald)]/15 text-[var(--status-emerald)]'
                              : 'border-[var(--status-amber)]/40 bg-[var(--status-amber)]/15 text-[var(--status-amber)]'
                          }`}
                        >
                          {row.is_feasible ? 'Feasible' : `Violations: ${row.violations}`}
                        </span>
                      </td>
                      <td className="font-mono-tabular px-3.5 py-2.5 text-right text-[var(--text-primary)]">
                        {row.objective !== null ? row.objective.toFixed(4) : 'N/A'}
                      </td>
                      <td className="font-mono-tabular px-3.5 py-2.5 text-right text-[var(--text-secondary)]">
                        {row.qubo_energy !== null ? row.qubo_energy.toFixed(4) : 'N/A'}
                      </td>
                      <td className="font-mono-tabular px-3.5 py-2.5 text-right font-medium text-[var(--text-primary)]">
                        {(row.wall_time_sec * 1000).toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Paired Charts */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Runtime Comparison */}
            <div className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-panel)] p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Wall-Clock Execution Time (ms)
                </h3>
                <span className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
                  Lower is faster
                </span>
              </div>
              <div className="space-y-3">
                {benchmark.results.map((row) => {
                  const ms = row.wall_time_sec * 1000;
                  const pct = Math.max(4, (ms / maxTimeMs) * 100);
                  const isQuantum =
                    row.category === 'Quantum-Inspired' || row.category === 'Quantum Hardware';
                  return (
                    <div key={row.solver_key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono-tabular font-medium uppercase text-[var(--text-primary)]">
                          {row.solver_key}
                        </span>
                        <span className="font-mono-tabular text-[var(--text-secondary)]">
                          {ms.toFixed(2)} ms
                        </span>
                      </div>
                      <div className="h-3 w-full rounded-[2px] bg-[var(--bg-canvas)]">
                        <div
                          className={`h-full rounded-[2px] ${
                            isQuantum ? 'bg-[var(--accent-cyan)]' : 'bg-[var(--accent-indigo)]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Objective & Energy Comparison */}
            <div className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-panel)] p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Objective Magnitude &amp; Feasibility
                </h3>
                <span className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
                  Emerald = feasible | Amber = violation
                </span>
              </div>
              <div className="space-y-3">
                {benchmark.results.map((row) => {
                  const obj = row.objective ?? 0;
                  const pct = Math.max(4, (Math.abs(obj) / maxAbsObj) * 100);
                  return (
                    <div key={row.solver_key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono-tabular font-medium uppercase text-[var(--text-primary)]">
                          {row.solver_key}
                        </span>
                        <span className="font-mono-tabular text-[var(--text-secondary)]">
                          obj {row.objective !== null ? row.objective.toFixed(2) : 'N/A'} | E{' '}
                          {row.qubo_energy !== null ? row.qubo_energy.toFixed(2) : 'N/A'}
                        </span>
                      </div>
                      <div className="h-3 w-full rounded-[2px] bg-[var(--bg-canvas)]">
                        <div
                          className={`h-full rounded-[2px] ${
                            row.is_feasible
                              ? 'bg-[var(--status-emerald)]'
                              : 'bg-[var(--status-amber)]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
