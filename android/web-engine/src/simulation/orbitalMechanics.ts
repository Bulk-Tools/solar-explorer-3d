import type { Vec3 } from "./flightDynamics";

export type ConicType = "elliptic" | "parabolic" | "hyperbolic";
export interface OrbitalFrame {
  readonly referenceFrame: string;
  readonly timeScale: "TDB" | "TT" | "TAI" | "UTC";
}
export interface CartesianState {
  readonly positionM: Vec3;
  readonly velocityMps: Vec3;
  readonly frame: OrbitalFrame;
}
export interface KeplerianElements {
  readonly semiMajorAxisM: number | null;
  readonly semiLatusRectumM: number;
  readonly eccentricity: number;
  readonly inclinationRad: number;
  readonly longitudeAscendingNodeRad: number;
  readonly argumentOfPeriapsisRad: number;
  readonly trueAnomalyRad: number;
  readonly meanAnomalyRad: number | null;
  readonly conicType: ConicType;
  readonly frame: OrbitalFrame;
}
export const EARTH_GM_M3_S2 = 3.98600435507e14;
export const SUN_GM_M3_S2 = 1.32712440041279419e20;
export const MOON_GM_M3_S2 = 4.902800118e12;
export const EARTH_EQUATORIAL_RADIUS_M = 6_378_136.6;
export const EARTH_MEAN_RADIUS_M = 6_371_008.8;
export const ASTRONOMICAL_UNIT_M = 149_597_870_700;

function add(a: Vec3, b: Vec3): Vec3 { return { x:a.x+b.x, y:a.y+b.y, z:a.z+b.z }; }
function sub(a: Vec3, b: Vec3): Vec3 { return { x: a.x-b.x, y: a.y-b.y, z: a.z-b.z }; }
function mul(a: Vec3, k: number): Vec3 { return { x: a.x*k, y: a.y*k, z: a.z*k }; }
function dot(a: Vec3, b: Vec3): number { return a.x*b.x+a.y*b.y+a.z*b.z; }
function cross(a: Vec3, b: Vec3): Vec3 {
  return { x:a.y*b.z-a.z*b.y, y:a.z*b.x-a.x*b.z, z:a.x*b.y-a.y*b.x };
}
function norm(a: Vec3): number { return Math.sqrt(dot(a,a)); }
function unit(a: Vec3): Vec3 {
  const n=norm(a); if (!(n>0)) throw new RangeError("Cannot normalize zero vector."); return mul(a,1/n);
}
function rotatePerifocal(v: Vec3, i: number, raan: number, arg: number): Vec3 {
  const cw=Math.cos(arg), sw=Math.sin(arg), ci=Math.cos(i), si=Math.sin(i);
  const co=Math.cos(raan), so=Math.sin(raan);
  const x1=cw*v.x-sw*v.y, y1=sw*v.x+cw*v.y;
  const y2=ci*y1-si*v.z, z2=si*y1+ci*v.z;
  return { x:co*x1-so*y2, y:so*x1+co*y2, z:z2 };
}
function clampUnit(v:number):number{return Math.max(-1,Math.min(1,v));}

export function escapeVelocityMps(muM3S2:number, radiusM:number):number {
  if (!(muM3S2>0) || !(radiusM>0)) throw new RangeError("GM and radius must be positive.");
  return Math.sqrt(2*muM3S2/radiusM);
}
export function circularOrbitVelocityMps(muM3S2:number, radiusM:number):number {
  if (!(muM3S2>0) || !(radiusM>0)) throw new RangeError("GM and radius must be positive.");
  return Math.sqrt(muM3S2/radiusM);
}

