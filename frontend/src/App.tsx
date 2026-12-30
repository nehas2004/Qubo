import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  BrainCircuit,
  Code2,
  Grid3X3,
  ShieldCheck,
} from 'lucide-react';
import { BenchmarkView } from './components/BenchmarkView';
import { InspectorView } from './components/InspectorView';
import { LegalView } from './components/LegalView';
import { MlInsightsView } from './components/MlInsightsView';
import { StudioView } from './components/StudioView';
import { TelemetryHeader } from './components/TelemetryHeader';
import { VerificationView } from './components/VerificationView';
import { PRESET_PROBLEMS, REAL_MODEL_METADATA } from './data/presets';
import {
  benchmarkProblem,
  checkBackendHealth,
  compileProblem,
  fetchModelMetadata,
  getBackendMode,
  solveProblem,
  verifyProblem,
  type BackendMode,
} from './services/quboApi';
import type {
  BenchmarkResponse,
  CompileResponse,
  ConcreteSolverId,
  ModelMetadata,
  PresetProblem,
  SolveResponse,
  SolverId,
  VerifyResponse,
  WorkspaceTab,
} from './types/qubo';

const NAV_TABS: Array<{
  id: Exclude<WorkspaceTab, 'privacy' | 'terms'>;
  label: string;
  icon: typeof Code2;
}> = [
  { id: 'studio', label: 'Studio', icon: Code2 },
  { id: 'inspector', label: 'QUBO & Features', icon: Grid3X3 },
  { id: 'verification', label: 'Verification', icon: ShieldCheck },
  { id: 'benchmark', label: 'Benchmark Lab', icon: BarChart3 },
  { id: 'ml-insights', label: 'ML Insights', icon: BrainCircuit },
];

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = window.localStorage.getItem('qubo-theme');
    return saved === 'light' ? 'light' : 'dark';
  });
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('studio');
  const [backendMode, setBackendMode] = useState<BackendMode>('mock');

  const [activePreset, setActivePreset] = useState<PresetProblem>(PRESET_PROBLEMS[0]);
  const [code, setCode] = useState<string>(PRESET_PROBLEMS[0].code);
  const [penalty, setPenalty] = useState<string>('');
  const [reads, setReads] = useState<string>('100');
  const [maxVars, setMaxVars] = useState<string>('20');
  const [selectedSolver, setSelectedSolver] = useState<SolverId>('auto');
  const [benchmarkSolvers, setBenchmarkSolvers] = useState<ConcreteSolverId[]>([
    'cpsat',
    'sa',
    'tabu',
    'sqa',
    'sbm',
  ]);

  const [compiled, setCompiled] = useState<CompileResponse | null>(null);
  const [verifyReport, setVerifyReport] = useState<VerifyResponse | null>(null);
  const [solveResult, setSolveResult] = useState<SolveResponse | null>(null);
  const [benchmarkResult, setBenchmarkResult] = useState<BenchmarkResponse | null>(null);
  const [modelMetadata, setModelMetadata] = useState<ModelMetadata>(REAL_MODEL_METADATA);

  const [isCompiling, setIsCompiling] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isSolving, setIsSolving] = useState(false);
  const [isBenchmarking, setIsBenchmarking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'light') {
      root.classList.remove('dark');
      root.classList.add('light');
    } else {
      root.classList.remove('light');
      root.classList.add('dark');
    }
    window.localStorage.setItem('qubo-theme', theme);
  }, [theme]);

  const parseNumeric = (val: string): number | null => {
    if (!val.trim()) return null;
    const n = Number(val);
    return Number.isFinite(n) ? n : null;
  };

  const handleRefreshHealth = useCallback(async () => {
    const mode = await checkBackendHealth();
    setBackendMode(mode);
    const meta = await fetchModelMetadata();
    setModelMetadata(meta);
  }, []);

  const handleCompile = useCallback(
    async (overrideCode?: string) => {
      setIsCompiling(true);
      setError(null);
      try {
        const res = await compileProblem({
          code: overrideCode ?? code,
          penalty: parseNumeric(penalty),
        });
        setCompiled(res);
        setBackendMode(getBackendMode());
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to compile problem.');
      } finally {
        setIsCompiling(false);
      }
    },
    [code, penalty],
  );

  const handleVerify = useCallback(
    async (switchToTab = true) => {
      setIsVerifying(true);
      setError(null);
      try {
        const res = await verifyProblem({
          code,
          penalty: parseNumeric(penalty),
          max_vars: parseNumeric(maxVars) ?? 20,
        });
        setVerifyReport(res);
        setBackendMode(getBackendMode());
        if (switchToTab) {
          setActiveTab('verification');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Verification failed.');
      } finally {
        setIsVerifying(false);
      }
    },
    [code, penalty, maxVars],
  );

  const handleSolve = useCallback(async () => {
    setIsSolving(true);
    setError(null);
    try {
      const [comp, res] = await Promise.all([
        compileProblem({ code, penalty: parseNumeric(penalty) }),
        solveProblem({
          code,
          solver: selectedSolver,
          penalty: parseNumeric(penalty),
          reads: parseNumeric(reads),
        }),
      ]);
      setCompiled(comp);
      setSolveResult(res);
      setBackendMode(getBackendMode());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Solver execution failed.');
    } finally {
      setIsSolving(false);
    }
  }, [code, penalty, reads, selectedSolver]);

  const handleBenchmark = useCallback(async () => {
    setIsBenchmarking(true);
    setError(null);
    try {
      const res = await benchmarkProblem({
        code,
        solvers: benchmarkSolvers,
        penalty: parseNumeric(penalty),
        reads: parseNumeric(reads),
      });
      setBenchmarkResult(res);
      setBackendMode(getBackendMode());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Benchmark failed.');
    } finally {
      setIsBenchmarking(false);
    }
  }, [code, benchmarkSolvers, penalty, reads]);

  // Initial health check and compile on mount so all panels have live data immediately
  useEffect(() => {
    void (async () => {
      await handleRefreshHealth();
      const initialCompile = await compileProblem({ code: PRESET_PROBLEMS[0].code });
      setCompiled(initialCompile);
      const initialSolve = await solveProblem({
        code: PRESET_PROBLEMS[0].code,
        solver: 'auto',
        reads: 100,
      });
      setSolveResult(initialSolve);
      setBackendMode(getBackendMode());
    })();
  }, [handleRefreshHealth]);

  const handleSelectPreset = (preset: PresetProblem) => {
    setActivePreset(preset);
    setCode(preset.code);
    setVerifyReport(null);
    setBenchmarkResult(null);
    void handleCompile(preset.code);
  };

  const handleToggleBenchmarkSolver = (id: ConcreteSolverId) => {
    setBenchmarkSolvers((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <TelemetryHeader
        activeFilename={activePreset.filename}
        compiled={compiled}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        backendMode={backendMode}
        onRefreshHealth={() => void handleRefreshHealth()}
      />

      {/* Primary workspace tab bar */}
      <nav
        aria-label="Primary workspace navigation"
        className="border-b border-[var(--border-hairline)] bg-[var(--bg-panel)]/70 px-4"
      >
        <div className="mx-auto flex max-w-[1600px] items-center gap-1 overflow-x-auto py-1.5">
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex shrink-0 items-center gap-2 rounded-[4px] border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    : 'border-transparent bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]/50 hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 ${
                    active ? 'text-[var(--accent-indigo)]' : 'text-[var(--text-muted)]'
                  }`}
                  strokeWidth={1.75}
                />
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main workspace content */}
      <main className="mx-auto w-full max-w-[1600px] flex-1 p-4">
        {activeTab === 'studio' && (
          <StudioView
            activePresetId={activePreset.id}
            code={code}
            onSelectPreset={handleSelectPreset}
            onChangeCode={setCode}
            penalty={penalty}
            onChangePenalty={setPenalty}
            reads={reads}
            onChangeReads={setReads}
            maxVars={maxVars}
            onChangeMaxVars={setMaxVars}
            selectedSolver={selectedSolver}
            onChangeSolver={setSelectedSolver}
            compiled={compiled}
            solveResult={solveResult}
            isCompiling={isCompiling}
            isVerifying={isVerifying}
            isSolving={isSolving}
            error={error}
            onCompile={() => void handleCompile()}
            onVerify={() => void handleVerify(true)}
            onSolve={() => void handleSolve()}
          />
        )}

        {activeTab === 'inspector' && (
          <InspectorView compiled={compiled} onCompile={() => void handleCompile()} />
        )}

        {activeTab === 'verification' && (
          <VerificationView
            report={verifyReport}
            isVerifying={isVerifying}
            onRunVerify={() => void handleVerify(false)}
          />
        )}

        {activeTab === 'benchmark' && (
          <BenchmarkView
            selectedSolvers={benchmarkSolvers}
            onToggleSolver={handleToggleBenchmarkSolver}
            benchmark={benchmarkResult}
            isBenchmarking={isBenchmarking}
            onRunBenchmark={() => void handleBenchmark()}
          />
        )}

        {activeTab === 'ml-insights' && <MlInsightsView metadata={modelMetadata} />}

        {(activeTab === 'privacy' || activeTab === 'terms') && (
          <LegalView mode={activeTab} onBack={() => setActiveTab('studio')} />
        )}
      </main>

      {/* Clean technical footer with Privacy Policy and Terms & Conditions */}
      <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-panel)] px-4 py-3 text-xs text-[var(--text-muted)]">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          <div className="font-mono-tabular flex items-center gap-3">
            <span>Qubo Workbench</span>
            <span>|</span>
            <span>Verified QUBO Compiler &amp; Solver Selector</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('privacy')}
              className="hover:text-[var(--text-primary)]"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('terms')}
              className="hover:text-[var(--text-primary)]"
            >
              Terms and Conditions
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
