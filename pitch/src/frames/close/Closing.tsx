import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { LOOP_01, ShipScene } from "../intro/Frame01Ship";
import { ChalkLogo } from "../../lib/ChalkLogo";
import { alpha, color, FPS, num, typeset, backdrop } from "../../lib/theme";
import { Eyebrow, Grain, Title, Wordmark } from "../../lib/ui";

// Closing frames (feedback 2026-12-06, round 2): team, the last frame, and two backup frames (market, competitors).
// Kept simple on purpose: one headline, few words, a gentle staggered entrance, then hold.

const enter = (f: number, i: number) =>
  interpolate(f, [8 + i * 10, 26 + i * 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });

export const ONCE_CLOSE = 3 * FPS;

// --------------------------------------------------------------------------------------------------- team

/**
 * Feedback round 2: full names, background instead of roles, black-and-white headshots (public/team/, converted
 * to greyscale from the photos the team supplied). Degrees as given by the team.
 */
const TEAM = [
  { name: "Fabian Frank Werner", school: "TUM", degree: "M.Sc. Information Systems", photo: "team/fabian.jpg" },
  { name: "Ferdinand Lieben-Seutter", school: "TUM", degree: "B.Sc. Aerospace Engineering", photo: "team/ferdinand.jpg" },
  { name: "Rupert Hatschek", school: "TUM", degree: "B.Sc. Mechanical Engineering", photo: "team/rupert.jpg" },
];

export const FrameTeam: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: backdrop }}>
      <Title title="The team." />
      {TEAM.map((p, i) => {
        const a = enter(f, i);
        const x = 70 + i * 610;
        return (
          <div key={p.name} style={{ position: "absolute", left: x, top: 250 + (1 - a) * 30, width: 560, opacity: a, display: "flex", flexDirection: "column", alignItems: "center" }}>
            <div style={{ width: 360, height: 360, borderRadius: "50%", overflow: "hidden", border: `4px solid ${color.accent}`, background: color.ocean700, boxShadow: `0 18px 40px ${alpha(color.ocean900, 0.6)}` }}>
              <Img src={staticFile(p.photo)} style={{ width: "100%", height: "100%", objectFit: "cover", filter: "grayscale(1) contrast(1.05)" }} />
            </div>
            <div style={{ ...typeset.display, fontSize: 42, color: color.text, lineHeight: 1.1, marginTop: 44, textAlign: "center", whiteSpace: "nowrap" }}>{p.name}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 18 }}>
              <span style={{ ...typeset.eyebrow, fontSize: 18, color: color.ocean900, background: color.ice300, padding: "4px 10px", borderRadius: 3 }}>{p.school}</span>
              <span style={{ ...typeset.label, fontSize: 28, color: color.ice300, whiteSpace: "nowrap" }}>{p.degree}</span>
            </div>
          </div>
        );
      })}
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};

// -------------------------------------------------------------------------------------------- final frame

/** Public repo address (the GitHub remote of this repo). */
export const REPO_URL = "github.com/fliebenseutter/MomenTUM-SF";

/**
 * Last frame (feedback round 2: no "Thank you"): the ship sails on behind a dark veil; the dromos name and slogan,
 * where to find the code and the model, and the sponsors (built on Chalk at MomenTUM SF).
 */
