import type { ModelMetadata, PresetProblem, SolverCatalogEntry } from '../types/qubo';

export const SOLVER_CATALOG: SolverCatalogEntry[] = [
  {
    id: 'cpsat',
    label: 'CP-SAT',
    category: 'Classical Exact',
    description: 'Google OR-Tools CP-SAT with lazy clause generation. Provable global optimum.',
    isQuantum: false,
  },
  {
    id: 'sa',
    label: 'Simulated Annealing',
    category: 'Classical Heuristic',
    description: 'dwave-neal thermal Markov Chain Monte Carlo with geometric cooling.',
    isQuantum: false,
  },
  {
    id: 'tabu',
    label: 'Tabu Search',
    category: 'Classical Local Search',
    description: 'dwave-tabu neighborhood exploration with adaptive tabu tenure memory.',
    isQuantum: false,
  },
  {
    id: 'sqa',
    label: 'Simulated Quantum Annealing',
    category: 'Quantum-Inspired',
    description: 'Path-Integral Monte Carlo with Trotter slices and transverse field tunneling.',
    isQuantum: true,
  },
  {
    id: 'sbm',
    label: 'Simulated Bifurcation',
    category: 'Quantum-Inspired',
    description: 'Ballistic Simulated Bifurcation Machine (Kerr parametric oscillator network).',
    isQuantum: true,
  },
  {
    id: 'qpu',
    label: 'D-Wave QPU',
    category: 'Quantum Hardware',
    description: 'D-Wave Advantage superconducting flux qubit quantum annealer (cloud queue).',
    isQuantum: true,
    requiresHardware: true,
  },
];

export const REAL_MODEL_METADATA: ModelMetadata = {
  label_names: ['cpsat', 'sa', 'sbm'],
  feature_names: [
    'a_num_vars',
    'a_num_linear_nonzero',
    'a_num_quadratic_nonzero',
    'a_mean_linear',
    'a_var_linear',
    'a_mean_quadratic',
    'a_var_quadratic',
    'a_mean_all',
    'a_var_all',
    'b_num_orig_vars',
    'b_num_slack_vars',
    'b_total_vars',
    'b_slack_ratio',
    'b_num_constraints',
    'b_num_eq_constraints',
    'b_num_ineq_constraints',
    'b_constraints_per_var',
    'b_penalty_multiplier',
    'b_penalty_to_obj_max_ratio',
    'b_penalty_to_obj_mean_ratio',
    'b_graph_density_native',
    'b_graph_density_qubo',
    'b_graph_mean_degree',
    'b_graph_max_degree',
  ],
  test_accuracy: 0.8875,
  cv_accuracy_mean: 0.8775297619047618,
  cv_accuracy_std: 0.02632167116445868,
  feature_importances: {
    a_num_vars: 0.011307045817375183,
    a_num_linear_nonzero: 0.010059733875095844,
    a_num_quadratic_nonzero: 0.01738760620355606,
    a_mean_linear: 0.011207601986825466,
    a_var_linear: 0.0,
    a_mean_quadratic: 0.01408986747264862,
    a_var_quadratic: 0.28093433380126953,
    a_mean_all: 0.011791571043431759,
    a_var_all: 0.0851835384964943,
    b_num_orig_vars: 0.008614031597971916,
    b_num_slack_vars: 0.17821760475635529,
    b_total_vars: 0.008460449054837227,
    b_slack_ratio: 0.009499059058725834,
    b_num_constraints: 0.1668013334274292,
    b_num_eq_constraints: 0.01567603275179863,
    b_num_ineq_constraints: 0.016086110845208168,
    b_constraints_per_var: 0.04999077692627907,
    b_penalty_multiplier: 0.009830599650740623,
    b_penalty_to_obj_max_ratio: 0.015244840644299984,
    b_penalty_to_obj_mean_ratio: 0.03451915085315704,
    b_graph_density_native: 0.011973865330219269,
    b_graph_density_qubo: 0.010681593790650368,
    b_graph_mean_degree: 0.012305418960750103,
    b_graph_max_degree: 0.010137790814042091,
  },
};

