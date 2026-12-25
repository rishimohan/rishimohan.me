import { forwardRef, useMemo } from "react";
import {
  DOT_STEP,
  FORMATS,
  YEARS,
  dotRadius,
  journeys,
  journeysIn,
  place,
  posterGeometry,
} from "lib/posterGeometry";
import Flag, { countryName } from "components/flag";

// System font stack so the exported PNG looks the same as the preview
export const FONT_CSS =
  "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&display=swap";
const FONT =
  "'Bricolage Grotesque', -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Inter', 'Helvetica Neue', Arial, sans-serif";

const COLORS = {
  bg: "#07080b",
  land: "#3d4250",
  text: "#f5f5f7",
  muted: "#8a8d96",
  label: "#c4c7d0",
  faint: "#444856",
  flightA: "#ff8a3d",
  flightB: "#ff4f8b",
  train: "#38d6ff",
};

// Soft coloured light behind the map
const GLOWS = [
  {
    id: "tp-glow-a",
    color: "#ff7a3d",
    x: "95%",
    y: "0%",
    r: "60%",
    opacity: 0.34,
  },
  {
    id: "tp-glow-b",
    color: "#7a5cff",
    x: "0%",
    y: "35%",
    r: "60%",
    opacity: 0.26,
  },
  {
    id: "tp-glow-c",
    color: "#ff4f8b",
    x: "100%",
    y: "100%",
    r: "55%",
    opacity: 0.24,
  },
  {
    id: "tp-glow-d",
    color: "#38d6ff",
    x: "15%",
    y: "105%",
    r: "45%",
    opacity: 0.16,
  },
];

const km = (n) => Math.round(n).toLocaleString("en-US");

// Countries in the order I first reached them, with the year of that visit
const firstVisit = {};
[...journeys]
  .sort((a, b) => a.year - b.year)
  .forEach((j) =>
    [j.from, j.to].forEach((c) => {
      firstVisit[place(j, c).country] ??= j.year;
    })
  );

const tally = (items) => {
  const counts = {};
  items.forEach((i) => (counts[i] = (counts[i] || 0) + 1));
  return Object.entries(counts).sort((a, b) => b[1] - a[1]);
};

// Rough block time: cruising speed plus half an hour for climb and descent
const flightHours = (j) => j.distanceKm / 830 + 0.5;

function stats(list) {
  const flights = list.filter((j) => j.mode === "flight");
  const ends = (js) => js.flatMap((j) => [place(j, j.from), place(j, j.to)]);
  const visited = new Set(ends(list).map((p) => p.country));
  const longest = [...flights].sort((a, b) => b.distanceKm - a.distanceKm)[0];
  return {
    flights: flights.length,
    trains: list.length - flights.length,
    distance: list.reduce((s, j) => s + j.distanceKm, 0),
    hours: Math.round(flights.reduce((s, j) => s + flightHours(j), 0)),
    cities: new Set(ends(list).map((p) => p.city)).size,
    countries: Object.keys(firstVisit).filter((c) => visited.has(c)),
    topRoute: tally(
      list.map((j) =>
        [place(j, j.from).city, place(j, j.to).city].sort().join(" ⇄ ")
      )
    )[0],
    airline: tally(flights.map((j) => j.airline).filter(Boolean))[0],
    airport: tally(ends(flights).map((p) => p.city))[0],
    busiest: tally(list.map((j) => j.year))[0],
    longest: longest && {
      label: `${place(longest, longest.from).city} → ${
        place(longest, longest.to).city
      }`,
      km: longest.distanceKm,
    },
  };
}

function Stat({ x, y, value, unit, label, size = 64 }) {
  const labelSize = Math.max(Math.min(Math.round(size * 0.3), 26), 15);
  return (
    <g>
      <text
        x={x}
        y={y}
        fill="url(#tp-metal)"
        fontSize={size}
        fontWeight={700}
        letterSpacing={-size * 0.035}
      >
        {value}
        {unit && (
          <tspan
            fontSize={size * 0.36}
            fontWeight={600}
            fill={COLORS.muted}
            dx={size * 0.08}
            letterSpacing={0}
          >
            {unit}
          </tspan>
        )}
      </text>
      <text
        x={x}
        y={y + size * 0.28 + labelSize + 4}
        fill={COLORS.muted}
        fontSize={labelSize}
        fontWeight={500}
      >
        {label}
      </text>
    </g>
  );
}

