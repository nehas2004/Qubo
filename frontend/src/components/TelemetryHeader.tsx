import { Cpu, Moon, Sun } from 'lucide-react';
import type { BackendMode } from '../services/quboApi';
import type { CompileResponse } from '../types/qubo';

interface TelemetryHeaderProps {
  activeFilename: string;
  compiled: CompileResponse | null;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  backendMode: BackendMode;
  onRefreshHealth: () => void;
}

export function TelemetryHeader({
  activeFilename,
  compiled,
  theme,
  onToggleTheme,
  backendMode,
  onRefreshHealth,
}: TelemetryHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-panel)] px-4 py-2.5">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
        {/* Brand & active file */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-[4px] border border-[var(--border-strong)] bg-[var(--bg-surface)]">
              <Cpu className="h-4 w-4 text-[var(--accent-indigo)]" strokeWidth={1.75} />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
                Qubo
              </span>
              <span className="hidden text-xs text-[var(--text-muted)] sm:inline">
                Verified QUBO Compiler &amp; Solver Workbench
              </span>
            </div>
          </div>

          <div className="h-4 w-px bg-[var(--border-hairline)]" />

          <div className="flex items-center gap-1.5 rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1">
            <span className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
              File
            </span>
            <span className="font-mono-tabular text-xs font-medium text-[var(--text-primary)]">
              {activeFilename}
            </span>
          </div>
        </div>

        {/* Live compile telemetry */}
        <div className="flex flex-wrap items-center gap-2">
          {compiled ? (
            <div className="hidden items-center gap-1.5 xl:flex">
              <TelemetryCell label="Orig" value={String(compiled.num_orig_vars)} />
              <TelemetryCell label="Slack" value={String(compiled.num_slack_vars)} />
              <TelemetryCell
                label="Matrix"
                value={`${compiled.total_vars}x${compiled.total_vars}`}
              />
              <TelemetryCell label="P" value={compiled.penalty_multiplier.toFixed(1)} />
              <TelemetryCell label="Offset" value={compiled.constant_offset.toFixed(1)} />
            </div>
          ) : (
            <span className="hidden text-xs text-[var(--text-muted)] xl:inline">
              Not compiled
            </span>
          )}

          <div className="hidden h-4 w-px bg-[var(--border-hairline)] xl:block" />

          {/* Backend mode indicator */}
          <button
            type="button"
            onClick={onRefreshHealth}
            title="Check Python API bridge at /api/health"
            className="flex items-center gap-2 rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <span
              className={`h-2 w-2 rounded-[2px] ${
                backendMode === 'live'
                  ? 'bg-[var(--status-emerald)]'
                  : 'bg-[var(--status-amber)]'
              }`}
            />
            <span className="font-mono-tabular text-[11px]">
              {backendMode === 'live' ? 'API: Live' : 'Engine: Local Demo'}
            </span>
          </button>

          {/* Theme toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle color theme"
            className="flex h-7 w-7 items-center justify-center rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            {theme === 'dark' ? (
              <Sun className="h-3.5 w-3.5" strokeWidth={1.75} />
            ) : (
              <Moon className="h-3.5 w-3.5" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}

function TelemetryCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-1.5 rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-1">
      <span className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
        {label}
      </span>
      <span className="font-mono-tabular text-xs font-medium text-[var(--text-primary)]">
        {value}
      </span>
    </div>
  );
}