export function elementsFromState(state: CartesianState, muM3S2:number): KeplerianElements {
  if (!(muM3S2>0)) throw new RangeError("GM must be positive.");
  const r=state.positionM, v=state.velocityMps, radius=norm(r), speed2=dot(v,v);
  if (!(radius>0)) throw new RangeError("Position cannot be zero.");
  const h=cross(r,v), hmag=norm(h);
  if (!(hmag>0)) throw new RangeError("Radial trajectories have undefined orbital plane.");
  const k={x:0,y:0,z:1}, n=cross(k,h), nmag=norm(n);
  const evec=sub(mul(cross(v,h),1/muM3S2),mul(r,1/radius));
  const eccentricity=norm(evec);
  const energy=speed2/2-muM3S2/radius;
  const nearParabolic=Math.abs(energy)<1e-12*muM3S2/radius;
  const conicType:ConicType=nearParabolic?"parabolic":energy<0?"elliptic":"hyperbolic";
  const semiMajorAxisM=nearParabolic?null:-muM3S2/(2*energy);
  const p=hmag*hmag/muM3S2;
  const inclinationRad=Math.acos(clampUnit(h.z/hmag));
  const longitudeAscendingNodeRad=nmag>1e-12?Math.atan2(n.y,n.x):0;
  let argumentOfPeriapsisRad=0;
  if(nmag>1e-12 && eccentricity>1e-12){
    argumentOfPeriapsisRad=Math.acos(clampUnit(dot(n,evec)/(nmag*eccentricity)));
    if(evec.z<0) argumentOfPeriapsisRad=2*Math.PI-argumentOfPeriapsisRad;
  } else if(eccentricity>1e-12){
    argumentOfPeriapsisRad=Math.atan2(evec.y,evec.x);
  }
  let trueAnomalyRad=0;
  if(eccentricity>1e-12){
    trueAnomalyRad=Math.acos(clampUnit(dot(evec,r)/(eccentricity*radius)));
    if(dot(r,v)<0) trueAnomalyRad=2*Math.PI-trueAnomalyRad;
  } else {
    trueAnomalyRad=nmag>1e-12?Math.atan2(dot(cross(n,r),h)/ (nmag*radius*hmag),dot(n,r)/(nmag*radius)):Math.atan2(r.y,r.x);
    if(trueAnomalyRad<0) trueAnomalyRad+=2*Math.PI;
  }
  let meanAnomalyRad:number|null=null;
  if(conicType==="elliptic"){
    const E=2*Math.atan2(Math.sqrt(1-eccentricity)*Math.sin(trueAnomalyRad/2),
      Math.sqrt(1+eccentricity)*Math.cos(trueAnomalyRad/2));
    meanAnomalyRad=E-eccentricity*Math.sin(E);
    if(meanAnomalyRad<0)meanAnomalyRad+=2*Math.PI;
  } else if(conicType==="hyperbolic"){
    const q=Math.sqrt((eccentricity-1)/(eccentricity+1))*Math.tan(trueAnomalyRad/2);
    const H=2*Math.atanh(q);
    meanAnomalyRad=eccentricity*Math.sinh(H)-H;
  }
  return { semiMajorAxisM, semiLatusRectumM:p, eccentricity, inclinationRad,
    longitudeAscendingNodeRad, argumentOfPeriapsisRad, trueAnomalyRad,
    meanAnomalyRad, conicType, frame:state.frame };
}

export function stateFromElements(elements:KeplerianElements, muM3S2:number):CartesianState {
  if (!(muM3S2>0) || !(elements.semiLatusRectumM>0) || elements.eccentricity<0) {
    throw new RangeError("Orbital GM, semilatus rectum and eccentricity are invalid.");
  }
  const nu=elements.trueAnomalyRad, e=elements.eccentricity, p=elements.semiLatusRectumM;
  const denominator=1+e*Math.cos(nu);
  if (!(denominator>0)) throw new RangeError("True anomaly lies outside the physical branch of this conic.");
  const radius=p/denominator, factor=Math.sqrt(muM3S2/p);
  const rpf={x:radius*Math.cos(nu),y:radius*Math.sin(nu),z:0};
  const vpf={x:-factor*Math.sin(nu),y:factor*(e+Math.cos(nu)),z:0};
  return {
    positionM:rotatePerifocal(rpf,elements.inclinationRad,elements.longitudeAscendingNodeRad,elements.argumentOfPeriapsisRad),
    velocityMps:rotatePerifocal(vpf,elements.inclinationRad,elements.longitudeAscendingNodeRad,elements.argumentOfPeriapsisRad),
    frame:elements.frame
  };
}