function Fact({ x, y, label, value, flags, size = 26 }) {
  const labelSize = size * 0.69;
  const flagW = size * 1.15;
  return (
    <g>
      <text
        x={x}
        y={y}
        fill={COLORS.muted}
        fontSize={labelSize}
        fontWeight={600}
        letterSpacing={labelSize * 0.08}
      >
        {label.toUpperCase()}
      </text>
      {flags?.map((code, i) => (
        <Flag
          key={code}
          code={code}
          x={x + i * (flagW + size * 0.35)}
          y={y + size * 0.52}
          w={flagW}
        />
      ))}
      {value && (
        <text
          x={x + (flags ? flags.length * (flagW + size * 0.35) + 2 : 0)}
          y={y + size * 1.3}
          fill={COLORS.text}
          fontSize={size}
          fontWeight={600}
        >
          {value}
        </text>
      )}
    </g>
  );
}

function FlagGrid({ codes, x, y, w, gap, max, alignRight }) {
  // Even rows, so a last flag never sits alone
  const perRow = Math.ceil(codes.length / Math.ceil(codes.length / max));
  return codes.map((code, i) => {
    const row = Math.floor(i / perRow);
    const inRow = Math.min(perRow, codes.length - row * perRow);
    const width = inRow * (w + gap) - gap;
    return (
      <Flag
        key={code}
        code={code}
        x={(alignRight ? x - width : x) + (i % perRow) * (w + gap)}
        y={y + row * ((w * 2) / 3 + gap)}
        w={w}
      />
    );
  });
}

