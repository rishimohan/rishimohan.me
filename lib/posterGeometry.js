import { geoNaturalEarth1 } from "d3-geo";
import data from "data/flights.json";

// Spacing of the dots that draw the land
export const DOT_STEP = 9;

export const FORMATS = {
  portrait: {
    label: "Portrait · 1080×1350",
    short: "Portrait",
    w: 1080,
    h: 1350,
    map: [0, 230, 1080, 930],
    // City labels stay inside this box, clear of the title and stats
    labels: {
      bounds: [16, 290, 1064, 880],
      few: { sizes: [20, 15], reach: 190 },
      many: { sizes: [20, 13], reach: 260 },
    },
  },
  landscape: {
    label: "Landscape · 1200×630",
    short: "Landscape",
    w: 1200,
    h: 630,
    map: [430, 30, 1200, 600],
    labels: {
      bounds: [440, 80, 1188, 600],
      few: { sizes: [16, 12], reach: 150 },
      many: { sizes: [15, 10], reach: 220 },
    },
  },
};

export const journeys = [
  ...data.flights.map((f) => ({ ...f, mode: "flight" })),
  ...(data.trains || []).map((t) => ({
    ...t,
    mode: "train",
    airline: t.operator,
  })),
];
export const YEARS = [...new Set(journeys.map((j) => j.year))].sort();

export const place = (j, code) =>
  (j.mode === "flight" ? data.airports : data.stations)[code];
export const dotRadius = (n) => Math.min(2.4 + Math.sqrt(n) * 0.8, 6.5);

// Frame the whole travel history so every year shares the same map
export function projectionFor(format) {
  const [x0, y0, x1, y1] = FORMATS[format].map;
  return geoNaturalEarth1().fitExtent(
    [
      [x0 + 40, y0 + 70],
      [x1 - 40, y1 - 50],
    ],
    {
      type: "MultiPoint",
      coordinates: journeys.flatMap((j) =>
        [j.from, j.to].map((c) => [place(j, c).lng, place(j, c).lat])
      ),
    }
  );
}

export const journeysIn = (year) =>
  year ? journeys.filter((j) => j.year === year) : journeys;

// Where the routes and city dots go for one view of the poster
export function posterGeometry(year, format) {
  const projection = projectionFor(format);
  const xy = (j, c) => projection([place(j, c).lng, place(j, c).lat]);
  const routes = {};
  const visits = {};
  journeysIn(year).forEach((j) => {
    const k = `${j.mode}:${[j.from, j.to].sort().join("-")}`;
    routes[k] = routes[k] || { j, count: 0 };
    routes[k].count++;
    [j.from, j.to].forEach((c) => {
      const vk = `${j.mode}:${c}`;
      visits[vk] = visits[vk] || {
        p: xy(j, c),
        mode: j.mode,
        n: 0,
        city: place(j, c).city,
      };
      visits[vk].n++;
    });
  });

  const arcs = Object.entries(routes).map(([k, { j, count }]) => {
    const [ax, ay] = xy(j, j.from);
    const [bx, by] = xy(j, j.to);
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    const bend = Math.min(len * (j.mode === "flight" ? 0.25 : 0.08), 110);
    const sign = ax < bx ? -1 : 1;
    const cx = (ax + bx) / 2 + (sign * -dy * bend) / len;
    const cy = (ay + by) / 2 + (sign * dx * bend) / len;
    return {
      key: k,
      mode: j.mode,
      count,
      d: `M${ax},${ay} Q${cx},${cy} ${bx},${by}`,
      from: [ax, ay],
      to: [bx, by],
      points: Array.from({ length: 41 }, (_, i) => {
        const t = i / 40;
        const u = 1 - t;
        return [
          u * u * ax + 2 * u * t * cx + t * t * bx,
          u * u * ay + 2 * u * t * cy + t * t * by,
        ];
      }),
    };
  });

  return { arcs, visits: Object.values(visits) };
}
