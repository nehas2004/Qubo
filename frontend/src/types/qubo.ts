export type SolverId = 'cpsat' | 'sa' | 'tabu' | 'sqa' | 'sbm' | 'qpu' | 'auto';
export type ConcreteSolverId = Exclude<SolverId, 'auto'>;

export type SolverCategory =
  | 'Classical Exact'
  | 'Classical Heuristic'
  | 'Classical Local Search'
  | 'Quantum-Inspired'
  | 'Quantum Hardware';

export type WorkspaceTab =
  | 'studio'
  | 'inspector'
  | 'verification'
  | 'benchmark'
  | 'ml-insights'
  | 'privacy'
  | 'terms';

export interface PresetProblem {
  id: string;
  label: string;
  filename: string;
  category: string;
  description: string;
  code: string;
}

export interface CompileRequest {
  code: string;
  penalty?: number | null;
}

export interface CompileResponse {
  problem_name: string;
  num_orig_vars: number;
  num_slack_vars: number;
  total_vars: number;
  penalty_multiplier: number;
  constant_offset: number;
  num_constraints: number;
  variable_names: string[];
  matrix: number[][];
  set_a: Record<string, number>;
  set_b: Record<string, number>;
  ml_recommendation?: {
    predicted_solver: ConcreteSolverId;
    confidence: Record<string, number>;
    top_features: Array<{ name: string; value: number; importance: number }>;
  };
}

export interface VerifyRequest {
  code: string;
  penalty?: number | null;
  max_vars?: number;
}

export interface VerifyResponse {
  problem_name: string;
  is_valid: boolean;
  num_orig_vars: number;
  num_slack_vars: number;
  total_qubo_vars: number;
  penalty_multiplier: number;
  native_status: string;
  native_opt_obj: number | null;
  qubo_ground_energy: number | null;
  spectral_gap: number | null;
  ground_state_feasible: boolean;
  num_ground_states: number;
  all_feasible_count: number;
  all_infeasible_count: number;
  exhaustively_verified: boolean;
  wall_time_sec: number;
  messages: string[];
}

export interface SolveRequest {
  code: string;
  solver: SolverId;
  penalty?: number | null;
  reads?: number | null;
}

export interface SolveResponse {
  solver_name: string;
  solver_key: ConcreteSolverId;
  category: SolverCategory;
  auto_selected: boolean;
  auto_confidence: Record<string, number>;
  status: string;
  is_feasible: boolean;
  objective_value: number | null;
  qubo_energy: number | null;
  wall_time_sec: number;
  assignment: Record<string, number>;
  num_violations: number;
  max_violation: number;
  solver_info?: Record<string, unknown>;
}

export interface BenchmarkRequest {
  code: string;
  solvers: ConcreteSolverId[];
  penalty?: number | null;
  reads?: number | null;
}

export interface BenchmarkRow {
  solver_key: ConcreteSolverId;
  solver: string;
  category: SolverCategory;
  status: string;
  is_feasible: boolean;
  objective: number | null;
  qubo_energy: number | null;
  wall_time_sec: number;
  assignment: Record<string, number>;
  violations: number;
}

export interface BenchmarkResponse {
  problem_name: string;
  auto_recommended: ConcreteSolverId;
  results: BenchmarkRow[];
}

export interface ModelMetadata {
  label_names: string[];
  feature_names: string[];
  test_accuracy: number;
  cv_accuracy_mean: number;
  cv_accuracy_std: number;
  feature_importances: Record<string, number>;
}

export interface SolverCatalogEntry {
  id: ConcreteSolverId;
  label: string;
  category: SolverCategory;
  description: string;
  isQuantum: boolean;
  requiresHardware?: boolean;
}
