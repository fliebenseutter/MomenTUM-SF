import React from "react";
import { CrossFade } from "../../lib/crossfade";
import { LOOP } from "../../lib/theme";
import { Frame07Why, ONCE_07 } from "./Frame07Why";
import { Frame08Orbit } from "./Frame08Orbit";
import { Frame09Pays } from "./Frame09Pays";

// Backup transitions 07→08→09: cross-fade from the last frame of clip N (07 plays once and holds it) to the first
// frame of loop N+1, so each transition starts and ends on the loops' own pictures (brief §1, "Connection").
export const Trans07to08: React.FC = () => <CrossFade from={Frame07Why} fromLast={ONCE_07 - 1} to={Frame08Orbit} />;
export const Trans08to09: React.FC = () => <CrossFade from={Frame08Orbit} fromLast={LOOP - 1} to={Frame09Pays} />;
