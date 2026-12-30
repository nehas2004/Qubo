"""
Lightweight HTTP API bridge connecting the Qubo web frontend to the Python backend.
Uses only Python standard library http.server so zero extra packages are required.

Run from the repository root:
    python frontend/api_server.py
"""

from __future__ import annotations

import json
import os
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from src.dsl.compiler import QUBOCompiler
from src.dsl.parser import DSLParser
from src.dsl.verifier import QUBOVerifier
from src.features.set_a import extract_set_a_features
from src.models.selector import SolverSelector
from src.solvers import benchmark_solvers, get_solver, list_solvers

MODEL_META_PATH = ROOT_DIR / "models" / "solver_selector_metadata.json"


def _load_model_metadata() -> dict:
    if MODEL_META_PATH.exists():
        return json.loads(MODEL_META_PATH.read_text(encoding="utf-8"))
    return {}


def _ml_predict(compiled_qubo, set_a: dict, set_b: dict) -> dict | None:
    try:
        selector = SolverSelector()
        predicted = selector.predict(compiled_qubo)
        proba = selector.predict_proba(compiled_qubo)
        meta = _load_model_metadata()
        importances = meta.get("feature_importances", {})
        combined = {**set_a, **set_b}
        top_features = [
            {
                "name": k,
                "value": float(combined.get(k, 0.0)),
                "importance": float(importances.get(k, 0.0)),
            }
            for k in ["a_var_quadratic", "b_num_slack_vars", "b_num_constraints"]
        ]
        return {
            "predicted_solver": predicted,
            "confidence": {k: float(v) for k, v in proba.items()},
            "top_features": top_features,
        }
    except Exception:
        return None