export const PRESET_PROBLEMS: PresetProblem[] = [
  {
    id: 'max_cut_6nodes',
    label: 'Max-Cut',
    filename: 'max_cut_6nodes.opt',
    category: 'Unconstrained Graph',
    description: 'Partition 6 nodes into two sets to maximize cut edges (optimum = 5).',
    code: `# Max-Cut Problem on a 6-Node Graph
# Graph edges (weight=1): 0-1, 0-2, 1-3, 2-3, 2-4, 3-5, 4-5
# Max cut = 5 (optimal partition: {0,3,4} vs {1,2,5})

PROBLEM: MaxCut6Nodes

VARIABLES:
    binary x[6]

OBJECTIVE:
    MAXIMIZE
        x[0] + x[1] - 2*x[0]*x[1]
      + x[0] + x[2] - 2*x[0]*x[2]
      + x[1] + x[3] - 2*x[1]*x[3]
      + x[2] + x[3] - 2*x[2]*x[3]
      + x[2] + x[4] - 2*x[2]*x[4]
      + x[3] + x[5] - 2*x[3]*x[5]
      + x[4] + x[5] - 2*x[4]*x[5]

# No constraints: pure unconstrained QUBO`,
  },
  {
    id: 'knapsack_8items',
    label: 'Knapsack',
    filename: 'knapsack_8items.opt',
    category: 'Inequality Constrained',
    description: '8-item 0/1 knapsack maximizing total value subject to weight <= 20.',
    code: `# Knapsack Problem - 8 Items
# Maximize total item value subject to weight capacity <= 20.

PROBLEM: Knapsack8Items

VARIABLES:
    binary x[8]

OBJECTIVE:
    MAXIMIZE 18*x[0] + 12*x[1] + 10*x[2] + 7*x[3] + 15*x[4] + 8*x[5] + 11*x[6] + 5*x[7]

CONSTRAINTS:
    weight_limit: 10*x[0] + 4*x[1] + 3*x[2] + 1*x[3] + 9*x[4] + 2*x[5] + 8*x[6] + 2*x[7] <= 20`,
  },
  {
    id: 'job_shop_3x3',
    label: 'Job Shop Scheduling',
    filename: 'job_shop_3x3.opt',
    category: 'Scheduling / One-Hot',
    description: '3 jobs across 3 time slots with one-hot and single-machine capacity limits.',
    code: `# 3-Job 3-TimeSlot Flexible Scheduling Problem (Job Shop Archetype)
# Assign 3 tasks to 3 discrete time slots (t=0, t=1, t=2)

PROBLEM: JobShop3x3

VARIABLES:
    binary x[9]

OBJECTIVE:
    MINIMIZE 1*x[0] + 2*x[1] + 3*x[2] + 1*x[3] + 2*x[4] + 3*x[5] + 1*x[6] + 2*x[7] + 3*x[8]

CONSTRAINTS:
    job1_assigned: x[0] + x[1] + x[2] == 1
    job2_assigned: x[3] + x[4] + x[5] == 1
    job3_assigned: x[6] + x[7] + x[8] == 1

    slot0_capacity: x[0] + x[3] + x[6] <= 1
    slot1_capacity: x[1] + x[4] + x[7] <= 1
    slot2_capacity: x[2] + x[5] + x[8] <= 1`,
  },
  {
    id: 'graph_color_5nodes',
    label: 'Graph Coloring',
    filename: 'graph_color_5nodes.opt',
    category: 'Constraint Satisfaction',
    description: '3-color a 5-node graph with 5 one-hot and 18 edge conflict constraints.',
    code: `# Graph 3-Coloring Problem (5 Nodes, 3 Colors)
# Graph edges: 0-1, 0-2, 1-2, 1-3, 2-4, 3-4

PROBLEM: GraphColor5Nodes3Colors

VARIABLES:
    binary x[15]

OBJECTIVE:
    MINIMIZE x[0]+x[1]+x[2]+x[3]+x[4]+x[5]+x[6]+x[7]+x[8]+x[9]+x[10]+x[11]+x[12]+x[13]+x[14]

CONSTRAINTS:
    v0_color: x[0]  + x[1]  + x[2]  == 1
    v1_color: x[3]  + x[4]  + x[5]  == 1
    v2_color: x[6]  + x[7]  + x[8]  == 1
    v3_color: x[9]  + x[10] + x[11] == 1
    v4_color: x[12] + x[13] + x[14] == 1

    e01_red:   x[0] + x[3] <= 1
    e01_green: x[1] + x[4] <= 1
    e01_blue:  x[2] + x[5] <= 1
    e02_red:   x[0] + x[6] <= 1
    e02_green: x[1] + x[7] <= 1
    e02_blue:  x[2] + x[8] <= 1
    e12_red:   x[3] + x[6] <= 1
    e12_green: x[4] + x[7] <= 1
    e12_blue:  x[5] + x[8] <= 1
    e13_red:   x[3] + x[9]  <= 1
    e13_green: x[4] + x[10] <= 1
    e13_blue:  x[5] + x[11] <= 1
    e24_red:   x[6]  + x[12] <= 1
    e24_green: x[7]  + x[13] <= 1
    e24_blue:  x[8]  + x[14] <= 1
    e34_red:   x[9]  + x[12] <= 1
    e34_green: x[10] + x[13] <= 1
    e34_blue:  x[11] + x[14] <= 1`,
  },
  {
    id: 'set_cover_6elems',
    label: 'Set Cover',
    filename: 'set_cover_6elems.opt',
    category: 'Covering Problem',
    description: 'Minimum-cost subset of 5 sets covering all 6 elements {A..F}.',
    code: `# Set Cover Problem (6 Elements, 5 Candidate Sets)
# Optimal cost = 8 (S0 + S3 + S4)

PROBLEM: SetCover6Elements

VARIABLES:
    binary x[5]

OBJECTIVE:
    MINIMIZE 3*x[0] + 5*x[1] + 2*x[2] + 4*x[3] + 1*x[4]

CONSTRAINTS:
    cover_A: x[0] + x[3] >= 1
    cover_B: x[0] + x[1] >= 1
    cover_C: x[0] + x[2] >= 1
    cover_D: x[1] + x[3] >= 1
    cover_E: x[1] + x[4] >= 1
    cover_F: x[2] + x[3] + x[4] >= 1`,
  },
  {
    id: 'toy_scheduling',
    label: 'Toy Scheduling',
    filename: 'toy_scheduling.opt',
    category: 'Small Verification',
    description: '2-job 2-slot scheduling problem suitable for exhaustive state-space verification.',
    code: `# Toy 2-Job 2-TimeSlot Scheduling Problem
# Minimize completion time while avoiding t=0 collision

PROBLEM: ToyScheduling

VARIABLES:
    binary x[4]

OBJECTIVE:
    MINIMIZE 1*x[0] + 2*x[1] + 1*x[2] + 2*x[3]

CONSTRAINTS:
    job1_assigned: x[0] + x[1] == 1
    job2_assigned: x[2] + x[3] == 1
    no_overlap_t0: x[0] + x[2] <= 1`,
  },
  {
    id: 'dense_maxcut_qa',
    label: 'Dense Max-Cut',
    filename: 'dense_maxcut_qa.opt',
    category: 'Quantum-Friendly Ising',
    description: '14-node ~70% density Max-Cut with 64 edges and zero slack overhead.',
    code: `# Dense Max-Cut on a 14-Node Graph (High Edge Density ~70%)
# Pure unconstrained QUBO (ideal for SA / SBM / SQA)

PROBLEM: DenseMaxCut14Nodes

VARIABLES:
    binary x[14]

OBJECTIVE:
    MAXIMIZE
        x[0]  + x[1]  - 2*x[0]*x[1]
      + x[0]  + x[2]  - 2*x[0]*x[2]
      + x[0]  + x[3]  - 2*x[0]*x[3]
      + x[0]  + x[5]  - 2*x[0]*x[5]
      + x[0]  + x[6]  - 2*x[0]*x[6]
      + x[0]  + x[7]  - 2*x[0]*x[7]
      + x[0]  + x[9]  - 2*x[0]*x[9]
      + x[0]  + x[11] - 2*x[0]*x[11]
      + x[0]  + x[12] - 2*x[0]*x[12]
      + x[1]  + x[2]  - 2*x[1]*x[2]
      + x[1]  + x[4]  - 2*x[1]*x[4]
      + x[1]  + x[5]  - 2*x[1]*x[5]
      + x[1]  + x[6]  - 2*x[1]*x[6]
      + x[1]  + x[8]  - 2*x[1]*x[8]
      + x[1]  + x[9]  - 2*x[1]*x[9]
      + x[1]  + x[10] - 2*x[1]*x[10]
      + x[1]  + x[13] - 2*x[1]*x[13]
      + x[2]  + x[3]  - 2*x[2]*x[3]
      + x[2]  + x[4]  - 2*x[2]*x[4]
      + x[2]  + x[6]  - 2*x[2]*x[6]
      + x[2]  + x[7]  - 2*x[2]*x[7]
      + x[2]  + x[8]  - 2*x[2]*x[8]
      + x[2]  + x[10] - 2*x[2]*x[10]
      + x[2]  + x[11] - 2*x[2]*x[11]
      + x[2]  + x[13] - 2*x[2]*x[13]
      + x[3]  + x[4]  - 2*x[3]*x[4]
      + x[3]  + x[5]  - 2*x[3]*x[5]
      + x[3]  + x[7]  - 2*x[3]*x[7]
      + x[3]  + x[8]  - 2*x[3]*x[8]
      + x[3]  + x[9]  - 2*x[3]*x[9]
      + x[3]  + x[11] - 2*x[3]*x[11]
      + x[3]  + x[12] - 2*x[3]*x[12]
      + x[3]  + x[13] - 2*x[3]*x[13]
      + x[4]  + x[6]  - 2*x[4]*x[6]
      + x[4]  + x[7]  - 2*x[4]*x[7]
      + x[4]  + x[9]  - 2*x[4]*x[9]
      + x[4]  + x[10] - 2*x[4]*x[10]
      + x[4]  + x[11] - 2*x[4]*x[11]
      + x[4]  + x[12] - 2*x[4]*x[12]
      + x[5]  + x[6]  - 2*x[5]*x[6]
      + x[5]  + x[8]  - 2*x[5]*x[8]
      + x[5]  + x[10] - 2*x[5]*x[10]
      + x[5]  + x[12] - 2*x[5]*x[12]
      + x[5]  + x[13] - 2*x[5]*x[13]
      + x[6]  + x[8]  - 2*x[6]*x[8]
      + x[6]  + x[9]  - 2*x[6]*x[9]
      + x[6]  + x[11] - 2*x[6]*x[11]
      + x[6]  + x[12] - 2*x[6]*x[12]
      + x[6]  + x[13] - 2*x[6]*x[13]
      + x[7]  + x[8]  - 2*x[7]*x[8]
      + x[7]  + x[9]  - 2*x[7]*x[9]
      + x[7]  + x[10] - 2*x[7]*x[10]
      + x[7]  + x[12] - 2*x[7]*x[12]
      + x[7]  + x[13] - 2*x[7]*x[13]
      + x[8]  + x[10] - 2*x[8]*x[10]
      + x[8]  + x[11] - 2*x[8]*x[11]
      + x[8]  + x[12] - 2*x[8]*x[12]
      + x[8]  + x[13] - 2*x[8]*x[13]
      + x[9]  + x[10] - 2*x[9]*x[10]
      + x[9]  + x[12] - 2*x[9]*x[12]
      + x[9]  + x[13] - 2*x[9]*x[13]
      + x[10] + x[11] - 2*x[10]*x[11]
      + x[10] + x[13] - 2*x[10]*x[13]
      + x[11] + x[12] - 2*x[11]*x[12]
      + x[11] + x[13] - 2*x[11]*x[13]
      + x[12] + x[13] - 2*x[12]*x[13]`,
  },
];
