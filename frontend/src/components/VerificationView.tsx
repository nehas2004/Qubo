import { AlertTriangle, CheckCircle2, RefreshCw, ShieldCheck, XCircle } from 'lucide-react';
import type { VerifyResponse } from '../types/qubo';

interface VerificationViewProps {
  report: VerifyResponse | null;
  isVerifying: boolean;
  onRunVerify: () => void;
}

export function VerificationView({
  report,
  isVerifying,
  onRunVerify,
}: VerificationViewProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-panel)] p-4">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            CP-SAT Ground-Truth Verification
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Validates that the compiled QUBO ground state matches the provable exact CP-SAT optimum and preserves feasibility.
          </p>
        </div>
        <button
          type="button"
          onClick={onRunVerify}
          disabled={isVerifying}
          className="flex items-center gap-1.5 rounded-[4px] border border-[var(--accent-indigo)] bg-[var(--accent-indigo)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-on-primary)] transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isVerifying ? 'animate-spin' : ''}`}
            strokeWidth={1.75}
          />
          {isVerifying ? 'Running Verification...' : 'Run Verification'}
        </button>
      </div>

      {!report ? (
        <div className="flex flex-col items-center justify-center rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-panel)] py-16 text-center">
          <ShieldCheck className="h-7 w-7 text-[var(--text-muted)]" strokeWidth={1.5} />
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            No verification report yet for the active problem.
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Click Run Verification to compare the QUBO energy landscape against OR-Tools CP-SAT.
          </p>
        </div>
      ) : (
        <>
          {/* Validity Banner */}
          <div
            className={`flex flex-wrap items-center justify-between gap-3 rounded-[6px] border p-4 ${
              report.is_valid
                ? 'border-[var(--status-emerald)]/40 bg-[var(--status-emerald)]/10'
                : 'border-[var(--status-rose)]/40 bg-[var(--status-rose)]/10'
            }`}
          >
            <div className="flex items-center gap-3">
              {report.is_valid ? (
                <CheckCircle2 className="h-5 w-5 text-[var(--status-emerald)]" strokeWidth={1.75} />
              ) : (
                <XCircle className="h-5 w-5 text-[var(--status-rose)]" strokeWidth={1.75} />
              )}
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`font-mono-tabular text-xs font-semibold uppercase tracking-wider ${
                      report.is_valid
                        ? 'text-[var(--status-emerald)]'
                        : 'text-[var(--status-rose)]'
                    }`}
                  >
                    {report.is_valid ? 'VERIFICATION PASSED' : 'VERIFICATION FAILED'}
                  </span>
                  <span className="font-mono-tabular rounded-[4px] border border-[var(--border-strong)] bg-[var(--bg-panel)] px-2 py-0.5 text-[11px] text-[var(--text-primary)]">
                    {report.problem_name}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Native CP-SAT status: {report.native_status} | Ground state feasible:{' '}
                  {report.ground_state_feasible ? 'Yes' : 'No'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`font-mono-tabular rounded-[4px] border px-2.5 py-1 text-xs font-medium ${
                  report.exhaustively_verified
                    ? 'border-[var(--accent-cyan)]/40 bg-[var(--accent-cyan)]/10 text-[var(--accent-cyan)]'
                    : 'border-[var(--status-amber)]/40 bg-[var(--status-amber)]/10 text-[var(--status-amber)]'
                }`}
              >
                {report.exhaustively_verified ? 'Exhaustive Scan' : 'Bounded Verification'}
              </span>
              <span className="font-mono-tabular rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-panel)] px-2.5 py-1 text-xs text-[var(--text-secondary)]">
                {(report.wall_time_sec * 1000).toFixed(1)} ms
              </span>
            </div>
          </div>

          {/* Side-by-side comparison cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-panel)] p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Native CP-SAT Ground Truth
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <StatItem
                  label="Optimal Objective"
                  value={
                    report.native_opt_obj !== null ? report.native_opt_obj.toFixed(4) : 'N/A'
                  }
                />
                <StatItem label="Solver Status" value={report.native_status} />
                <StatItem label="Original Variables" value={String(report.num_orig_vars)} />
                <StatItem
                  label="Feasible States"
                  value={report.all_feasible_count.toLocaleString()}
                />
              </div>
            </div>

            <div className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-panel)] p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Compiled QUBO Energy Landscape
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <StatItem
                  label="QUBO Ground Energy"
                  value={
                    report.qubo_ground_energy !== null
                      ? report.qubo_ground_energy.toFixed(4)
                      : 'N/A'
                  }
                />
                <StatItem
                  label="Spectral Gap"
                  value={report.spectral_gap !== null ? report.spectral_gap.toFixed(4) : 'N/A'}
                />
                <StatItem
                  label="Total QUBO Vars"
                  value={`${report.total_qubo_vars} (+${report.num_slack_vars} slack)`}
                />
                <StatItem
                  label="Ground / Infeasible"
                  value={`${report.num_ground_states} / ${report.all_infeasible_count.toLocaleString()}`}
                />
              </div>
            </div>
          </div>

          {/* Diagnostic messages */}
          <div className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-panel)] p-4">
            <div className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Verification Diagnostics
            </div>
            <ul className="space-y-2">
              {report.messages.map((msg, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-secondary)]"
                >
                  {report.is_valid ? (
                    <CheckCircle2
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-emerald)]"
                      strokeWidth={1.75}
                    />
                  ) : (
                    <AlertTriangle
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-amber)]"
                      strokeWidth={1.75}
                    />
                  )}
                  <span className="font-mono-tabular">{msg}</span>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}

function StatItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5">
      <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
        {label}
      </div>
      <div className="font-mono-tabular mt-1 text-sm font-semibold text-[var(--text-primary)]">
        {value}
      </div>
    </div>
  );
}