export const FrameThanks: React.FC = () => {
  const f = useCurrentFrame();
  const a = (i: number) => enter(f, i);
  return (
    <AbsoluteFill style={{ background: backdrop }}>
      <ShipScene t={(f % LOOP_01) / LOOP_01} text={0} wm={false} />
      <AbsoluteFill style={{ background: `linear-gradient(180deg, ${alpha(color.ocean900, 0.82)} 0%, ${alpha(color.ocean900, 0.55)} 55%, ${alpha(color.ocean900, 0.88)} 100%)` }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 250, textAlign: "center", opacity: a(0) }}>
        <div style={{ ...typeset.label, fontSize: 168, letterSpacing: "-0.045em", color: color.accent, lineHeight: 1 }}>dromos</div>
        <div style={{ ...typeset.display, fontSize: 56, color: color.text, marginTop: 26 }}>The short way, safely.</div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 640, display: "flex", justifyContent: "center", opacity: a(1) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, padding: "22px 34px", background: alpha(color.ocean900, 0.85), border: `1px solid ${color.line}`, borderRadius: 8 }}>
          <svg width={52} height={52} viewBox="0 0 16 16">
            <path fill={color.text} d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
          </svg>
          <div>
            <div style={{ ...num, fontSize: 38, color: color.text }}>{REPO_URL}</div>
            <div style={{ ...typeset.label, fontSize: 26, color: color.ice300, marginTop: 6 }}>Full working code and the fusion model, computed on Chalk</div>
          </div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 96, display: "flex", justifyContent: "center", alignItems: "center", gap: 30, opacity: a(2) }}>
        <span style={{ ...typeset.eyebrow, fontSize: 18, color: color.ice300 }}>Built on</span>
        <ChalkLogo height={44} fill={color.text} />
        <div style={{ width: 1, height: 44, background: color.ice500 }} />
        <span style={{ ...typeset.eyebrow, fontSize: 18, color: color.ice300 }}>at</span>
        <span style={{ ...typeset.label, fontSize: 40, color: color.text, letterSpacing: "-0.02em" }}>MomenTUM SF</span>
      </div>
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};
// ---------------------------------------------------------------------------------------------- backups

const BackupTag: React.FC = () => <Eyebrow style={{ position: "absolute", left: 70, top: 1080 - 44 - 34 }} tone={color.ice300}>Backup</Eyebrow>;

/**
 * Market sizing (feedback round 2: real, sourced numbers). TAM and SAM are analyst market sizes for 2025
 * (*reported*, report landing pages, not audited): ship routing software $1.8B (Marketintelo,
 * https://marketintelo.com/report/ship-routing-software-market); maritime weather routing $965M (HTF Market
 * Intelligence, https://www.htfmarketintelligence.com/report/global-maritime-weather-routing-market). SOM is our own
 * estimate (*speculation*): ≈140 Arctic voyages a year (research notes, *reported*) × 10 % of the $1.38M one-voyage
 * saving (frame 06's scenario) ≈ $19M a year.
 */
const MARKET = [
  { k: "TAM", v: "$1.8B", label: "Ship routing software, 2025", r: 380, src: "Marketintelo 2025" },
  { k: "SAM", v: "$965M", label: "Maritime weather routing, 2025", r: 260, src: "HTF MI 2025" },
  { k: "SOM", v: "≈$19M*", label: "Arctic voyages: ≈140 a year × 10 % of $1.38M saved", r: 140, src: "our estimate" },
];
export const FrameMarket: React.FC = () => {
  const f = useCurrentFrame();
  const cx = 520;
  const cy = 600;
  return (
    <AbsoluteFill style={{ background: backdrop }}>
      <Title title="A market that grows with the ice season." />
      <svg width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
        {MARKET.map((m, i) => (
          <circle key={m.k} cx={cx} cy={cy + 380 - m.r} r={m.r} fill={i === 2 ? color.ocean500 : color.ocean700} stroke={i === 2 ? color.accent : color.line} strokeWidth={i === 2 ? 3 : 1.5} opacity={enter(f, i)} />
        ))}
      </svg>
      {MARKET.map((m, i) => (
        <div key={m.k} style={{ position: "absolute", left: cx - 60, top: cy + 380 - 2 * m.r + 26, width: 120, textAlign: "center", ...typeset.eyebrow, fontSize: 18, color: color.ice300, opacity: enter(f, i) }}>
          {m.k}
        </div>
      ))}
      {MARKET.map((m, i) => (
        <div key={`r${m.k}`} style={{ position: "absolute", left: 1040, top: 300 + i * 190, opacity: enter(f, i + 1) }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 24 }}>
            <span style={{ ...typeset.eyebrow, fontSize: 20, color: color.ice500, width: 70 }}>{m.k}</span>
            <span style={{ ...num, fontSize: 64, fontWeight: 500, color: i === 2 ? color.accent : color.text }}>{m.v}</span>
          </div>
          <div style={{ ...typeset.label, fontSize: 28, color: color.ice300, marginTop: 10, marginLeft: 94 }}>{m.label}</div>
        </div>
      ))}
      <div style={{ position: "absolute", right: 70, bottom: 44, ...num, fontSize: 14, color: color.ice500, textAlign: "right" }}>TAM: Marketintelo, ship routing software market 2025 | SAM: HTF Market Intelligence, maritime weather routing 2025<br />* our estimate, ≈140 Arctic voyages a year (research notes) × 10 % of the scenario saving (frame 06)</div>
      <BackupTag />
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};

