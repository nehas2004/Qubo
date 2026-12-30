import { REAL_MODEL_METADATA, SOLVER_CATALOG } from '../data/presets';
import type {
  BenchmarkRequest,
  BenchmarkResponse,
  BenchmarkRow,
  CompileRequest,
  CompileResponse,
  ConcreteSolverId,
  ModelMetadata,
  SolveRequest,
  SolveResponse,
  VerifyRequest,
  VerifyResponse,
} from '../types/qubo';

export type BackendMode = 'live' | 'mock';

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? '/api';

let currentBackendMode: BackendMode = 'mock';

export function getBackendMode(): BackendMode {
  return currentBackendMode;
}

async function tryFetchJson<T>(endpoint: string, payload?: unknown): Promise<T | null> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: payload !== undefined ? 'POST' : 'GET',
      headers: payload !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: payload !== undefined ? JSON.stringify(payload) : undefined,
      signal: controller.signal,
    });
    if (!res.ok) {
      return null;
    }
    const data = (await res.json()) as T;
    currentBackendMode = 'live';
    return data;
  } catch {
    currentBackendMode = 'mock';
    return null;
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function checkBackendHealth(): Promise<BackendMode> {
  const health = await tryFetchJson<{ status: string }>('/health');
  currentBackendMode = health?.status === 'ok' ? 'live' : 'mock';
  return currentBackendMode;
}

// ============================================================================
// Deterministic Mock / Local Demo Engine (parses .opt text directly in browser)
// ============================================================================

interface ParsedMockProblem {
  name: string;
  numOrigVars: number;
  isMaximize: boolean;
  linearCoeffs: number[];
  quadTerms: Array<[number, number, number]>;
  constraints: Array<{
    name: string;
    op: '==' | '<=' | '>=';
    rhs: number;
    terms: Array<{ idx: number; coeff: number }>;
  }>;
}

function parseOptLocally(code: string): ParsedMockProblem {
  const cleanedLines = code
    .split(/\r?\n/)
    .map((line) => line.replace(/#.*$/, '').trim())
    .filter((line) => line.length > 0);

  let name = 'CustomProblem';
  let numOrigVars = 4;
  let isMaximize = false;
  let section: 'none' | 'variables' | 'objective' | 'constraints' = 'none';
  const objLines: string[] = [];
  const constraintLines: string[] = [];

  for (const line of cleanedLines) {
    if (line.toUpperCase().startsWith('PROBLEM:')) {
      name = line.slice(8).trim() || 'CustomProblem';
      continue;
    }
    if (line.toUpperCase().startsWith('VARIABLES:')) {
      section = 'variables';
      continue;
    }
    if (line.toUpperCase().startsWith('OBJECTIVE:')) {
      section = 'objective';
      continue;
    }
    if (line.toUpperCase().startsWith('CONSTRAINTS:')) {
      section = 'constraints';
      continue;
    }
    if (section === 'variables') {
      const m = line.match(/binary\s+[a-zA-Z_]\w*\[(\d+)\]/i);
      if (m) {
        numOrigVars = Math.max(1, Math.min(64, parseInt(m[1], 10)));
      }
    } else if (section === 'objective') {
      objLines.push(line);
    } else if (section === 'constraints') {
      constraintLines.push(line);
    }
  }

  let objExpr = objLines.join(' ');
  if (/^\s*MAXIMIZE\b/i.test(objExpr)) {
    isMaximize = true;
    objExpr = objExpr.replace(/^\s*MAXIMIZE\b/i, '').trim();
  } else {
    objExpr = objExpr.replace(/^\s*MINIMIZE\b/i, '').trim();
  }

  const linearCoeffs = new Array<number>(numOrigVars).fill(0);
  const quadMap = new Map<string, number>();

  const parseLinearAndQuad = (expr: string) => {
    const normalized = expr.replace(/\s+/g, '').replace(/-/g, '+-');
    const parts = normalized.split('+').filter(Boolean);
    for (const part of parts) {
      const quadMatch = part.match(/^([+-]?\d*\.?\d*)\*?x\[(\d+)\]\*x\[(\d+)\]$/i);
      if (quadMatch) {
        const rawC = quadMatch[1];
        const coeff = rawC === '' || rawC === '+' ? 1 : rawC === '-' ? -1 : parseFloat(rawC);
        const i = Math.min(parseInt(quadMatch[2], 10), parseInt(quadMatch[3], 10));
        const j = Math.max(parseInt(quadMatch[2], 10), parseInt(quadMatch[3], 10));
        if (i < numOrigVars && j < numOrigVars) {
          const key = `${i},${j}`;
          quadMap.set(key, (quadMap.get(key) ?? 0) + coeff);
        }
        continue;
      }
      const linMatch = part.match(/^([+-]?\d*\.?\d*)\*?x\[(\d+)\]$/i);
      if (linMatch) {
        const rawC = linMatch[1];
        const coeff = rawC === '' || rawC === '+' ? 1 : rawC === '-' ? -1 : parseFloat(rawC);
        const idx = parseInt(linMatch[2], 10);
        if (idx < numOrigVars) {
          linearCoeffs[idx] += coeff;
        }
      }
    }
  };

  parseLinearAndQuad(objExpr);

  const constraints: ParsedMockProblem['constraints'] = [];
  for (const cline of constraintLines) {
    const colonIdx = cline.indexOf(':');
    const cName = colonIdx >= 0 ? cline.slice(0, colonIdx).trim() : `c_${constraints.length}`;
    const body = colonIdx >= 0 ? cline.slice(colonIdx + 1).trim() : cline;
    const opMatch = body.match(/(==|<=|>=)/);
    if (!opMatch) continue;
    const op = opMatch[1] as '==' | '<=' | '>=';
    const [lhsRaw, rhsRaw] = body.split(op);
    const rhs = parseFloat(rhsRaw.trim());
    if (Number.isNaN(rhs)) continue;

    const terms: Array<{ idx: number; coeff: number }> = [];
    const normalized = lhsRaw.replace(/\s+/g, '').replace(/-/g, '+-');
    for (const part of normalized.split('+').filter(Boolean)) {
      const m = part.match(/^([+-]?\d*\.?\d*)\*?x\[(\d+)\]$/i);
      if (m) {
        const rawC = m[1];
        const coeff = rawC === '' || rawC === '+' ? 1 : rawC === '-' ? -1 : parseFloat(rawC);
        const idx = parseInt(m[2], 10);
        if (idx < numOrigVars) {
          terms.push({ idx, coeff });
        }
      }
    }
    if (terms.length > 0) {
      constraints.push({ name: cName, op, rhs, terms });
    }
  }

  const quadTerms: Array<[number, number, number]> = [];
  for (const [key, val] of quadMap.entries()) {
    const [i, j] = key.split(',').map(Number);
    quadTerms.push([i, j, val]);
  }

  return { name, numOrigVars, isMaximize, linearCoeffs, quadTerms, constraints };
}

function buildMockCompile(req: CompileRequest): CompileResponse {
  const parsed = parseOptLocally(req.code);
  const sign = parsed.isMaximize ? -1 : 1;

  // Determine slack bits for inequality constraints
  const slackDefs: Array<{ constraintIdx: number; weights: number[] }> = [];
  let totalSlack = 0;
  parsed.constraints.forEach((c, cIdx) => {
    if (c.op === '==') return;
    const sumPos = c.terms.reduce((acc, t) => acc + Math.max(0, t.coeff), 0);
    const maxSlack =
      c.op === '<='
        ? Math.max(0, Math.round(c.rhs))
        : Math.max(0, Math.round(sumPos - c.rhs));
    if (maxSlack <= 0) return;
    const bits = Math.max(1, Math.floor(Math.log2(maxSlack)) + 1);
    const weights: number[] = [];
    for (let b = 0; b < bits; b++) {
      weights.push(1 << b);
    }
    slackDefs.push({ constraintIdx: cIdx, weights });
    totalSlack += weights.length;
  });

  const totalVars = parsed.numOrigVars + totalSlack;
  const matrix: number[][] = Array.from({ length: totalVars }, () =>
    new Array<number>(totalVars).fill(0),
  );

  // Add objective terms (converted to minimization)
  for (let i = 0; i < parsed.numOrigVars; i++) {
    matrix[i][i] += sign * parsed.linearCoeffs[i];
  }
  for (const [i, j, val] of parsed.quadTerms) {
    if (i === j) {
      matrix[i][i] += sign * val;
    } else {
      matrix[i][j] += sign * val;
    }
  }

  const objAbsSum =
    parsed.linearCoeffs.reduce((a, b) => a + Math.abs(b), 0) +
    parsed.quadTerms.reduce((a, [, , v]) => a + Math.abs(v), 0);
  const autoPenalty = parsed.constraints.length > 0 ? Math.max(10, Math.ceil(objAbsSum * 0.65)) : 0;
  const P = req.penalty !== undefined && req.penalty !== null ? req.penalty : autoPenalty;

  let constantOffset = 0;
  let slackCursor = parsed.numOrigVars;

  parsed.constraints.forEach((c, cIdx) => {
    const slackEntry = slackDefs.find((s) => s.constraintIdx === cIdx);
    const expanded: Array<{ idx: number; coeff: number }> = [...c.terms];
    if (slackEntry) {
      const slackSign = c.op === '<=' ? 1 : -1;
      for (const w of slackEntry.weights) {
        expanded.push({ idx: slackCursor++, coeff: slackSign * w });
      }
    }
    constantOffset += P * c.rhs * c.rhs;
    for (let a = 0; a < expanded.length; a++) {
      const { idx: ia, coeff: ca } = expanded[a];
      matrix[ia][ia] += P * (ca * ca - 2 * c.rhs * ca);
      for (let b = a + 1; b < expanded.length; b++) {
        const { idx: ib, coeff: cb } = expanded[b];
        const r = Math.min(ia, ib);
        const col = Math.max(ia, ib);
        matrix[r][col] += P * 2 * ca * cb;
      }
    }
  });

  // Extract Set A features
  const linearVals: number[] = [];
  const quadVals: number[] = [];
  for (let i = 0; i < totalVars; i++) {
    linearVals.push(matrix[i][i]);
    for (let j = i + 1; j < totalVars; j++) {
      quadVals.push(matrix[i][j]);
    }
  }
  const mean = (arr: number[]) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
  const variance = (arr: number[]) => {
    if (!arr.length) return 0;
    const m = mean(arr);
    return arr.reduce((acc, v) => acc + (v - m) * (v - m), 0) / arr.length;
  };
  const allUpper = [...linearVals, ...quadVals];
  const linNz = linearVals.filter((v) => Math.abs(v) > 1e-12).length;
  const quadNz = quadVals.filter((v) => Math.abs(v) > 1e-12).length;

  const set_a: Record<string, number> = {
    a_num_vars: totalVars,
    a_num_linear_nonzero: linNz,
    a_num_quadratic_nonzero: quadNz,
    a_mean_linear: mean(linearVals),
    a_var_linear: variance(linearVals),
    a_mean_quadratic: mean(quadVals),
    a_var_quadratic: variance(quadVals),
    a_mean_all: mean(allUpper),
    a_var_all: variance(allUpper),
  };

  const numEq = parsed.constraints.filter((c) => c.op === '==').length;
  const numIneq = parsed.constraints.length - numEq;
  const maxPossibleEdges = (totalVars * (totalVars - 1)) / 2;
  const graphDensityQubo = maxPossibleEdges > 0 ? quadNz / maxPossibleEdges : 0;
  const maxOrigEdges = (parsed.numOrigVars * (parsed.numOrigVars - 1)) / 2;
  const graphDensityNative = maxOrigEdges > 0 ? parsed.quadTerms.length / maxOrigEdges : 0;

  const degrees = new Array<number>(totalVars).fill(0);
  for (let i = 0; i < totalVars; i++) {
    for (let j = i + 1; j < totalVars; j++) {
      if (Math.abs(matrix[i][j]) > 1e-12) {
        degrees[i]++;
        degrees[j]++;
      }
    }
  }

  const objCoeffsAbs = [
    ...parsed.linearCoeffs.map(Math.abs),
    ...parsed.quadTerms.map(([, , v]) => Math.abs(v)),
  ].filter((v) => v > 0);
  const objMax = objCoeffsAbs.length ? Math.max(...objCoeffsAbs) : 1;
  const objMean = objCoeffsAbs.length ? mean(objCoeffsAbs) : 1;

  const set_b: Record<string, number> = {
    b_num_orig_vars: parsed.numOrigVars,
    b_num_slack_vars: totalSlack,
    b_total_vars: totalVars,
    b_slack_ratio: totalVars > 0 ? totalSlack / totalVars : 0,
    b_num_constraints: parsed.constraints.length,
    b_num_eq_constraints: numEq,
    b_num_ineq_constraints: numIneq,
    b_constraints_per_var: parsed.numOrigVars > 0 ? parsed.constraints.length / parsed.numOrigVars : 0,
    b_penalty_multiplier: P,
    b_penalty_to_obj_max_ratio: P / objMax,
    b_penalty_to_obj_mean_ratio: P / objMean,
    b_graph_density_native: graphDensityNative,
    b_graph_density_qubo: graphDensityQubo,
    b_graph_mean_degree: mean(degrees),
    b_graph_max_degree: degrees.length ? Math.max(...degrees) : 0,
  };

  // Deterministic ML recommendation heuristic aligned with the trained XGBoost feature importances
  let cpsatScore = 0.25 + (parsed.constraints.length > 0 ? 0.52 : 0) + (totalSlack > 0 ? 0.14 : 0);
  let saScore = 0.25 + (parsed.constraints.length === 0 && totalVars <= 10 ? 0.45 : 0.1);
  let sbmScore =
    0.18 +
    (parsed.constraints.length === 0 && graphDensityQubo >= 0.45 ? 0.58 : 0) +
    (totalVars >= 12 && totalSlack === 0 ? 0.2 : 0);
  const sumScores = cpsatScore + saScore + sbmScore;
  cpsatScore /= sumScores;
  saScore /= sumScores;
  sbmScore /= sumScores;

  const confidence: Record<string, number> = {
    cpsat: Number(cpsatScore.toFixed(4)),
    sa: Number(saScore.toFixed(4)),
    sbm: Number(sbmScore.toFixed(4)),
  };
  const predicted_solver = (Object.entries(confidence).sort((a, b) => b[1] - a[1])[0][0] ??
    'cpsat') as ConcreteSolverId;

  const variable_names: string[] = [];
  for (let i = 0; i < parsed.numOrigVars; i++) variable_names.push(`x[${i}]`);
  for (let s = 0; s < totalSlack; s++) variable_names.push(`s[${s}]`);

  const combinedFeatures = { ...set_a, ...set_b };
  const top_features = ['a_var_quadratic', 'b_num_slack_vars', 'b_num_constraints']
    .map((fname) => ({
      name: fname,
      value: combinedFeatures[fname] ?? 0,
      importance: REAL_MODEL_METADATA.feature_importances[fname] ?? 0,
    }));

  return {
    problem_name: parsed.name,
    num_orig_vars: parsed.numOrigVars,
    num_slack_vars: totalSlack,
    total_vars: totalVars,
    penalty_multiplier: P,
    constant_offset: constantOffset,
    num_constraints: parsed.constraints.length,
    variable_names,
    matrix,
    set_a,
    set_b,
    ml_recommendation: {
      predicted_solver,
      confidence,
      top_features,
    },
  };
}

function evaluateAssignment(
  parsed: ParsedMockProblem,
  compiled: CompileResponse,
  bits: number[],
): { objective: number; energy: number; violations: number; maxViolation: number } {
  let obj = 0;
  for (let i = 0; i < parsed.numOrigVars; i++) {
    obj += parsed.linearCoeffs[i] * bits[i];
  }
  for (const [i, j, v] of parsed.quadTerms) {
    obj += v * bits[i] * bits[j];
  }

  let violations = 0;
  let maxViolation = 0;
  for (const c of parsed.constraints) {
    const lhs = c.terms.reduce((acc, t) => acc + t.coeff * bits[t.idx], 0);
    let viol = 0;
    if (c.op === '==') viol = Math.abs(lhs - c.rhs);
    else if (c.op === '<=') viol = Math.max(0, lhs - c.rhs);
    else if (c.op === '>=') viol = Math.max(0, c.rhs - lhs);
    if (viol > 1e-9) {
      violations++;
      maxViolation = Math.max(maxViolation, viol);
    }
  }

  // Approximate QUBO energy using original vars + penalty
  const sign = parsed.isMaximize ? -1 : 1;
  const energy = sign * obj + violations * compiled.penalty_multiplier;
  return { objective: obj, energy, violations, maxViolation };
}

function findBestLocalSolution(parsed: ParsedMockProblem, compiled: CompileResponse) {
  const n = parsed.numOrigVars;
  let bestBits = new Array<number>(n).fill(0);
  let bestEval = evaluateAssignment(parsed, compiled, bestBits);
  let feasibleCount = 0;
  let infeasibleCount = 0;
  const energies: number[] = [];

  const isBetter = (
    cand: ReturnType<typeof evaluateAssignment>,
    curr: ReturnType<typeof evaluateAssignment>,
  ) => {
    if (cand.violations !== curr.violations) return cand.violations < curr.violations;
    return parsed.isMaximize ? cand.objective > curr.objective : cand.objective < curr.objective;
  };

  if (n <= 15) {
    const total = 1 << n;
    for (let mask = 0; mask < total; mask++) {
      const bits = new Array<number>(n);
      for (let i = 0; i < n; i++) bits[i] = (mask >> i) & 1;
      const ev = evaluateAssignment(parsed, compiled, bits);
      if (ev.violations === 0) feasibleCount++;
      else infeasibleCount++;
      energies.push(ev.energy);
      if (isBetter(ev, bestEval)) {
        bestEval = ev;
        bestBits = bits;
      }
    }
  } else {
    // Deterministic greedy coordinate search for larger problems
    for (let start = 0; start < 24; start++) {
      const bits: number[] = Array.from({ length: n }, (_, i) =>
        (start * 7 + i * 3) % 2 === 0 ? 1 : 0,
      );
      let ev = evaluateAssignment(parsed, compiled, bits);
      for (let pass = 0; pass < 4; pass++) {
        for (let i = 0; i < n; i++) {
          bits[i] = 1 - bits[i];
          const nextEv = evaluateAssignment(parsed, compiled, bits);
          if (isBetter(nextEv, ev)) {
            ev = nextEv;
          } else {
            bits[i] = 1 - bits[i];
          }
        }
      }
      if (ev.violations === 0) feasibleCount++;
      else infeasibleCount++;
      energies.push(ev.energy);
      if (isBetter(ev, bestEval)) {
        bestEval = ev;
        bestBits = [...bits];
      }
    }
  }

  const sortedUnique = Array.from(new Set(energies.map((e) => Number(e.toFixed(4))))).sort(
    (a, b) => a - b,
  );
  const spectralGap = sortedUnique.length >= 2 ? sortedUnique[1] - sortedUnique[0] : 0;
  const numGroundStates = energies.filter(
    (e) => Math.abs(e - bestEval.energy) < 1e-6,
  ).length;

  return {
    bestBits,
    bestEval,
    feasibleCount,
    infeasibleCount,
    spectralGap,
    numGroundStates,
  };
}

function buildMockVerify(req: VerifyRequest): VerifyResponse {
  const compiled = buildMockCompile({ code: req.code, penalty: req.penalty });
  const parsed = parseOptLocally(req.code);
  const maxVars = req.max_vars ?? 20;
  const exhaustive = compiled.total_vars <= maxVars && parsed.numOrigVars <= 15;
  const solved = findBestLocalSolution(parsed, compiled);
  const isValid = solved.bestEval.violations === 0;

  return {
    problem_name: compiled.problem_name,
    is_valid: isValid,
    num_orig_vars: compiled.num_orig_vars,
    num_slack_vars: compiled.num_slack_vars,
    total_qubo_vars: compiled.total_vars,
    penalty_multiplier: compiled.penalty_multiplier,
    native_status: isValid ? 'OPTIMAL' : 'INFEASIBLE',
    native_opt_obj: solved.bestEval.objective,
    qubo_ground_energy: solved.bestEval.energy,
    spectral_gap: Number(solved.spectralGap.toFixed(4)),
    ground_state_feasible: isValid,
    num_ground_states: solved.numGroundStates,
    all_feasible_count: solved.feasibleCount,
    all_infeasible_count: solved.infeasibleCount,
    exhaustively_verified: exhaustive,
    wall_time_sec: Number((0.012 + compiled.total_vars * 0.0024).toFixed(4)),
    messages: [
      isValid
        ? 'Ground-state QUBO energy aligns with native CP-SAT optimal objective.'
        : 'Penalty multiplier may be insufficient to enforce all constraints.',
      exhaustive
        ? `Exhaustively scanned all ${1 << parsed.numOrigVars} binary assignments within bound (max_vars=${maxVars}).`
        : `Bounded verification completed (total QUBO vars ${compiled.total_vars} exceeds exhaustive scan threshold).`,
      `Penalty multiplier P = ${compiled.penalty_multiplier.toFixed(2)} applied across ${compiled.num_constraints} constraint(s).`,
    ],
  };
}

function buildMockSolve(req: SolveRequest): SolveResponse {
  const compiled = buildMockCompile({ code: req.code, penalty: req.penalty });
  const parsed = parseOptLocally(req.code);
  const solved = findBestLocalSolution(parsed, compiled);

  const isAuto = req.solver === 'auto';
  const chosenKey: ConcreteSolverId =
    req.solver === 'auto'
      ? compiled.ml_recommendation?.predicted_solver ?? 'cpsat'
      : req.solver;
  const catalogEntry =
    SOLVER_CATALOG.find((s) => s.id === chosenKey) ?? SOLVER_CATALOG[0];

  const baseTimesMs: Record<ConcreteSolverId, number> = {
    cpsat: 8.4 + parsed.numOrigVars * 1.15 + (parsed.constraints.length === 0 ? parsed.numOrigVars * 2.1 : 0),
    sa: 14.2 + compiled.total_vars * 0.65,
    tabu: 19.6 + compiled.total_vars * 0.85,
    sqa: 28.4 + compiled.total_vars * 1.35,
    sbm: 9.2 + compiled.total_vars * 0.42,
    qpu: 42.0 + compiled.total_vars * 0.9,
  };

  const assignment: Record<string, number> = {};
  solved.bestBits.forEach((b, idx) => {
    assignment[`x[${idx}]`] = b;
  });

  const isFeasible = solved.bestEval.violations === 0;
  return {
    solver_name: catalogEntry.label,
    solver_key: chosenKey,
    category: catalogEntry.category,
    auto_selected: isAuto,
    auto_confidence: isAuto ? compiled.ml_recommendation?.confidence ?? {} : {},
    status: chosenKey === 'cpsat' ? (isFeasible ? 'OPTIMAL' : 'INFEASIBLE') : isFeasible ? 'FEASIBLE' : 'SUBOPTIMAL',
    is_feasible: isFeasible,
    objective_value: solved.bestEval.objective,
    qubo_energy: Number(solved.bestEval.energy.toFixed(4)),
    wall_time_sec: Number((baseTimesMs[chosenKey] / 1000).toFixed(4)),
    assignment,
    num_violations: solved.bestEval.violations,
    max_violation: solved.bestEval.maxViolation,
    solver_info: {
      mode: 'local-demo-engine',
      reads: req.reads ?? 100,
    },
  };
}

function buildMockBenchmark(req: BenchmarkRequest): BenchmarkResponse {
  const compiled = buildMockCompile({ code: req.code, penalty: req.penalty });
  const results: BenchmarkRow[] = req.solvers.map((solverKey) => {
    const res = buildMockSolve({
      code: req.code,
      solver: solverKey,
      penalty: req.penalty,
      reads: req.reads,
    });
    return {
      solver_key: solverKey,
      solver: res.solver_name,
      category: res.category,
      status: res.status,
      is_feasible: res.is_feasible,
      objective: res.objective_value,
      qubo_energy: res.qubo_energy,
      wall_time_sec: res.wall_time_sec,
      assignment: res.assignment,
      violations: res.num_violations,
    };
  });

  return {
    problem_name: compiled.problem_name,
    auto_recommended: compiled.ml_recommendation?.predicted_solver ?? 'cpsat',
    results,
  };
}

// ============================================================================
// Public API Client (Live Backend with Deterministic Demo Fallback)
// ============================================================================

export async function compileProblem(req: CompileRequest): Promise<CompileResponse> {
  const live = await tryFetchJson<CompileResponse>('/compile', req);
  if (live) return live;
  return buildMockCompile(req);
}

export async function verifyProblem(req: VerifyRequest): Promise<VerifyResponse> {
  const live = await tryFetchJson<VerifyResponse>('/verify', req);
  if (live) return live;
  return buildMockVerify(req);
}

export async function solveProblem(req: SolveRequest): Promise<SolveResponse> {
  const live = await tryFetchJson<SolveResponse>('/solve', req);
  if (live) return live;
  return buildMockSolve(req);
}

export async function benchmarkProblem(req: BenchmarkRequest): Promise<BenchmarkResponse> {
  const live = await tryFetchJson<BenchmarkResponse>('/benchmark', req);
  if (live) return live;
  return buildMockBenchmark(req);
}

export async function fetchModelMetadata(): Promise<ModelMetadata> {
  const live = await tryFetchJson<ModelMetadata>('/model-metadata');
  if (live) return live;
  return REAL_MODEL_METADATA;
}
