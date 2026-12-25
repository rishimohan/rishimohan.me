import { useRef } from "react";

const MAX_TILT = 5;

// Tilts towards the pointer and catches the light like a foil card. The shine
// lives in CSS on top of the children, so it never ends up in an exported PNG.
export default function ShinyCard({ children }) {
  const ref = useRef(null);

  const onPointerMove = (e) => {
    if (e.pointerType !== "mouse") return;
    const el = ref.current;
    // Measure the wrapper: the card's own box changes as it tilts
    const box = el.parentElement.getBoundingClientRect();
    const x = Math.min(Math.max((e.clientX - box.left) / box.width, 0), 1);
    const y = Math.min(Math.max((e.clientY - box.top) / box.height, 0), 1);
    el.dataset.active = "";
    el.style.setProperty("--x", `${x * 100}%`);
    el.style.setProperty("--y", `${y * 100}%`);
    el.style.setProperty("--rx", `${(0.5 - y) * 2 * MAX_TILT}deg`);
    el.style.setProperty("--ry", `${(x - 0.5) * 2 * MAX_TILT}deg`);
  };

  const onPointerLeave = () => {
    const el = ref.current;
    delete el.dataset.active;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  };

  return (
    <div
      className="shiny-wrap"
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      <style>{`
        .shiny-wrap { perspective: 1400px; }
        .shiny-card {
          --x: 50%; --y: 0%; --rx: 0deg; --ry: 0deg;
          position: relative;
          border-radius: 16px;
          overflow: hidden;
          isolation: isolate;
          transform: rotateX(var(--rx)) rotateY(var(--ry));
          transition: transform 600ms cubic-bezier(0.2, 0.8, 0.2, 1);
          box-shadow:
            0 2px 6px rgb(0 0 0 / 0.2),
            0 24px 48px -16px rgb(0 0 0 / 0.45),
            0 24px 80px -24px rgb(255 95 100 / 0.45);
        }
        .shiny-card[data-active] { transition-duration: 120ms; }
        .shiny-layer {
          position: absolute;
          inset: 0;
          border-radius: inherit;
          pointer-events: none;
          opacity: 0;
          transition: opacity 400ms ease;
        }
        .shiny-card[data-active] .shiny-layer { opacity: 1; }
        .shiny-glare {
          background: radial-gradient(circle at var(--x) var(--y),
            rgb(255 255 255 / 0.2), rgb(255 255 255 / 0.05) 30%, transparent 60%);
        }
        .shiny-foil {
          background: linear-gradient(115deg, transparent 25%, #ff7a3d 38%, #ff4f8b 46%,
            #7a5cff 54%, #38d6ff 62%, transparent 75%);
          background-size: 250% 250%;
          background-position: var(--x) var(--y);
        }
        .shiny-card[data-active] .shiny-foil { opacity: 0.12; }
        .shiny-card .shiny-rim {
          opacity: 1;
          padding: 1.5px;
          background:
            radial-gradient(circle at var(--x) var(--y), rgb(255 255 255 / 0.85), transparent 45%),
            linear-gradient(135deg, rgb(255 255 255 / 0.45), rgb(255 255 255 / 0.08) 40%,
              rgb(255 122 61 / 0.35) 75%, rgb(255 79 139 / 0.5));
          -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
          -webkit-mask-composite: xor;
          mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
        }
        @media (prefers-reduced-motion: reduce) {
          .shiny-card { transform: none; transition: none; }
        }
      `}</style>
      <div ref={ref} className="shiny-card">
        {children}
        <div className="shiny-layer shiny-foil" />
        <div className="shiny-layer shiny-glare" />
        <div className="shiny-layer shiny-rim" />
      </div>
    </div>
  );
}
