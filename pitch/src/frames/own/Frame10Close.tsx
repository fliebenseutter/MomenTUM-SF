import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ChalkLogo } from "../../lib/logos";
import { color, font } from "../../lib/theme";
import { Grain } from "../../lib/ui";
import { LOOP_01, ShipScene } from "../intro/Frame01Ship";

// Closing frame (storyboard 2026-12-06): the ship from frame 01 sails its open channel; dromos and Chalk logos.
// Loops like frame 01 (same floe drift), so the player can hold it as long as the applause lasts.
export const LOOP_10 = LOOP_01;

export const CloseScene: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <ShipScene t={t} wm={false} />
    <div style={{ position: "absolute", left: 1180, top: 200, display: "flex", alignItems: "center", gap: 34 }}>
      <div style={{ fontFamily: font.sans, fontWeight: 600, fontSize: 92, letterSpacing: -2, color: color.ice100, lineHeight: 1 }}>dromos</div>
      <div style={{ width: 2, height: 80, background: color.ice500, opacity: 0.7 }} />
      <ChalkLogo height={64} color={color.ice100} />
    </div>
  </AbsoluteFill>
);

export const Frame10Close: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <CloseScene t={(frame % LOOP_10) / LOOP_10} />
      <Grain />
    </AbsoluteFill>
  );
};
