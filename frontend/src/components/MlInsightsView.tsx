import { useMemo } from 'react';
import type { ModelMetadata } from '../types/qubo';

interface MlInsightsViewProps {
  metadata: ModelMetadata;
}

const HIGHLIGHT_FEATURES = new Set([
  'a_var_quadratic',
  'b_num_slack_vars',
  'b_num_constraints',
]);

export function MlInsightsView({ metadata }: MlInsightsViewProps) {
  const sortedFeatures = useMemo(
    () =>
      Object.entries(metadata.feature_importances).sort(([, a], [, b]) => b - a),
    [metadata],
  );

  const maxImportance = sortedFeatures[0]?.[1] ?? 1;

  return (
    <div className="space-y-4">
      {/* Headline real model metrics */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <InsightKpi
          label="Holdout Test Accuracy"
          value={`${(metadata.test_accuracy * 100).toFixed(2)}%`}
          sub="Evaluated on unseen QUBO instances"
        />
        <InsightKpi
          label="Cross-Validation Accuracy"
          value={`${(metadata.cv_accuracy_mean * 100).toFixed(2)}%`}
          sub={`Std dev +/- ${(metadata.cv_accuracy_std * 100).toFixed(2)}%`}
        />
        <InsightKpi
          label="Routing Target Classes"
          value={metadata.label_names.join(' / ').toUpperCase()}
          sub={`${metadata.label_names.length} solver classes`}
        />
        <InsightKpi
          label="Input Feature Vector"
          value={`${metadata.feature_names.length} Features`}
          sub="9 Set A matrix + 15 Set B DSL/slack"
        />
      </div>

      {/* Feature importance horizontal bar chart */}
      <section className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-panel)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Feature Importance Ranking (models/solver_selector_metadata.json)
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Top three predictors highlighted: a_var_quadratic, b_num_slack_vars, and b_num_constraints.
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)]">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[var(--accent-indigo)]" />
              Top 3 Predictors
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[var(--accent-cyan)]" />
              Set A / Set B Features
            </span>
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          {sortedFeatures.map(([name, importance]) => {
            const isTop = HIGHLIGHT_FEATURES.has(name);
            const widthPct = maxImportance > 0 ? (importance / maxImportance) * 100 : 0;
            const group = name.startsWith('a_') ? 'Set A' : 'Set B';
            return (
              <div
                key={name}
                className="grid grid-cols-12 items-center gap-3 text-xs"
              >
                <div className="col-span-5 flex items-center gap-2 sm:col-span-4">
                  <span className="font-mono-tabular rounded-[3px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
                    {group}
                  </span>
                  <span
                    className={`font-mono-tabular truncate ${
                      isTop
                        ? 'font-semibold text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {name}
                  </span>
                </div>
                <div className="col-span-5 sm:col-span-6">
                  <div className="h-3 w-full rounded-[2px] bg-[var(--bg-canvas)]">
                    <div
                      className={`h-full rounded-[2px] ${
                        isTop ? 'bg-[var(--accent-indigo)]' : 'bg-[var(--accent-cyan)]/70'
                      }`}
                      style={{ width: `${Math.max(1, widthPct)}%` }}
                    />
                  </div>
                </div>
                <div className="font-mono-tabular col-span-2 text-right font-medium text-[var(--text-primary)]">
                  {(importance * 100).toFixed(2)}%
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function InsightKpi({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-panel)] p-3.5">
      <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
        {label}
      </div>
      <div className="font-mono-tabular mt-1 text-xl font-semibold text-[var(--text-primary)]">
        {value}
      </div>
      <div className="mt-1 text-xs text-[var(--text-muted)]">{sub}</div>
    </div>
  );
}
