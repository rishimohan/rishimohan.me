import {
  AT,
  BE,
  CH,
  CZ,
  DE,
  ES,
  FR,
  HR,
  HU,
  IN,
  IS,
  IT,
  LU,
  MT,
  NL,
  NP,
  PL,
  PT,
  QA,
  TR,
  US,
} from "country-flag-icons/react/3x2";

// Drawn flags, not emoji: Windows has no flag emoji, and these survive the
// poster's PNG export. Add a country here when a new one shows up in the data.
const FLAGS = {
  AT,
  BE,
  CH,
  CZ,
  DE,
  ES,
  FR,
  HR,
  HU,
  IN,
  IS,
  IT,
  LU,
  MT,
  NL,
  NP,
  PL,
  PT,
  QA,
  TR,
  US,
};

const names = new Intl.DisplayNames(["en"], { type: "region" });
export const countryName = (code) => names.of(code);

// A flag placed inside another SVG, with rounded corners and a hairline edge
export default function Flag({ code, x, y, w }) {
  const Art = FLAGS[code];
  const h = (w * 2) / 3;
  const r = w * 0.12;
  const clip = `flag-${code}-${Math.round(x)}-${Math.round(y)}`;
  return (
    <g>
      <title>{countryName(code)}</title>
      <clipPath id={clip}>
        <rect x={x} y={y} width={w} height={h} rx={r} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        {Art ? (
          <Art x={x} y={y} width={w} height={h} />
        ) : (
          <rect x={x} y={y} width={w} height={h} fill="#8a8d96" />
        )}
      </g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={r}
        fill="none"
        stroke="#fff"
        strokeOpacity={0.28}
      />
    </g>
  );
}
