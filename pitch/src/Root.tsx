import React from "react";
import { Composition } from "remotion";
import { CLIPS } from "./clips";
import { FPS, H, W } from "./lib/theme";

// Composition ids match the clip names in docs/ui/animation-brief.md §6 and player/manifest.json.
// The clip table lives in clips.ts, shared with the live deck (src/deck/).
export const Root: React.FC = () => (
  <>
    {CLIPS.map((c) => (
      <Composition key={c.id} id={c.id} component={c.component} durationInFrames={c.duration} defaultProps={c.props} fps={FPS} width={W} height={H} />
    ))}
  </>
);