const TravelPoster = forwardRef(function TravelPoster(
  { year, format = "portrait", layout },
  ref
) {
  const f = FORMATS[format];
  const s = useMemo(() => stats(journeysIn(year)), [year]);
  const { arcs, visits } = useMemo(
    () => posterGeometry(year, format),
    [year, format]
  );
  const title = year ? String(year) : "All time";
  const subtitle = year
    ? "My year in travel"
    : `My travels · ${YEARS[0]}–${YEARS[YEARS.length - 1]}`;
  // Worked out at build time, see lib/posterLayout.js
  const { land, labels } = layout[format];
  const cityLabels = labels[year ?? "all"];

  const portrait = format === "portrait";
  const pad = portrait ? 72 : 56;

  const hero = {
    value: km(s.distance),
    unit: "km",
    label: `${(s.distance / 40075).toFixed(1)}× around the Earth · ≈${km(
      s.hours
    )} hours in the air`,
  };
  const row = [
    { value: s.flights, label: s.flights === 1 ? "flight" : "flights" },
    { value: s.trains, label: s.trains === 1 ? "train ride" : "train rides" },
    {
      value: s.countries.length,
      label: s.countries.length === 1 ? "country" : "countries",
    },
    { value: s.cities, label: "cities" },
  ];

  // The data starts in the first year, so nothing in it counts as new
  const fresh =
    year && year !== YEARS[0]
      ? s.countries.filter((c) => firstVisit[c] === year)
      : [];
  const facts = [
    s.topRoute && {
      label: "Top route",
      value: `${s.topRoute[0]} ×${s.topRoute[1]}`,
    },
    s.longest && {
      label: "Longest flight",
      value: `${s.longest.label} · ${km(s.longest.km)} km`,
    },
    s.airline && {
      label: "Most flown airline",
      value: `${s.airline[0]} · ${s.airline[1]} ${
        s.airline[1] === 1 ? "flight" : "flights"
      }`,
    },
    fresh.length && {
      label: fresh.length === 1 ? "New country" : "New countries",
      flags: fresh,
      value: fresh.length <= 2 ? fresh.map(countryName).join(", ") : null,
    },
    !year &&
      s.busiest && {
        label: "Busiest year",
        value: `${s.busiest[0]} · ${s.busiest[1]} journeys`,
      },
    s.airport && {
      label: "Busiest hub",
      value: `${s.airport[0]} · ${s.airport[1]} times`,
    },
  ].filter(Boolean);

  return (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${f.w} ${f.h}`}
      width={f.w}
      height={f.h}
      fontFamily={FONT}
      style={{ width: "100%", height: "auto", display: "block" }}
    >
      <defs>
        <linearGradient id="tp-flight" x1="0" x2="1">
          <stop offset="0" stopColor={COLORS.flightA} />
          <stop offset="1" stopColor={COLORS.flightB} />
        </linearGradient>
        <linearGradient id="tp-base" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#171826" />
          <stop offset="0.45" stopColor={COLORS.bg} />
          <stop offset="1" stopColor="#15101c" />
        </linearGradient>
        {GLOWS.map(({ id, color, x, y, r, opacity }) => (
          <radialGradient key={id} id={id} cx={x} cy={y} r={r}>
            <stop offset="0" stopColor={color} stopOpacity={opacity} />
            <stop offset="0.5" stopColor={color} stopOpacity={opacity * 0.3} />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </radialGradient>
        ))}
        <linearGradient id="tp-sheen" x1="0" y1="0" x2="1" y2="0.8">
          <stop offset="0.18" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.3" stopColor="#fff" stopOpacity="0.07" />
          <stop offset="0.36" stopColor="#fff" stopOpacity="0.02" />
          <stop offset="0.42" stopColor="#fff" stopOpacity="0.06" />
          <stop offset="0.43" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="tp-edge" x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.3" stopColor="#fff" stopOpacity="0.7" />
          <stop offset="0.7" stopColor={COLORS.flightA} stopOpacity="0.6" />
          <stop offset="1" stopColor={COLORS.flightB} stopOpacity="0" />
        </linearGradient>
        <linearGradient id="tp-metal" x1="0" y1="0" x2="0.25" y2="1">
          <stop offset="0.15" stopColor="#ffffff" />
          <stop offset="0.48" stopColor="#d5d9e6" />
          <stop offset="0.56" stopColor="#9aa0b4" />
          <stop offset="0.85" stopColor="#f4f5fb" />
        </linearGradient>
        <linearGradient
          id="tp-fade"
          x1="0"
          y1="0"
          x2={format === "portrait" ? 0 : 1}
          y2={format === "portrait" ? 1 : 0}
        >
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.18" stopColor="#fff" />
          <stop offset="0.8" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id="tp-land-mask" maskUnits="userSpaceOnUse">
          <rect
            x={f.map[0]}
            y={f.map[1]}
            width={f.map[2] - f.map[0]}
            height={f.map[3] - f.map[1]}
            fill="url(#tp-fade)"
          />
        </mask>
        <filter id="tp-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <filter id="tp-glow-sm" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
        {arcs
          .filter((a) => a.mode === "flight")
          .map((a) => (
            <linearGradient
              key={a.key}
              id={`g-${a.key.replace(/[^a-z0-9]/gi, "")}`}
              gradientUnits="userSpaceOnUse"
              x1={a.from[0]}
              y1={a.from[1]}
              x2={a.to[0]}
              y2={a.to[1]}
            >
              <stop offset="0" stopColor={COLORS.flightA} />
              <stop offset="1" stopColor={COLORS.flightB} />
            </linearGradient>
          ))}
      </defs>

      <rect width={f.w} height={f.h} fill="url(#tp-base)" />
      {GLOWS.map(({ id }) => (
        <rect key={id} width={f.w} height={f.h} fill={`url(#${id})`} />
      ))}
      <rect width={f.w} height={f.h} fill="url(#tp-sheen)" />
      <rect width={f.w} height={2} fill="url(#tp-edge)" />

      <g mask="url(#tp-land-mask)">
        <path
          d={land}
          fill="none"
          stroke={COLORS.land}
          strokeWidth={3.6}
          strokeLinecap="round"
          strokeDasharray={`0 ${DOT_STEP}`}
        />
      </g>

      {/* Glow layer, then crisp strokes on top */}
      <g
        fill="none"
        strokeLinecap="round"
        filter="url(#tp-glow)"
        opacity={0.55}
      >
        {arcs.map((a) => (
          <path
            key={a.key}
            d={a.d}
            stroke={
              a.mode === "flight"
                ? `url(#g-${a.key.replace(/[^a-z0-9]/gi, "")})`
                : COLORS.train
            }
            strokeWidth={Math.min(2 + a.count * 0.6, 6)}
          />
        ))}
      </g>
      <g fill="none" strokeLinecap="round">
        {arcs.map((a) => (
          <path
            key={a.key}
            d={a.d}
            stroke={
              a.mode === "flight"
                ? `url(#g-${a.key.replace(/[^a-z0-9]/gi, "")})`
                : COLORS.train
            }
            strokeWidth={Math.min(1 + a.count * 0.3, 3.2)}
            strokeDasharray={a.mode === "train" ? "5 4" : undefined}
            opacity={0.95}
          />
        ))}
      </g>

      <g stroke={COLORS.muted} strokeWidth={1} opacity={0.7}>
        {cityLabels
          .filter((l) => l.leader)
          .map(({ text, leader: [a, b] }) => (
            <line key={text} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />
          ))}
      </g>
      <g>
        {visits.map((v) => {
          const r = dotRadius(v.n);
          const color = v.mode === "flight" ? COLORS.flightA : COLORS.train;
          return (
            <g key={`${v.mode}-${v.city}-${v.p[0]}`}>
              {v.n >= 6 && (
                <circle
                  cx={v.p[0]}
                  cy={v.p[1]}
                  r={r * 2.6}
                  fill={color}
                  opacity={0.35}
                  filter="url(#tp-glow-sm)"
                />
              )}
              <circle
                cx={v.p[0]}
                cy={v.p[1]}
                r={r}
                fill="#fff"
                stroke={color}
                strokeWidth={2}
              />
            </g>
          );
        })}
      </g>

      <g>
        {cityLabels.map((l) => (
          <text
            key={l.text}
            x={l.x}
            y={l.y}
            textAnchor="middle"
            fill={l.major ? COLORS.text : COLORS.label}
            fontSize={l.size}
            fontWeight={l.major ? 600 : 500}
            stroke={COLORS.bg}
            strokeWidth={l.major ? 5 : 4}
            strokeOpacity={0.6}
            paintOrder="stroke"
          >
            {l.text}
          </text>
        ))}
      </g>

      {portrait ? (
        <>
          <text
            x={pad}
            y={pad + 18}
            fill={COLORS.muted}
            fontSize={22}
            fontWeight={600}
            letterSpacing={3}
          >
            RISHI MOHAN
          </text>
          <text
            x={pad}
            y={pad + 150}
            fill="url(#tp-metal)"
            fontSize={140}
            fontWeight={800}
            letterSpacing={-5}
          >
            {title}
          </text>
          <text
            x={pad}
            y={pad + 200}
            fill={COLORS.muted}
            fontSize={30}
            fontWeight={500}
          >
            {subtitle}
          </text>

          <Stat x={pad} y={966} size={104} {...hero} />
          <FlagGrid
            codes={s.countries}
            x={f.w - pad}
            y={892}
            w={42}
            gap={10}
            max={7}
            alignRight
          />
          {row.map((st, i) => (
            <Stat key={i} x={pad + i * 246} y={1096} size={62} {...st} />
          ))}

          <line
            x1={pad}
            x2={f.w - pad}
            y1={1158}
            y2={1158}
            stroke={COLORS.faint}
          />
          {facts.slice(0, 4).map((fact, i) => (
            <Fact
              key={fact.label}
              x={pad + (i % 2) * 492}
              y={1194 + Math.floor(i / 2) * 64}
              size={24}
              {...fact}
            />
          ))}
        </>
      ) : (
        <>
          <text
            x={pad}
            y={pad + 12}
            fill={COLORS.muted}
            fontSize={16}
            fontWeight={600}
            letterSpacing={2.5}
          >
            RISHI MOHAN
          </text>
          <text
            x={pad}
            y={pad + 110}
            fill="url(#tp-metal)"
            fontSize={96}
            fontWeight={800}
            letterSpacing={-3}
          >
            {title}
          </text>
          <text
            x={pad}
            y={pad + 148}
            fill={COLORS.muted}
            fontSize={22}
            fontWeight={500}
          >
            {subtitle}
          </text>
          <Stat x={pad} y={288} size={60} {...hero} />
          {row.map((st, i) => (
            <Stat key={i} x={pad + i * 96} y={384} size={38} {...st} />
          ))}
          <FlagGrid
            codes={s.countries}
            x={pad}
            y={436}
            w={27}
            gap={7}
            max={11}
          />
          {facts.slice(0, 2).map((fact, i) => (
            <Fact
              key={fact.label}
              x={pad}
              y={506 + i * 48}
              size={18}
              {...fact}
            />
          ))}
        </>
      )}

      <g>
        <circle
          cx={f.w - pad - (portrait ? 350 : 292)}
          cy={pad + (portrait ? 11 : 7)}
          r={6}
          fill={COLORS.flightA}
        />
        <text
          x={f.w - pad - (portrait ? 336 : 280)}
          y={pad + (portrait ? 18 : 12)}
          fill={COLORS.muted}
          fontSize={portrait ? 20 : 15}
          fontWeight={500}
        >
          Flights
        </text>
        <circle
          cx={f.w - pad - (portrait ? 242 : 208)}
          cy={pad + (portrait ? 11 : 7)}
          r={6}
          fill={COLORS.train}
        />
        <text
          x={f.w - pad - (portrait ? 228 : 196)}
          y={pad + (portrait ? 18 : 12)}
          fill={COLORS.muted}
          fontSize={portrait ? 20 : 15}
          fontWeight={500}
        >
          Trains
        </text>
        <text
          x={f.w - pad}
          y={pad + (portrait ? 18 : 12)}
          textAnchor="end"
          fill={COLORS.text}
          fontSize={portrait ? 20 : 15}
          fontWeight={600}
        >
          rishimohan.me
        </text>
      </g>
    </svg>
  );
});

export default TravelPoster;