/** Fixed-step RK4 two-body propagation for validation and short numerical arcs. */
export function propagateTwoBodyRK4(initial:CartesianState,muM3S2:number,elapsedSeconds:number,maximumStepSeconds=10):CartesianState{
 if(!(muM3S2>0)||!Number.isFinite(elapsedSeconds)||!(maximumStepSeconds>0)||!Number.isFinite(maximumStepSeconds))
  throw new RangeError("RK4 propagation parameters must be finite and positive.");
 const steps=Math.max(1,Math.ceil(Math.abs(elapsedSeconds)/maximumStepSeconds)),dt=elapsedSeconds/steps;
 let r=initial.positionM,v=initial.velocityMps;
 const acceleration=(p:Vec3):Vec3=>{const radius=norm(p);if(!(radius>0))throw new RangeError("Two-body propagation reached point-mass centre.");return mul(p,-muM3S2/(radius*radius*radius));};
 for(let index=0;index<steps;index++){
  const k1r=v,k1v=acceleration(r);
  const k2r=add(v,mul(k1v,dt/2)),k2v=acceleration(add(r,mul(k1r,dt/2)));
  const k3r=add(v,mul(k2v,dt/2)),k3v=acceleration(add(r,mul(k2r,dt/2)));
  const k4r=add(v,mul(k3v,dt)),k4v=acceleration(add(r,mul(k3r,dt)));
  const dr=mul(add(add(k1r,mul(k2r,2)),add(mul(k3r,2),k4r)),dt/6);
  const dv=mul(add(add(k1v,mul(k2v,2)),add(mul(k3v,2),k4v)),dt/6);
  r=add(r,dr);v=add(v,dv);
 }
 return{positionM:r,velocityMps:v,frame:initial.frame};
}

export function propagateKeplerian(state:CartesianState, muM3S2:number, elapsedSeconds:number):CartesianState {
  if (!Number.isFinite(elapsedSeconds)) throw new RangeError("Elapsed time must be finite.");
  const el=elementsFromState(state,muM3S2), e=el.eccentricity, nu0=el.trueAnomalyRad, p=el.semiLatusRectumM;
  let nu:number;
  if(el.conicType==="elliptic"){
    const a=el.semiMajorAxisM as number;
    const E0=2*Math.atan2(Math.sqrt(1-e)*Math.sin(nu0/2),Math.sqrt(1+e)*Math.cos(nu0/2));
    const mean0=E0-e*Math.sin(E0), mean=mean0+Math.sqrt(muM3S2/(a*a*a))*elapsedSeconds;
    let E=mean;
    for(let j=0;j<20;j++){const f=E-e*Math.sin(E)-mean;const d=f/(1-e*Math.cos(E));E-=d;if(Math.abs(d)<1e-13)break;}
    nu=2*Math.atan2(Math.sqrt(1+e)*Math.sin(E/2),Math.sqrt(1-e)*Math.cos(E/2));
  } else if(el.conicType==="hyperbolic"){
    const q0=Math.sqrt((e-1)/(e+1))*Math.tan(nu0/2);
    const H0=2*Math.atanh(q0), m0=e*Math.sinh(H0)-H0;
    const a=el.semiMajorAxisM as number;
    const m=m0+Math.sqrt(muM3S2/Math.pow(-a,3))*elapsedSeconds;
    let H=Math.asinh(m/e);
    for(let j=0;j<30;j++){const f=e*Math.sinh(H)-H-m;const d=f/(e*Math.cosh(H)-1);H-=d;if(Math.abs(d)<1e-13)break;}
    nu=2*Math.atan2(Math.sqrt(e+1)*Math.sinh(H/2),Math.sqrt(e-1)*Math.cosh(H/2));
  } else {
    const d0=Math.tan(nu0/2);
    const b0=d0+d0*d0*d0/3;
    const b=b0+2*elapsedSeconds/Math.sqrt(p*p*p/muM3S2);
    let d=Math.cbrt(3*b);
    for(let j=0;j<30;j++){const f=d+d*d*d/3-b;const step=f/(1+d*d);d-=step;if(Math.abs(step)<1e-13)break;}
    nu=2*Math.atan(d);
  }
  return stateFromElements({...el,trueAnomalyRad:nu},muM3S2);
}

