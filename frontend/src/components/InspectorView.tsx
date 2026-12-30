import { useMemo, useState } from 'react';
import { Grid3X3, Network, Search, ZoomIn, ZoomOut } from 'lucide-react';
import type { CompileResponse } from '../types/qubo';

interface InspectorViewProps {
  compiled: CompileResponse | null;
  onCompile: () => void;
}

export function InspectorView({ compiled, onCompile }: InspectorViewProps) {
  const [visualMode, setVisualMode] = useState<'heatmap' | 'graph'>('heatmap');
  const [cellSize, setCellSize] = useState<number>(28);
  const [hoveredCell, setHoveredCell] = useState<{ i: number; j: number; val: number } | null>(
    null,
  );
  const [featureQuery, setFeatureQuery] = useState('');

  const maxAbsWeight = useMemo(() => {
    if (!compiled) return 1;
    let m = 0;
    for (const row of compiled.matrix) {
      for (const v of row) {
        m = Math.max(m, Math.abs(v));
      }
    }
    return m || 1;
  }, [compiled]);

  const setAEntries = useMemo(() => {
    if (!compiled) return [];
    return Object.entries(compiled.set_a).filter(([k]) =>
      k.toLowerCase().includes(featureQuery.toLowerCase()),
    );
  }, [compiled, featureQuery]);

  const setBEntries = useMemo(() => {
    if (!compiled) return [];
    return Object.entries(compiled.set_b).filter(([k]) =>
      k.toLowerCase().includes(featureQuery.toLowerCase()),
    );
  }, [compiled, featureQuery]);

  const graphData = useMemo(() => {
    if (!compiled) return { nodes: [], edges: [] };
    const n = compiled.total_vars;
    const cx = 220;
    const cy = 190;
    const r = Math.min(150, Math.max(95, n * 8));
    const nodes = Array.from({ length: n }, (_, i) => {
      const angle = (2 * Math.PI * i) / n - Math.PI / 2;
      return {
        idx: i,
        label: compiled.variable_names[i] ?? `v${i}`,
        isSlack: i >= compiled.num_orig_vars,
        x: cx + r * Math.cos(angle),
        y: cy + r * Math.sin(angle),
        diag: compiled.matrix[i]?.[i] ?? 0,
      };
    });
    const edges: Array<{ from: number; to: number; weight: number }> = [];
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const w = compiled.matrix[i]?.[j] ?? 0;
        if (Math.abs(w) > 1e-12) {
          edges.push({ from: i, to: j, weight: w });
        }
      }
    }
    return { nodes, edges };
  }, [compiled]);

  if (!compiled) {
    return (
      <div className="flex flex-col items-center justify-center rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-panel)] py-16 text-center">
        <p className="text-sm text-[var(--text-secondary)]">
          No compiled QUBO matrix available yet.
        </p>
        <button
          type="button"
          onClick={onCompile}
          className="mt-3 rounded-[4px] border border-[var(--accent-indigo)] bg-[var(--accent-indigo)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-on-primary)]"
        >
          Compile Active Problem
        </button>
      </div>
    );
  }

  const getCellColor = (val: number) => {
    if (Math.abs(val) < 1e-12) return 'var(--bg-canvas)';
    const intensity = Math.min(1, Math.max(0.2, Math.abs(val) / maxAbsWeight));
    if (val > 0) {
      return `rgba(180, 255, 41, ${intensity.toFixed(2)})`;
    }
    return `rgba(212, 232, 158, ${intensity.toFixed(2)})`;
  };

  return (
    <div className="space-y-4">
      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <KpiCard label="Original Vars" value={String(compiled.num_orig_vars)} />
        <KpiCard label="Slack Vars Added" value={String(compiled.num_slack_vars)} />
        <KpiCard
          label="QUBO Matrix Dim"
          value={`${compiled.total_vars} x ${compiled.total_vars}`}
        />
        <KpiCard label="Penalty Multiplier P" value={compiled.penalty_multiplier.toFixed(2)} />
        <KpiCard label="Constant Offset" value={compiled.constant_offset.toFixed(2)} />
      </div>

      {/* Matrix Heatmap / Interaction Graph */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <section className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-panel)] p-4 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                QUBO Matrix &amp; Coupling Structure
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Upper-triangular Q matrix. Positive terms in neon lime, negative terms in soft pear.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5">
                <button
                  type="button"
                  onClick={() => setVisualMode('heatmap')}
                  className={`flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-xs ${
                    visualMode === 'heatmap'
                      ? 'bg-[var(--bg-surface)] font-medium text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                  }`}
                >
                  <Grid3X3 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Heatmap
                </button>
                <button
                  type="button"
                  onClick={() => setVisualMode('graph')}
                  className={`flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-xs ${
                    visualMode === 'graph'
                      ? 'bg-[var(--bg-surface)] font-medium text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                  }`}
                >
                  <Network className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Interaction Graph
                </button>
              </div>

              {visualMode === 'heatmap' && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setCellSize((s) => Math.max(14, s - 4))}
                    aria-label="Zoom out heatmap"
                    className="flex h-7 w-7 items-center justify-center rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCellSize((s) => Math.min(44, s + 4))}
                    aria-label="Zoom in heatmap"
                    className="flex h-7 w-7 items-center justify-center rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {visualMode === 'heatmap' ? (
            <div className="mt-3 space-y-3">
              {/* Hover inspector bar */}
              <div className="flex items-center justify-between rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs">
                {hoveredCell ? (
                  <div className="font-mono-tabular flex items-center gap-3">
                    <span className="text-[var(--text-muted)]">
                      Q[{hoveredCell.i}, {hoveredCell.j}]
                    </span>
                    <span className="text-[var(--text-secondary)]">
                      ({compiled.variable_names[hoveredCell.i]},{' '}
                      {compiled.variable_names[hoveredCell.j]})
                    </span>
                    <span className="font-semibold text-[var(--text-primary)]">
                      {hoveredCell.val.toFixed(4)}
                    </span>
                  </div>
                ) : (
                  <span className="text-[var(--text-muted)]">
                    Hover any matrix cell to inspect exact (i, j) QUBO coupling weight.
                  </span>
                )}
                <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)]">
                  <span className="flex items-center gap-1">
                    <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[#D4E89E]" />
                    Negative
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[#B4FF29]" />
                    Positive
                  </span>
                </div>
              </div>

              <div className="max-h-[420px] overflow-auto rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3">
                <div
                  className="inline-grid gap-px bg-[var(--border-hairline)]"
                  style={{
                    gridTemplateColumns: `repeat(${compiled.total_vars}, ${cellSize}px)`,
                  }}
                >
                  {compiled.matrix.map((row, i) =>
                    row.map((val, j) => (
                      <div
                        key={`${i}-${j}`}
                        onMouseEnter={() => setHoveredCell({ i, j, val })}
                        onMouseLeave={() => setHoveredCell(null)}
                        style={{
                          width: cellSize,
                          height: cellSize,
                          backgroundColor: getCellColor(val),
                        }}
                        className="flex cursor-crosshair items-center justify-center transition-opacity hover:outline hover:outline-1 hover:outline-[var(--text-primary)]"
                      >
                        {cellSize >= 26 && Math.abs(val) > 1e-12 && (
                          <span className="font-mono-tabular text-[9px] font-semibold text-[#061417]">
                            {Math.round(val)}
                          </span>
                        )}
                      </div>
                    )),
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-3 flex flex-col items-center rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3">
              <svg
                viewBox="0 0 440 380"
                className="h-[380px] w-full max-w-[460px]"
                role="img"
                aria-label="QUBO interaction graph"
              >
                {graphData.edges.map((edge, idx) => {
                  const a = graphData.nodes[edge.from];
                  const b = graphData.nodes[edge.to];
                  const strokeColor = edge.weight > 0 ? '#B4FF29' : '#D4E89E';
                  const opacity = Math.min(0.9, Math.max(0.2, Math.abs(edge.weight) / maxAbsWeight));
                  return (
                    <line
                      key={idx}
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke={strokeColor}
                      strokeOpacity={opacity}
                      strokeWidth={1.4}
                    />
                  );
                })}
                {graphData.nodes.map((node) => (
                  <g key={node.idx}>
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={compiled.total_vars > 20 ? 9 : 13}
                      fill={node.isSlack ? '#102930' : '#0A1D22'}
                      stroke={node.isSlack ? '#F5B73B' : '#B4FF29'}
                      strokeWidth={1.5}
                    />
                    <text
                      x={node.x}
                      y={node.y + 3}
                      textAnchor="middle"
                      fill="#EDF5EB"
                      fontSize={compiled.total_vars > 20 ? 7 : 8.5}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {node.label}
                    </text>
                  </g>
                ))}
              </svg>
              <div className="mt-2 flex items-center gap-4 text-[11px] text-[var(--text-muted)]">
                <span>Nodes: {graphData.nodes.length}</span>
                <span>Quadratic Couplings: {graphData.edges.length}</span>
                <span>Neon lime border: Original var | Amber border: Slack var</span>
              </div>
            </div>
          )}
        </section>

        {/* 24 Structural Features */}
        <section className="flex flex-col rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-panel)] p-4 xl:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                24 Structural Features
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Set A (9 matrix stats) and Set B (15 DSL, slack, penalty, and graph stats).
              </p>
            </div>
            <div className="relative w-48">
              <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={featureQuery}
                onChange={(e) => setFeatureQuery(e.target.value)}
                placeholder="Search features..."
                className="font-mono-tabular w-full rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-1 pl-7 pr-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-indigo)] focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-3 grid max-h-[430px] grid-cols-1 gap-4 overflow-y-auto pr-1">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-cyan)]">
                <span>Set A: Matrix Statistics</span>
                <span className="font-mono-tabular">{setAEntries.length} / 9</span>
              </div>
              <FeatureTable rows={setAEntries} />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-indigo)]">
                <span>Set B: Language, Slack &amp; Graph Stats</span>
                <span className="font-mono-tabular">{setBEntries.length} / 15</span>
              </div>
              <FeatureTable rows={setBEntries} />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function KpiCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-panel)] p-3">
      <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
        {label}
      </div>
      <div className="font-mono-tabular mt-1 text-lg font-semibold text-[var(--text-primary)]">
        {value}
      </div>
    </div>
  );
}

function FeatureTable({ rows }: { rows: Array<[string, number]> }) {
  return (
    <div className="overflow-hidden rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
      <table className="w-full border-collapse text-left text-xs">
        <tbody className="divide-y divide-[var(--border-hairline)] font-mono-tabular">
          {rows.map(([key, val]) => (
            <tr key={key} className="hover:bg-[var(--bg-surface)]/50">
              <td className="px-2.5 py-1.5 text-[11px] text-[var(--text-secondary)]">{key}</td>
              <td className="px-2.5 py-1.5 text-right text-[11px] font-medium text-[var(--text-primary)]">
                {val.toFixed(4)}
              </td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={2} className="px-2.5 py-3 text-center text-xs text-[var(--text-muted)]">
                No matching features.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
