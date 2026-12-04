import type { Vec3 } from "./flightDynamics";
import { EARTH_GM_M3_S2 } from "./orbitalMechanics.ts";

export interface GravityBody {
  readonly id: string;
  readonly name: string;
  readonly gravitationalParameterM3PerS2: number;
  readonly positionM: Vec3;
  /** Optional inertial velocity for first-order propagation from the ephemeris epoch. */
  readonly velocityMps?: Vec3;
  readonly referenceEpochSimulationTimeS?: number;
  readonly parentId?: string | null;
  readonly semiMajorAxisM?: number;
  readonly sphereOfInfluenceRadiusM?: number;
}
export const EARTH_GRAVITY_BODY: GravityBody = Object.freeze({
  id: "earth", name: "Earth", gravitationalParameterM3PerS2: EARTH_GM_M3_S2,
  positionM: Object.freeze({ x: 0, y: 0, z: 0 })
});
function subtract(a: Vec3, b: Vec3): Vec3 { return { x:a.x-b.x, y:a.y-b.y, z:a.z-b.z }; }
function scale(v: Vec3, k: number): Vec3 { return { x:v.x*k, y:v.y*k, z:v.z*k }; }
function normSquared(v: Vec3): number { return v.x*v.x+v.y*v.y+v.z*v.z; }

/** Newtonian point-mass acceleration; position and source must share frame and epoch. */
export function accelerationFromBody(positionM: Vec3, body: GravityBody): Vec3 {
  const towardBody=subtract(body.positionM,positionM), r2=normSquared(towardBody);
  if(!Number.isFinite(body.gravitationalParameterM3PerS2)||body.gravitationalParameterM3PerS2<0||!(r2>0))
    throw new RangeError("Gravity requires finite non-negative GM and non-zero separation.");
  return scale(towardBody,body.gravitationalParameterM3PerS2/(r2*Math.sqrt(r2)));
}
export function totalGravitationalAcceleration(positionM:Vec3,bodies:readonly GravityBody[]):Vec3 {
  let x=0,y=0,z=0;
  for(const body of bodies){const a=accelerationFromBody(positionM,body);x+=a.x;y+=a.y;z+=a.z;}
  return{x,y,z};
}
/**
 * Retains the dominant source and sources contributing at least the requested
 * acceleration ratio. Candidate ephemerides must share one inertial frame/epoch.
 */
export function selectRelevantGravitySources(positionM:Vec3,candidates:readonly GravityBody[],
  relativeThreshold=0.01,maximumSources=8):readonly GravityBody[] {
  if(!(relativeThreshold>=0)||!Number.isFinite(relativeThreshold)||!Number.isInteger(maximumSources)||maximumSources<1)
    throw new RangeError("Gravity selection parameters are invalid.");
  const ranked=candidates.map(body=>{const a=accelerationFromBody(positionM,body);
    return{body,magnitude:Math.hypot(a.x,a.y,a.z)};}).sort((a,b)=>b.magnitude-a.magnitude);
  const dominant=ranked[0];
  if(!dominant||dominant.magnitude===0)return[];
  return ranked.filter((entry,index)=>(index===0&&entry.magnitude>0)||entry.magnitude>=dominant.magnitude*relativeThreshold)
    .slice(0,maximumSources).map(entry=>entry.body);
}


/**
 * Selects one patched-conic gravity source by descending the parent/child
 * hierarchy through spheres of influence. All body positions must share one
 * inertial frame and epoch. SOI is a = semiMajorAxis * (GMchild/GMparent)^(2/5).
 */
export function selectHierarchicalGravityBody(positionM: Vec3, bodies: readonly GravityBody[]): GravityBody {
  const valid = bodies.filter(body =>
    Number.isFinite(body.gravitationalParameterM3PerS2) && body.gravitationalParameterM3PerS2 > 0
  );
  if (valid.length === 0) throw new RangeError("Hierarchical gravity requires at least one positive-GM body.");
  const roots = valid.filter(body => body.parentId == null);
  if (roots.length === 0) throw new RangeError("Hierarchical gravity requires a root body.");
  const root = roots.map(body => {
    const a = accelerationFromBody(positionM, body);
    return { body, magnitude: Math.hypot(a.x, a.y, a.z) };
  }).sort((a, b) => b.magnitude - a.magnitude)[0];
  if (!root) throw new RangeError("No root gravity source is available.");
  let current = root.body;
  const visited = new Set<string>([current.id]);
  for (let depth = 0; depth < valid.length; depth += 1) {
    const children = valid.filter(body => body.parentId === current.id && !visited.has(body.id));
    const inside = children.flatMap(body => {
      const soi = body.sphereOfInfluenceRadiusM ??
        (body.semiMajorAxisM !== undefined && body.semiMajorAxisM > 0
          ? body.semiMajorAxisM * Math.pow(
              body.gravitationalParameterM3PerS2 / current.gravitationalParameterM3PerS2, 2 / 5
            )
          : null);
      if (soi === null || !Number.isFinite(soi) || soi <= 0) return [];
      const separation = Math.hypot(
        positionM.x - body.positionM.x,
        positionM.y - body.positionM.y,
        positionM.z - body.positionM.z
      );
      if (separation > soi) return [];
      const acceleration = accelerationFromBody(positionM, body);
      return [{ body, magnitude: Math.hypot(acceleration.x, acceleration.y, acceleration.z) }];
    }).sort((a, b) => b.magnitude - a.magnitude);
    const selected = inside[0];
    if (!selected) return current;
    current = selected.body;
    visited.add(current.id);
  }
  return current;
}