export interface HohmannTransfer {
  readonly departureDeltaVMps:number;
  readonly arrivalDeltaVMps:number;
  readonly transferTimeS:number;
  readonly transferSemiMajorAxisM:number;
}
export function hohmannTransfer(muM3S2:number, initialRadiusM:number, finalRadiusM:number):HohmannTransfer {
  if(!(muM3S2>0&&initialRadiusM>0&&finalRadiusM>0)||initialRadiusM===finalRadiusM)
    throw new RangeError("Hohmann transfer requires positive GM and distinct positive radii.");
  const a=(initialRadiusM+finalRadiusM)/2;
  const v1=Math.sqrt(muM3S2/initialRadiusM), vt1=Math.sqrt(muM3S2*(2/initialRadiusM-1/a));
  const v2=Math.sqrt(muM3S2/finalRadiusM), vt2=Math.sqrt(muM3S2*(2/finalRadiusM-1/a));
  return {departureDeltaVMps:vt1-v1,arrivalDeltaVMps:v2-vt2,
    transferTimeS:Math.PI*Math.sqrt(a*a*a/muM3S2),transferSemiMajorAxisM:a};
}

/** Tangential burn to circularize at the current radius in the current plane. */
export function circularizationDeltaV(state:CartesianState,muM3S2:number):Vec3 {
  const r=state.positionM, radius=norm(r), h=cross(r,state.velocityMps);
  const direction=unit(cross(h,r));
  const desired=mul(direction,Math.sqrt(muM3S2/radius));
  return sub(desired,state.velocityMps);
}

/** Patched-conic flyby. Returns outgoing inertial velocity; planet velocity is inertial. */
export interface RelativeStateRTN {
 readonly positionM:Vec3;
 readonly velocityMps:Vec3;
}
export interface RendezvousBurns {
 readonly departureDeltaVMps:Vec3;
 readonly arrivalDeltaVMps:Vec3;
 readonly timeOfFlightS:number;
 readonly model:"Clohessy-Wiltshire linearized circular-reference-orbit";
}

/** Linearized Hill/Clohessy–Wiltshire relative-motion propagation in RTN axes. */
export function propagateClohessyWiltshire(
 state:RelativeStateRTN,meanMotionRadS:number,elapsedSeconds:number
):RelativeStateRTN{
 if(!(meanMotionRadS>0)||!Number.isFinite(elapsedSeconds))throw new RangeError("CW mean motion and elapsed time are invalid.");
 const n=meanMotionRadS,t=elapsedSeconds,nt=n*t,s=Math.sin(nt),c=Math.cos(nt);
 const x=state.positionM.x,y=state.positionM.y,z=state.positionM.z;
 const vx=state.velocityMps.x,vy=state.velocityMps.y,vz=state.velocityMps.z;
 return{
  positionM:{
   x:(4-3*c)*x+(s/n)*vx+(2*(1-c)/n)*vy,
   y:6*(s-nt)*x+y-(2*(1-c)/n)*vx+((4*s-3*nt)/n)*vy,
   z:c*z+(s/n)*vz
  },
  velocityMps:{
   x:3*n*s*x+c*vx+2*s*vy,
   y:6*n*(c-1)*x-2*s*vx+(4*c-3)*vy,
   z:-n*s*z+c*vz
  }
 };
}

/**
 * Two-impulse linearized rendezvous targeting zero relative position and
 * velocity after a specified coast time. Valid only for close-range motion
 * about a circular reference orbit and a nonsingular transfer duration.
 */
export function planClohessyWiltshireRendezvous(
 initial:RelativeStateRTN,meanMotionRadS:number,timeOfFlightS:number
):RendezvousBurns{
 if(!(meanMotionRadS>0)||!(timeOfFlightS>0)||!Number.isFinite(timeOfFlightS))
  throw new RangeError("Rendezvous mean motion and flight time must be positive.");
 const n=meanMotionRadS,nt=n*timeOfFlightS,s=Math.sin(nt),c=Math.cos(nt);
 const p=initial.positionM,v=initial.velocityMps;
 const rrX=(4-3*c)*p.x,rrY=6*(s-nt)*p.x+p.y,rrZ=c*p.z;
 const m11=s/n,m12=2*(1-c)/n,m21=-2*(1-c)/n,m22=(4*s-3*nt)/n,m33=s/n;
 const determinant=m11*m22-m12*m21;
 if(Math.abs(determinant)<1e-12||Math.abs(m33)<1e-12)
  throw new RangeError("Rendezvous transfer matrix is singular at this flight time.");
 const requiredVelocity={
  x:-(m22*rrX-m12*rrY)/determinant,
  y:-(-m21*rrX+m11*rrY)/determinant,
  z:-rrZ/m33
 };
 const departure={x:requiredVelocity.x-v.x,y:requiredVelocity.y-v.y,z:requiredVelocity.z-v.z};
 const coast=propagateClohessyWiltshire({positionM:p,velocityMps:requiredVelocity},n,timeOfFlightS);
 return{
  departureDeltaVMps:departure,
  arrivalDeltaVMps:{x:-coast.velocityMps.x,y:-coast.velocityMps.y,z:-coast.velocityMps.z},
  timeOfFlightS,model:"Clohessy-Wiltshire linearized circular-reference-orbit"
 };
}

