// The slow half of the poster: land dots and label positions. Only imported by
// getStaticProps in pages/map.js, so it runs at build time and never ships to
// the browser. It always matches data/flights.json because it's rebuilt from it.
import { geoContains } from "d3-geo";
import { feature } from "topojson-client";
import landTopo from "world-atlas/land-110m.json";
import placeLabels from "lib/placeLabels";
import {
  DOT_STEP,
  FORMATS,
  YEARS,
  dotRadius,
  posterGeometry,
  projectionFor,
} from "lib/posterGeometry";

const land = feature(landTopo, landTopo.objects.land);
const round = (n) => Math.round(n * 10) / 10;

// Each run of neighbouring dots becomes one line; the poster draws it with a
// dotted stroke, so thousands of dots are a single path
function landPath(format) {
  const projection = projectionFor(format);
  const [x0, y0, x1, y1] = FORMATS[format].map;
  const isLand = (x, y) => {
    const ll = projection.invert([x, y]);
    if (!ll) return false;
    // Points past the edge of the globe invert to somewhere else on it
    const [bx, by] = projection(ll);
    return Math.hypot(bx - x, by - y) <= 1 && geoContains(land, ll);
  };
  let d = "";
  for (let y = y0 + DOT_STEP / 2; y < y1; y += DOT_STEP) {
    let start = null;
    for (let x = x0 + DOT_STEP / 2; ; x += DOT_STEP) {
      const on = x < x1 && isLand(x, y);
      if (on && start === null) start = x;
      if (!on && start !== null) {
        // The extra 0.1 makes sure the last dot is drawn
        d += `M${start} ${y}h${x - DOT_STEP - start + 0.1}`;
        start = null;
      }
      if (x >= x1) break;
    }
  }
  return d;
}

function cityLabels(year, format) {
  const { arcs, visits } = posterGeometry(year, format);
  const { bounds, few, many } = FORMATS[format].labels;
  const cities = [...visits]
    .sort((a, b) => b.n - a.n)
    .filter((v, i, all) => all.findIndex((o) => o.city === v.city) === i);
  const { sizes, reach } = cities.length > 30 ? many : few;
  return placeLabels({
    labels: cities.map((v, i) => ({
      text: v.city,
      p: v.p,
      r: dotRadius(v.n),
      weight: v.n,
      major: i < 5,
      size: i < 5 ? sizes[0] : sizes[1],
    })),
    dots: visits.map((v) => ({ p: v.p, r: dotRadius(v.n) })),
    lines: arcs.flatMap((a) => a.points),
    bounds,
    reach,
  }).map(({ text, x, y, size, major, leader }) => ({
    text,
    x: round(x),
    y: round(y),
    size,
    major,
    leader: leader && leader.map((p) => p.map(round)),
  }));
}

let layouts;
export default function posterLayouts() {
  layouts ??= Object.fromEntries(
    Object.keys(FORMATS).map((format) => [
      format,
      {
        land: landPath(format),
        labels: Object.fromEntries(
          [null, ...YEARS].map((y) => [y ?? "all", cityLabels(y, format)])
        ),
      },
    ])
  );
  return layouts;
}
