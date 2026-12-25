// Finds a spot for every label on a crowded map. Each label tries positions
// around its dot, near ones first, and never covers a dot or another label.
// A label with no free spot pushes out the lightest ones in its way, which then
// look for a new spot, until everything fits or MAX_MOVES runs out.
const CHAR = 0.56; // average glyph width in ems
const GAP = 3;
const MAX_MOVES = 1200;
const TIDY_ROUNDS = 4;
const ANGLES = Array.from({ length: 24 }, (_, i) => (i * Math.PI) / 12);

const overlaps = (a, b) =>
  a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

const side = (a, b, p) =>
  (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
const crosses = ([a, b], [c, d]) =>
  side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;

function lineHitsBox([a, b], box) {
  if (
    Math.max(a[0], b[0]) < box.x0 ||
    Math.min(a[0], b[0]) > box.x1 ||
    Math.max(a[1], b[1]) < box.y0 ||
    Math.min(a[1], b[1]) > box.y1
  )
    return false;
  for (let i = 0; i <= 20; i++) {
    const x = a[0] + ((b[0] - a[0]) * i) / 20;
    const y = a[1] + ((b[1] - a[1]) * i) / 20;
    if (x > box.x0 && x < box.x1 && y > box.y0 && y < box.y1) return true;
  }
  return false;
}

// Counts points inside a box in constant time from a running-total grid
const CELL = 4;
function pointCounter(points, [x0, y0, x1, y1]) {
  const cols = Math.ceil((x1 - x0) / CELL) + 1;
  const rows = Math.ceil((y1 - y0) / CELL) + 1;
  const sum = new Uint32Array(cols * rows);
  points.forEach(([x, y]) => {
    const c = Math.floor((x - x0) / CELL) + 1;
    const r = Math.floor((y - y0) / CELL) + 1;
    if (c > 0 && r > 0 && c < cols && r < rows) sum[r * cols + c]++;
  });
  for (let r = 1; r < rows; r++)
    for (let c = 1; c < cols; c++)
      sum[r * cols + c] +=
        sum[r * cols + c - 1] +
        sum[(r - 1) * cols + c] -
        sum[(r - 1) * cols + c - 1];
  const at = (x, y) =>
    sum[Math.round((y - y0) / CELL) * cols + Math.round((x - x0) / CELL)];
  return (b) =>
    at(b.x1, b.y1) - at(b.x0, b.y1) - at(b.x1, b.y0) + at(b.x0, b.y0);
}

function candidates(label, dots, countIn, bounds, reach) {
  const [px, py] = label.p;
  const w = label.text.length * label.size * CHAR;
  const h = label.size;
  const found = [];
  for (let d = label.r + 5; d <= reach; d += d < 30 ? 5 : 10) {
    ANGLES.forEach((t) => {
      const ux = Math.cos(t);
      const uy = Math.sin(t);
      // Centre the text so its nearest edge sits about d away from the dot
      const cx = px + ux * (d + w / 2);
      const cy = py + uy * (d + h / 2);
      const box = {
        x0: cx - w / 2 - GAP,
        x1: cx + w / 2 + GAP,
        y0: cy - h / 2 - GAP / 2,
        y1: cy + h / 2 + GAP / 2,
      };
      if (
        box.x0 < bounds[0] ||
        box.y0 < bounds[1] ||
        box.x1 > bounds[2] ||
        box.y1 > bounds[3]
      )
        return;
      const covers = dots.some(
        ({ p, r }) =>
          p[0] > box.x0 - r &&
          p[0] < box.x1 + r &&
          p[1] > box.y0 - r &&
          p[1] < box.y1 + r
      );
      if (covers) return;
      const end = [
        Math.min(Math.max(px, box.x0), box.x1),
        Math.min(Math.max(py, box.y0), box.y1),
      ];
      const gap = Math.hypot(end[0] - px, end[1] - py) - label.r;
      const busy = countIn(box);
      found.push({
        ...label,
        x: cx,
        y: cy + h * 0.35,
        box,
        leader: gap > 9 ? [label.p, end] : null,
        cost: gap + Math.min(busy, 12) * 1.5 + (uy > 0.1 ? 2 : 0),
      });
    });
  }
  return found.sort((a, b) => a.cost - b.cost);
}

const conflicts = (a, b) =>
  overlaps(a.box, b.box) ||
  (a.leader && lineHitsBox(a.leader, b.box)) ||
  (b.leader && lineHitsBox(b.leader, a.box)) ||
  (a.leader && b.leader && crosses(a.leader, b.leader));

export default function placeLabels({ labels, dots, lines, bounds, reach }) {
  const countIn = pointCounter(lines, bounds);
  const spots = labels.map((l) => candidates(l, dots, countIn, bounds, reach));
  const placed = new Map();
  const pushes = labels.map(() => 0);
  const queue = labels.map((_, i) => i).filter((i) => spots[i].length);
  let best = null;

  for (let move = 0; queue.length && move < MAX_MOVES; move++) {
    const i = queue.shift();
    let pick = null;
    for (const spot of spots[i]) {
      if (pick && spot.cost >= pick.score) break;
      let score = spot.cost;
      const out = [];
      for (const [j, other] of placed) {
        if (!conflicts(spot, other)) continue;
        out.push(j);
        // Harder to push out again, so labels don't swap back and forth
        score += 200 + labels[j].weight * 10 + pushes[j] * 60;
        if (pick && score >= pick.score) break;
      }
      if (!pick || score < pick.score) pick = { spot, out, score };
    }
    pick.out.forEach((j) => {
      placed.delete(j);
      pushes[j]++;
      queue.push(j);
    });
    placed.set(i, pick.spot);

    const missing = queue.reduce((s, j) => s + 1 + labels[j].weight, 0);
    if (!best || missing < best.missing)
      best = { missing, placed: new Map(placed) };
  }

  return [...tidy(best ? best.placed : placed, spots).values()];
}

// Pulls far-flung labels in: tries nearer spots for the worst ones, rehoming
// whatever was in the way, and keeps a change only if the whole map improves
const strain = (spot) => spot.cost ** 1.6;
const isFree = (spot, placed) => {
  for (const other of placed.values()) if (conflicts(spot, other)) return false;
  return true;
};

function tidy(placed, spots) {
  let current = placed;
  for (let round = 0; round < TIDY_ROUNDS; round++) {
    let changed = false;
    const worst = [...current.keys()].sort(
      (a, b) => current.get(b).cost - current.get(a).cost
    );
    for (const i of worst) {
      const was = current.get(i);
      const nearer = spots[i].filter((c) => c.cost < was.cost).slice(0, 40);
      for (const spot of nearer) {
        const next = new Map(current);
        next.delete(i);
        const moved = [...next.keys()].filter((j) =>
          conflicts(spot, next.get(j))
        );
        if (moved.length > 3) continue;
        let gain = strain(was) - strain(spot);
        moved.forEach((j) => next.delete(j));
        next.set(i, spot);
        const settled = moved.every((j) => {
          const old = strain(current.get(j));
          const home = spots[j].find(
            (c) => strain(c) - old >= gain || isFree(c, next)
          );
          if (!home || strain(home) - old >= gain) return false;
          gain -= strain(home) - old;
          next.set(j, home);
          return true;
        });
        if (settled && gain > 0.01) {
          current = next;
          changed = true;
          break;
        }
      }
    }
    if (!changed) break;
  }
  return current;
}