class QuboAPIHandler(BaseHTTPRequestHandler):
    def _send_json(self, status: int, payload: dict) -> None:
        raw = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(raw)

    def do_OPTIONS(self) -> None:
        self._send_json(200, {"ok": True})

    def do_GET(self) -> None:
        if self.path == "/api/health":
            self._send_json(200, {"status": "ok"})
            return
        if self.path == "/api/model-metadata":
            self._send_json(200, _load_model_metadata())
            return
        self._send_json(404, {"error": "Not found"})

    def do_POST(self) -> None:
        length = int(self.headers.get("Content-Length", "0"))
        body = json.loads(self.rfile.read(length).decode("utf-8")) if length > 0 else {}
        code = body.get("code", "")
        penalty = body.get("penalty")

        try:
            parser = DSLParser()
            problem = parser.parse(code)

            if self.path == "/api/compile":
                compiler = QUBOCompiler(default_penalty=penalty)
                compiled = compiler.compile(problem)
                set_a = extract_set_a_features(compiled.matrix)
                set_b = compiled.set_b_features
                var_names = [f"x[{i}]" for i in range(compiled.num_orig_vars)] + [
                    f"s[{i}]" for i in range(compiled.num_slack_vars)
                ]
                self._send_json(
                    200,
                    {
                        "problem_name": problem.name,
                        "num_orig_vars": compiled.num_orig_vars,
                        "num_slack_vars": compiled.num_slack_vars,
                        "total_vars": int(compiled.matrix.shape[0]),
                        "penalty_multiplier": float(compiled.penalty_multiplier),
                        "constant_offset": float(compiled.constant_offset),
                        "num_constraints": len(problem.constraints),
                        "variable_names": var_names,
                        "matrix": compiled.matrix.tolist(),
                        "set_a": {k: float(v) for k, v in set_a.items()},
                        "set_b": {k: float(v) for k, v in set_b.items()},
                        "ml_recommendation": _ml_predict(compiled, set_a, set_b),
                    },
                )
                return

            if self.path == "/api/verify":
                max_vars = int(body.get("max_vars", 20))
                verifier = QUBOVerifier(max_brute_force_vars=max_vars)
                report = verifier.verify(problem, penalty=penalty)
                self._send_json(
                    200,
                    {
                        "problem_name": report.problem_name,
                        "is_valid": bool(report.is_valid),
                        "num_orig_vars": report.num_orig_vars,
                        "num_slack_vars": report.num_slack_vars,
                        "total_qubo_vars": report.total_qubo_vars,
                        "penalty_multiplier": float(report.penalty_multiplier),
                        "native_status": report.native_status,
                        "native_opt_obj": report.native_opt_obj,
                        "qubo_ground_energy": report.qubo_ground_energy,
                        "spectral_gap": report.spectral_gap,
                        "ground_state_feasible": bool(report.ground_state_feasible),
                        "num_ground_states": report.num_ground_states,
                        "all_feasible_count": report.all_feasible_count,
                        "all_infeasible_count": report.all_infeasible_count,
                        "exhaustively_verified": bool(report.exhaustively_verified),
                        "wall_time_sec": float(report.wall_time_sec),
                        "messages": list(report.messages),
                    },
                )
                return

            if self.path == "/api/solve":
                solver_req = str(body.get("solver", "cpsat")).lower()
                reads = body.get("reads")
                compiler = QUBOCompiler(default_penalty=penalty)
                compiled = compiler.compile(problem)
                auto_selected = solver_req == "auto"
                auto_conf = {}
                chosen_key = solver_req
                if auto_selected:
                    selector = SolverSelector()
                    chosen_key = selector.predict(compiled)
                    auto_conf = {k: float(v) for k, v in selector.predict_proba(compiled).items()}
                solver = get_solver(chosen_key)
                kwargs = {}
                if reads is not None:
                    kwargs["num_reads"] = int(reads)
                    kwargs["num_shots"] = int(reads)
                result = solver.solve(problem, compiled_qubo=compiled, penalty=penalty, **kwargs)
                desc = list_solvers().get(chosen_key, {})
                self._send_json(
                    200,
                    {
                        "solver_name": result.solver_name,
                        "solver_key": chosen_key,
                        "category": desc.get("category", "Classical Exact"),
                        "auto_selected": auto_selected,
                        "auto_confidence": auto_conf,
                        "status": result.status,
                        "is_feasible": bool(result.is_feasible),
                        "objective_value": result.objective_value,
                        "qubo_energy": result.qubo_energy,
                        "wall_time_sec": float(result.wall_time),
                        "assignment": result.assignment,
                        "num_violations": result.num_violations,
                        "max_violation": result.max_violation,
                        "solver_info": result.solver_info,
                    },
                )
                return

            if self.path == "/api/benchmark":
                solvers_list = body.get("solvers", ["cpsat", "sa", "tabu", "sqa", "sbm"])
                compiler = QUBOCompiler(default_penalty=penalty)
                compiled = compiler.compile(problem)
                set_a = extract_set_a_features(compiled.matrix)
                ml_info = _ml_predict(compiled, set_a, compiled.set_b_features)
                results = benchmark_solvers(problem, solvers=solvers_list, penalty=penalty)
                catalog = list_solvers()
                out_rows = []
                for idx, r in enumerate(results):
                    s_key = solvers_list[idx] if idx < len(solvers_list) else "cpsat"
                    out_rows.append(
                        {
                            "solver_key": s_key,
                            "solver": r.solver_name,
                            "category": catalog.get(s_key, {}).get("category", "Classical Exact"),
                            "status": r.status,
                            "is_feasible": bool(r.is_feasible),
                            "objective": r.objective_value,
                            "qubo_energy": r.qubo_energy,
                            "wall_time_sec": float(r.wall_time),
                            "assignment": r.assignment,
                            "violations": r.num_violations,
                        }
                    )
                self._send_json(
                    200,
                    {
                        "problem_name": problem.name,
                        "auto_recommended": ml_info["predicted_solver"] if ml_info else "cpsat",
                        "results": out_rows,
                    },
                )
                return

            self._send_json(404, {"error": "Unknown endpoint"})
        except Exception as exc:
            self._send_json(400, {"error": str(exc)})


def run() -> None:
    port = int(os.environ.get("QUBO_API_PORT", "8000"))
    server = ThreadingHTTPServer(("127.0.0.1", port), QuboAPIHandler)
    print(f"[Qubo API] Serving on http://127.0.0.1:{port}")
    server.serve_forever()


if __name__ == "__main__":
    run()