/**
 * Competitor map, two axes. Players and groups from docs/research/fliebenseutter/2026-12-05-arctic-ice-routing/notes/
 * routing_products_market.md §"market" (*reported*, company claims). Placement on the axes is our reading of those
 * notes: weather routers treat ice as an overlay on charts; ice-information apps show fresh imagery but leave the
 * routing to the crew; research prototypes route automatically but are not delivered to the bridge.
 */
const PLAYERS: { name: string; x: number; y: number; us?: boolean }[] = [
  { name: "NAVTOR", x: 0.22, y: 0.3 },
  { name: "StormGeo", x: 0.3, y: 0.22 },
  { name: "Kongsberg", x: 0.16, y: 0.18 },
  { name: "IcySea", x: 0.26, y: 0.74 },
  { name: "Ice services", x: 0.12, y: 0.62 },
  { name: "PolarRoute (research)", x: 0.74, y: 0.34 },
  { name: "FAST-CAST 2 (research)", x: 0.66, y: 0.22 },
  { name: "dromos", x: 0.84, y: 0.84, us: true },
];

export const FrameCompetitors: React.FC = () => {
  const f = useCurrentFrame();
  const box = { x: 360, y: 190, w: 1200, h: 720 };
  const px = (x: number) => box.x + x * box.w;
  const py = (y: number) => box.y + (1 - y) * box.h;
  return (
    <AbsoluteFill style={{ background: backdrop }}>
      <Title title="Nobody else is in the top-right corner." />
      <svg width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
        <rect x={px(0.5)} y={py(1)} width={box.w / 2} height={box.h / 2} fill={color.ocean700} opacity={0.6} />
        <line x1={box.x} y1={py(0)} x2={box.x + box.w} y2={py(0)} stroke={color.ice500} strokeWidth={2} />
        <line x1={box.x} y1={py(0)} x2={box.x} y2={py(1)} stroke={color.ice500} strokeWidth={2} />
        <line x1={px(0.5)} y1={py(0)} x2={px(0.5)} y2={py(1)} stroke={color.line} strokeWidth={1} strokeDasharray="6 8" />
        <line x1={box.x} y1={py(0.5)} x2={box.x + box.w} y2={py(0.5)} stroke={color.line} strokeWidth={1} strokeDasharray="6 8" />
        {PLAYERS.map((p, i) => (
          <circle key={p.name} cx={px(p.x)} cy={py(p.y)} r={p.us ? 16 : 10} fill={p.us ? color.accent : color.ice300} opacity={enter(f, p.us ? 6 : Math.min(i, 4))} />
        ))}
      </svg>
      {PLAYERS.map((p, i) => (
        <div
          key={p.name}
          style={{
            position: "absolute",
            left: px(p.x) + (p.us ? 28 : 18),
            top: py(p.y) - (p.us ? 20 : 15),
            ...(p.us ? typeset.label : typeset.label),
            fontSize: p.us ? 34 : 22,
            color: p.us ? color.accent : color.ice300,
            whiteSpace: "nowrap",
            opacity: enter(f, p.us ? 6 : Math.min(i, 4)),
          }}
        >
          {p.name}
        </div>
      ))}
      <div style={{ position: "absolute", left: box.x, top: py(0) + 18, width: box.w, display: "flex", justifyContent: "space-between", ...typeset.eyebrow, fontSize: 16, color: color.ice500 }}>
        <span>Ice as a map layer</span>
        <span>Automatic ice routing →</span>
      </div>
      <div style={{ position: "absolute", left: box.x - 24, top: py(0), transformOrigin: "0 0", transform: "rotate(-90deg)", width: box.h, display: "flex", justifyContent: "space-between", ...typeset.eyebrow, fontSize: 16, color: color.ice500 }}>
        <span>Weekly charts</span>
        <span>Fresh satellite data →</span>
      </div>
      <div style={{ position: "absolute", right: 70, bottom: 44, ...num, fontSize: 15, color: color.ice500 }}>Placement: our reading of public product info (research notes, 2026-12-05)</div>
      <BackupTag />
      <Wordmark />
      <Grain />
    </AbsoluteFill>
  );
};
