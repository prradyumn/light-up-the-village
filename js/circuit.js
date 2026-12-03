// A tiny but real circuit solver (modified nodal analysis).
// Elements: resistors {kind:'R', a, b, R} and cells {kind:'V', a, b, V, r} where `a` is the + terminal.
// Returns node voltages and, for every element, the current flowing from a to b *through the outside
// circuit sense*: for resistors a→b, for cells the current leaving the + terminal (a) into the circuit.
export function solve(elems) {
  const ids = new Map(); const node = k => { if (!ids.has(k)) ids.set(k, ids.size); return ids.get(k); };
  // Cells get an internal node so their internal resistance is a normal resistor.
  const R = [], V = [];
  for (const e of elems) {
    if (e.kind === 'R') R.push({ e, a: node(e.a), b: node(e.b), G: 1 / Math.max(1e-6, e.R) });
    else if (e.kind === 'V') { const mid = node(e.id + '#in'); V.push({ e, p: mid, n: node(e.b), V: e.V }); R.push({ e, a: node(e.a), b: mid, G: 1 / Math.max(1e-6, e.r || 0.3), internal: true }); }
  }
  const n = ids.size; if (!n) return { I: new Map(), v: new Map() };
  const m = V.length, N = n - 1 + m; // node 0 is the reference
  const A = Array.from({ length: N }, () => new Float64Array(N + 1));
  const stamp = (i, j, g) => { if (i > 0 && j > 0) A[i - 1][j - 1] += g; };
  for (const r of R) { stamp(r.a, r.a, r.G); stamp(r.b, r.b, r.G); stamp(r.a, r.b, -r.G); stamp(r.b, r.a, -r.G); }
  for (let i = 1; i < n; i++) A[i - 1][i - 1] += 1e-9; // tiny leak to ground keeps floating parts solvable
  V.forEach((s, k) => { const row = n - 1 + k; if (s.p > 0) { A[s.p - 1][row] += 1; A[row][s.p - 1] += 1; } if (s.n > 0) { A[s.n - 1][row] -= 1; A[row][s.n - 1] -= 1; } A[row][N] = s.V; });
  // Gaussian elimination with partial pivoting.
  for (let c = 0; c < N; c++) {
    let p = c; for (let r = c + 1; r < N; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if (Math.abs(A[p][c]) < 1e-15) continue; [A[c], A[p]] = [A[p], A[c]];
    for (let r = 0; r < N; r++) if (r !== c) { const f = A[r][c] / A[c][c]; if (f) for (let k = c; k <= N; k++) A[r][k] -= f * A[c][k]; }
  }
  const x = new Float64Array(N); for (let i = 0; i < N; i++) x[i] = Math.abs(A[i][i]) > 1e-15 ? A[i][N] / A[i][i] : 0;
  const volt = i => (i > 0 ? x[i - 1] : 0);
  const I = new Map(), v = new Map();
  for (const [k, i] of ids) v.set(k, volt(i));
  for (const r of R) if (!r.internal) I.set(r.e.id, (volt(r.a) - volt(r.b)) * r.G);
  // For a cell, current out of + terminal into the circuit = current flowing from internal node to + terminal.
  for (const r of R) if (r.internal) I.set(r.e.id, (volt(r.b) - volt(r.a)) * r.G);
  return { I, v };
}
