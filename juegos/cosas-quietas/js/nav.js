// Caminos por el suelo de la tienda para los bots (rejilla de 35 cm y A*).
const C = 0.35;
export class Nav {
  constructor(boxes, W, D, pad = 0.36) {
    this.W = W; this.D = D; this.nx = Math.ceil(W / C); this.nz = Math.ceil(D / C); this.g = new Uint8Array(this.nx * this.nz); this.open = [];
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) {
      const x = -W / 2 + (i + 0.5) * C, z = -D / 2 + (j + 0.5) * C; let bad = Math.abs(x) > W / 2 - pad || Math.abs(z) > D / 2 - pad;
      if (!bad) for (const k of boxes) if (k[4] > 0.32 && k[1] < 1.5 && x > k[0] - pad && x < k[3] + pad && z > k[2] - pad && z < k[5] + pad) { bad = true; break; }
      this.g[j * this.nx + i] = bad ? 1 : 0;
    }
    // solo cuenta la zona conectada más grande
    const seen = new Uint8Array(this.g.length); let best = [];
    for (let s = 0; s < this.g.length; s++) { if (this.g[s] || seen[s]) continue; const q = [s]; seen[s] = 1; for (let h = 0; h < q.length; h++) for (const [n] of this.around(q[h])) if (!seen[n]) { seen[n] = 1; q.push(n); } if (q.length > best.length) best = q; }
    const ok = new Set(best); for (let s = 0; s < this.g.length; s++) if (!ok.has(s)) this.g[s] = 1; this.open = best;
  }
  around(s) { const i = s % this.nx, j = (s / this.nx) | 0, r = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { if (!a && !b) continue; const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= this.nx || y >= this.nz || this.g[y * this.nx + x]) continue; if (a && b && (this.g[j * this.nx + x] || this.g[y * this.nx + i])) continue; r.push([y * this.nx + x, a && b ? 1.414 : 1]); } return r; }
  at(s) { return [-this.W / 2 + (s % this.nx + 0.5) * C, -this.D / 2 + (((s / this.nx) | 0) + 0.5) * C]; }
  near(x, z) { const i = Math.floor((x + this.W / 2) / C), j = Math.floor((z + this.D / 2) / C); let best = -1, bd = 1e9; for (let r = 0; r < 9; r++) { for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= this.nx || q >= this.nz || this.g[q * this.nx + p]) continue; const [px, pz] = this.at(q * this.nx + p), d = (px - x) ** 2 + (pz - z) ** 2; if (d < bd) { bd = d; best = q * this.nx + p; } } if (best >= 0 && r > 0) break; } return best < 0 ? this.open[0] : best; }
  random(R) { return this.at(this.open[(R() * this.open.length) | 0]); }
  clear(ax, az, bx, bz) { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.16); for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / (n || 1), z = az + (bz - az) * k / (n || 1), i = Math.floor((x + this.W / 2) / C), j = Math.floor((z + this.D / 2) / C); if (i < 0 || j < 0 || i >= this.nx || j >= this.nz || this.g[j * this.nx + i]) return false; } return true; }
  path(ax, az, bx, bz) {
    const s = this.near(ax, az), e = this.near(bx, bz), n = this.g.length, cost = new Float32Array(n).fill(1e9), prev = new Int32Array(n).fill(-1), [ex, ez] = this.at(e), H = k => { const [x, z] = this.at(k); return Math.hypot(x - ex, z - ez) / C; };
    const heap = [[H(s), s]]; cost[s] = 0; const done = new Uint8Array(n);
    while (heap.length) {
      const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; for (let i = 0; ;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= heap[i][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } }
      const u = top[1]; if (u === e) break; if (done[u]) continue; done[u] = 1;
      for (const [v, w] of this.around(u)) { const c = cost[u] + w; if (c < cost[v]) { cost[v] = c; prev[v] = u; heap.push([c + H(v), v]); for (let i = heap.length - 1; i;) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } } }
    }
    const full = []; for (let k = e; k !== -1; k = prev[k]) full.unshift(this.at(k));
    const out = []; let i = 0; while (i < full.length - 1) { let j = full.length - 1; while (j > i + 1 && !this.clear(...full[i], ...full[j])) j--; out.push(full[j]); i = j; } // estira el hilo
    return out.length ? out : [this.at(e)];
  }
}