/** Patched-conic flyby; caller supplies the physical flyby-plane normal. */
export function gravityAssistVelocity(
 planetVelocityMps:Vec3,incomingRelativeVelocityMps:Vec3,bodyMuM3S2:number,
 periapsisRadiusM:number,flybyPlaneNormal:Vec3
):Vec3{
 const speed=norm(incomingRelativeVelocityMps);
 if(!(speed>0)||!(bodyMuM3S2>0)||!(periapsisRadiusM>0))throw new RangeError("Flyby speed, GM and periapsis must be positive.");
 const velocityDirection=unit(incomingRelativeVelocityMps);
 const projectedNormal=sub(flybyPlaneNormal,mul(velocityDirection,dot(flybyPlaneNormal,velocityDirection)));
 if(norm(projectedNormal)<1e-12)throw new RangeError("Flyby-plane normal cannot be parallel to incoming excess velocity.");
 const axis=unit(projectedNormal);
 const turn=2*Math.asin(1/(1+periapsisRadiusM*speed*speed/bodyMuM3S2));
 const cosine=Math.cos(turn),sine=Math.sin(turn);
 const rotated=add(add(mul(incomingRelativeVelocityMps,cosine),mul(cross(axis,incomingRelativeVelocityMps),sine)),
  mul(axis,dot(axis,incomingRelativeVelocityMps)*(1-cosine)));
 return add(planetVelocityMps,rotated);
}

/** Collinear L1/L2/L3 roots of the circular restricted three-body problem. */
export function collinearLagrangePoints(separationM:number,secondaryMassRatio:number):Readonly<{l1:Vec3;l2:Vec3;l3:Vec3}>{
 if(!(separationM>0)||!(secondaryMassRatio>0&&secondaryMassRatio<0.5))throw new RangeError("CR3BP separation and mass ratio are invalid.");
 const mu=secondaryMassRatio,primaryX=-mu,secondaryX=1-mu;
 const equilibrium=(x:number):number=>x-(1-mu)*(x+mu)/Math.pow(Math.abs(x+mu),3)
  -mu*(x-(1-mu))/Math.pow(Math.abs(x-(1-mu)),3);
 const root=(lower:number,upper:number):number=>{
  let lo=lower,hi=upper,flo=equilibrium(lo),fhi=equilibrium(hi);
  if(flo*fhi>=0)throw new RangeError("Could not bracket collinear Lagrange point.");
  for(let i=0;i<100;i++){const mid=(lo+hi)/2,fm=equilibrium(mid);
   if(Math.abs(fm)<1e-13||Math.abs(hi-lo)<1e-13)return mid;
   if(flo*fm<0)hi=mid;else{lo=mid;flo=fm;}
  }
  return(lo+hi)/2;
 };
 const epsilon=1e-8;
 return{l1:{x:root(primaryX+epsilon,secondaryX-epsilon)*separationM,y:0,z:0},
  l2:{x:root(secondaryX+epsilon,2)*separationM,y:0,z:0},
  l3:{x:root(-2,primaryX-epsilon)*separationM,y:0,z:0}};
}

/**
 * Two-body restricted circular approximation; L4/L5 are exact in that model.
 * Returned coordinates are in the barycentric rotating frame: the primary is
 * at x = -mu*a, the secondary at x = (1-mu)*a, and both lie in the z = 0 plane,
 * where a is the primary-secondary separation and mu is the secondary mass ratio.
 */
export function triangularLagrangePoints(separationM:number, secondaryMassRatio:number):Readonly<{l4:Vec3;l5:Vec3}> {
  if(!(separationM>0)||!(secondaryMassRatio>0&&secondaryMassRatio<0.5))
    throw new RangeError("Separation and secondary mass ratio are outside the CR3BP domain.");
  const x=separationM*(0.5-secondaryMassRatio), y=separationM*Math.sqrt(3)/2;
  return {l4:{x,y,z:0},l5:{x,y:-y,z:0}};
}
