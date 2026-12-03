import { useId } from "react";

/**
 * The crystal ball: a violet nebula and stars in glass, on a carved wooden
 * stand. Drawn for this project (see docs/art-direction.md). While a design
 * is on its way, the mist breathes (`data-glowing`), in opacity only.
 */
export function CrystalBallArt({ glowing }: { readonly glowing: boolean }) {
  const id = useId().replace(/:/gu, "");
  const ref = (name: string) => `url(#${id}-${name})`;
  return (
    <svg
      className="crystal-ball-art"
      data-glowing={glowing || undefined}
      viewBox="0 0 184 210"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={`${id}-glass`} cx="45%" cy="40%" r="70%">
          <stop offset="0" stopColor="#3b2a5e" />
          <stop offset=".7" stopColor="#1c1236" />
          <stop offset="1" stopColor="#0b0718" />
        </radialGradient>
        {(
          [
            ["violet", "#c79cf0", 0.85],
            ["blue", "#6fb4e8", 0.7],
            ["rose", "#f3b9d8", 0.6],
          ] as const
        ).map(([name, colour, strength]) => (
          <radialGradient key={name} id={`${id}-${name}`}>
            <stop offset="0" stopColor={colour} stopOpacity={strength} />
            <stop offset="1" stopColor={colour} stopOpacity="0" />
          </radialGradient>
        ))}
        <radialGradient id={`${id}-shadow`}>
          <stop offset="0" stopColor="#2a1a0c" stopOpacity=".45" />
          <stop offset="1" stopColor="#2a1a0c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-wood`} x1="0" x2="1">
          <stop offset="0" stopColor="#1e120a" />
          <stop offset=".35" stopColor="#5a3a22" />
          <stop offset=".55" stopColor="#3a2414" />
          <stop offset=".8" stopColor="#6a462a" />
          <stop offset="1" stopColor="#160c06" />
        </linearGradient>
      </defs>
      <ellipse cx="92" cy="196" rx="66" ry="11" fill={ref("shadow")} />
      <circle cx="92" cy="96" r="62" fill={ref("glass")} />
      <g className="crystal-ball-art__mist">
        <ellipse
          cx="78"
          cy="88"
          rx="44"
          ry="30"
          fill={ref("violet")}
          transform="rotate(-20 78 88)"
        />
        <ellipse
          cx="110"
          cy="112"
          rx="36"
          ry="23"
          fill={ref("blue")}
          transform="rotate(25 110 112)"
        />
        <ellipse
          cx="96"
          cy="76"
          rx="28"
          ry="15"
          fill={ref("rose")}
          transform="rotate(-10 96 76)"
        />
      </g>
      <g fill="#fff">
        <circle cx="70" cy="84" r="1.4" />
        <circle cx="106" cy="92" r="1.9" />
        <circle cx="121" cy="74" r="1" />
        <circle cx="86" cy="120" r="1.1" />
        <circle cx="62" cy="110" r=".9" />
        <circle cx="127" cy="110" r="1.2" />
        <circle cx="80" cy="60" r=".8" opacity=".8" />
        <circle cx="98" cy="54" r="1" opacity=".7" />
        <circle cx="134" cy="92" r=".8" opacity=".7" />
        <circle cx="54" cy="94" r=".9" opacity=".8" />
        <circle cx="74" cy="132" r=".8" opacity=".7" />
        <circle cx="108" cy="134" r="1" opacity=".8" />
        <circle cx="116" cy="120" r=".7" opacity=".6" />
        <circle cx="92" cy="104" r=".7" opacity=".6" />
        <circle cx="66" cy="70" r=".7" opacity=".6" />
        <circle cx="114" cy="62" r=".7" opacity=".6" />
      </g>
      <path
        className="crystal-ball-art__star"
        d="M106 84 l1.6 5.4 5.4 1.6 -5.4 1.6 -1.6 5.4 -1.6 -5.4 -5.4 -1.6 5.4 -1.6z"
        fill="#fff6d6"
      />
      <ellipse
        cx="68"
        cy="64"
        rx="17"
        ry="8"
        fill="#fff"
        opacity=".55"
        transform="rotate(-35 68 64)"
      />
      <circle
        cx="92"
        cy="96"
        r="62"
        fill="none"
        stroke="#0b0718"
        strokeWidth="1.5"
      />
      <path d="M48 152 q44 22 88 0 l-2 12 q-42 18 -84 0z" fill={ref("wood")} />
      <path d="M42 166 q50 20 100 0 l6 20 q-56 18 -112 0z" fill={ref("wood")} />
      <g fill="none" stroke="#a9805a" strokeWidth=".7" opacity=".6">
        <path d="M54 172 q8 6 14 0 q6 -6 12 0" />
        <path d="M104 172 q8 6 14 0 q6 -6 12 0" />
        <path d="M84 178 q8 4 16 0" />
      </g>
    </svg>
  );
}
