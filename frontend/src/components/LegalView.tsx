import { ArrowLeft } from 'lucide-react';

interface LegalViewProps {
  mode: 'privacy' | 'terms';
  onBack: () => void;
}

export function LegalView({ mode, onBack }: LegalViewProps) {
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1.5 rounded-[4px] border border-[var(--border-hairline)] bg-[var(--bg-panel)] px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
        Back to Workbench
      </button>

      <article className="space-y-5 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-panel)] p-6 text-sm leading-relaxed text-[var(--text-secondary)]">
        {mode === 'privacy' ? (
          <>
            <header className="border-b border-[var(--border-hairline)] pb-4">
              <h1 className="text-lg font-semibold text-[var(--text-primary)]">
                Privacy Policy
              </h1>
              <p className="font-mono-tabular mt-1 text-xs text-[var(--text-muted)]">
                Effective Date: December 30, 2026 | Qubo Optimization Workbench
              </p>
            </header>

            <section className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                1. Data Processing Scope
              </h2>
              <p>
                Qubo compiles, verifies, and benchmarks combinatorial optimization models written in the .opt domain-specific language. When running in Local Demo mode, all parsing, matrix compilation, feature extraction, and solver simulations execute strictly inside your browser session with no outbound data transfer.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                2. Local API Bridge &amp; External Quantum Hardware
              </h2>
              <p>
                When connected to the local Python API bridge (127.0.0.1), problem definitions are transmitted only to your local machine. If you explicitly select the D-Wave QPU solver with configured cloud credentials, problem matrices are transmitted to D-Wave Leap services under your own API token and D-Wave service terms.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                3. Telemetry, Cookies &amp; Storage
              </h2>
              <p>
                This application stores only your selected color theme preference (dark or light) in browser local storage. No third-party advertising trackers, behavioral analytics scripts, or cross-site tracking cookies are loaded.
              </p>
            </section>
          </>
        ) : (
          <>
            <header className="border-b border-[var(--border-hairline)] pb-4">
              <h1 className="text-lg font-semibold text-[var(--text-primary)]">
                Terms and Conditions
              </h1>
              <p className="font-mono-tabular mt-1 text-xs text-[var(--text-muted)]">
                Effective Date: December 30, 2026 | Qubo Optimization Workbench
              </p>
            </header>

            <section className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                1. Intended Use
              </h2>
              <p>
                Qubo is provided as an engineering and research workbench for QUBO compilation, CP-SAT verification, feature extraction, ML solver routing, and multi-solver benchmarking. Heuristic and quantum-inspired solvers (Simulated Annealing, Tabu Search, SQA, SBM) do not guarantee global optimality on arbitrary problem instances.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                2. Verification &amp; Responsibility
              </h2>
              <p>
                Users are responsible for verifying constraint feasibility, penalty scaling, and objective correctness before deploying solver outputs in production scheduling, routing, financial, or safety-critical systems.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                3. Warranty Disclaimer
              </h2>
              <p>
                This software is provided on an &quot;as is&quot; basis without warranties of any kind, express or implied, including merchantability, fitness for a particular purpose, or non-infringement.
              </p>
            </section>
          </>
        )}
      </article>
    </div>
  );
}
