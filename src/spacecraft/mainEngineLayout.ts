/**
 * Shared triangular layout for the three Space Shuttle main engine bells.
 * Coordinates are in spacecraft-local scene units; visual-only, not engineering dimensions.
 */
export const MAIN_ENGINE_BELL_POSITIONS = [
  { x: -0.28, y: -0.08, z: 1.92 },
  { x: 0, y: 0.22, z: 1.92 },
  { x: 0.28, y: -0.08, z: 1.92 }
] as const;
