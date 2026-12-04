import type { CelestialBodyVisualDescriptor } from "./lazyCelestialBodyLoader.ts";

/**
 * Small UI preview index. Physical constants and provenance live in the
 * Android celestial catalogue; these are presentation-only preview settings.
 */
export const CELESTIAL_VISUALS: readonly CelestialBodyVisualDescriptor[] = [
  { id: "399", name: "Earth", displayRadiusSceneUnits: 3.2, color: 0x397db8, surfaceDataStatus: "Procedural preview; no PDS4 texture imported." },
  { id: "301", name: "Moon", displayRadiusSceneUnits: 0.88, color: 0x9b9b91, surfaceDataStatus: "Procedural preview; no PDS4 texture imported." },
  { id: "499", name: "Mars", displayRadiusSceneUnits: 1.7, color: 0xb65d43, surfaceDataStatus: "Procedural preview; no PDS4 texture imported." },
  { id: "599", name: "Jupiter", displayRadiusSceneUnits: 5.2, color: 0xc79c70, surfaceDataStatus: "Procedural cloud-band preview; not observed weather." },
  { id: "699", name: "Saturn", displayRadiusSceneUnits: 4.5, color: 0xd8c58f, surfaceDataStatus: "Procedural preview; rings are not included in this catalogue card." },
  { id: "799", name: "Uranus", displayRadiusSceneUnits: 3.4, color: 0x7bc8d5, surfaceDataStatus: "Procedural preview; no PDS4 texture imported." },
  { id: "899", name: "Neptune", displayRadiusSceneUnits: 3.3, color: 0x3159b8, surfaceDataStatus: "Procedural preview; no PDS4 texture imported." },
  { id: "999", name: "Pluto", displayRadiusSceneUnits: 0.72, color: 0xb6a18c, surfaceDataStatus: "Procedural preview; no PDS4 texture imported." },
  { id: "20000001", name: "Ceres", displayRadiusSceneUnits: 0.62, color: 0x8e8c87, surfaceDataStatus: "Procedural preview; no PDS4 texture imported." },
  { id: "1000012", name: "67P / Churyumov–Gerasimenko", displayRadiusSceneUnits: 0.48, color: 0x6e665b, surfaceDataStatus: "Procedural nucleus preview; no activity simulation." }
];
