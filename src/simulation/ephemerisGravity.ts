import type { AstronomyEphemerisSnapshot } from "../astronomy/coordinateTime.ts";
import { EARTH_GRAVITY_BODY, type GravityBody } from "./gravity.ts";
import type { Vec3 } from "./flightDynamics.ts";

function subtract(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

/**
 * Convert a common-epoch ICRF/SSB ephemeris snapshot to the Earth-centred
 * inertial frame used by the current flight state. Catalogue GM and parent/
 * semimajor-axis metadata are required for each non-Earth gravity source.
 */
export function gravitySourcesFromEphemeris(
  snapshot: AstronomyEphemerisSnapshot | null
): readonly GravityBody[] {
  if (!snapshot) return [EARTH_GRAVITY_BODY];
  const earth = snapshot.bodies.find((candidate) => candidate.targetId === "399");
  if (!earth || !(earth.gravitationalParameterM3PerS2 && earth.gravitationalParameterM3PerS2 > 0)) {
    return [EARTH_GRAVITY_BODY];
  }
  const earthPosition = { x: earth.xM, y: earth.yM, z: earth.zM };
  const earthVelocity = { x: earth.vxMps, y: earth.vyMps, z: earth.vzMps };
  const availableIds = new Set(snapshot.bodies.map((body) => body.targetId));
  const sources: GravityBody[] = [];
  for (const candidate of snapshot.bodies) {
    const gm = candidate.gravitationalParameterM3PerS2;
    if (gm === undefined || !(gm > 0)) continue;
    const isEarth = candidate.targetId === "399";
    const declaredParent = candidate.parentId;
    const parentId = declaredParent && availableIds.has(declaredParent) ? declaredParent : null;
    sources.push({
      id: candidate.targetId,
      name: candidate.name,
      gravitationalParameterM3PerS2: gm,
      positionM: isEarth ? { x: 0, y: 0, z: 0 } : subtract(
        { x: candidate.xM, y: candidate.yM, z: candidate.zM }, earthPosition
      ),
      velocityMps: isEarth ? { x: 0, y: 0, z: 0 } : subtract(
        { x: candidate.vxMps, y: candidate.vyMps, z: candidate.vzMps }, earthVelocity
      ),
      referenceEpochSimulationTimeS: 0,
      parentId: isEarth && availableIds.has("10") ? "10" : parentId,
      ...(candidate.semiMajorAxisM === undefined ? {} : { semiMajorAxisM: candidate.semiMajorAxisM })
    });
  }
  return sources.some((body) => body.id === "399") ? sources : [EARTH_GRAVITY_BODY];
}
