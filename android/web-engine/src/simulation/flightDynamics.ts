import { accelerationFromBody, selectHierarchicalGravityBody, type GravityBody } from "./gravity.ts";
import { aerodynamicDragAcceleration, aerodynamicLiftAcceleration, geopotentialAltitudeFromGeometricAltitudeM, SHUTTLE_MEAN_AERODYNAMIC_CHORD_M, spaceShuttleEntryCoefficients, suttonGravesStagnationHeatFluxWm2, usStandardAtmosphere } from "./earthAtmosphere.ts";
/**
 * Deterministic 6DOF rigid-body flight dynamics. SI units throughout.
 * Body axes: +X starboard, +Y up, -Z forward. Quaternion maps body to inertial.
 * Gravity is supplied by ephemeris-positioned point-mass sources; atmosphere is separate.
 */
export interface Vec3 { readonly x:number; readonly y:number; readonly z:number; }
export interface Quaternion { readonly w:number; readonly x:number; readonly y:number; readonly z:number; }
export interface DiagonalInertia { readonly xKgM2:number; readonly yKgM2:number; readonly zKgM2:number; }
export interface SpacecraftConfig {
  readonly id:"space-shuttle"|"deep-space-shuttle";
  readonly displayName:string;
  readonly propulsionName:string;
  readonly dryMassKg:number;
  readonly propellantCapacityKg:number;
  readonly engineMaxThrustN:number;
  readonly engineSpecificImpulseS:number;
  readonly rcsMaxForceN:number;
  readonly rcsSpecificImpulseS:number;
  readonly rcsMaxTorqueNm:number;
  readonly rcsLeverArmM:number;
  readonly inertia:DiagonalInertia;
  readonly parameterStatus:string;
  readonly aerodynamics?:Readonly<{referenceAreaM2:number;referenceBodyMeanRadiusM:number;noseRadiusM:number}>;
}
export interface FlightControls {
  readonly throttle:number;
  readonly translation:Vec3;
  readonly rotation:Vec3;
}
export interface FlightState {
  readonly positionM:Vec3;
  readonly velocityMps:Vec3;
  readonly accelerationMps2:Vec3;
  readonly orientation:Quaternion;
  readonly angularVelocityRadPerSec:Vec3;
  readonly angularAccelerationRadPerSec2:Vec3;
  readonly propellantKg:number;
  readonly massKg:number;
  readonly simulationTimeS:number;
  readonly mainThrustN:number;
  readonly rcsForceN:number;
  readonly controlTorqueNm:Vec3;
  readonly environment:AtmosphericFlightTelemetry|null;
}
export interface AtmosphericFlightTelemetry {
  readonly altitudeM:number;
  readonly geopotentialAltitudeM:number;
  readonly densityKgM3:number;
  readonly pressurePa:number;
  readonly temperatureK:number;
  readonly machNumber:number;
  readonly angleOfAttackDeg:number;
  readonly meanFreePathM:number;
  readonly knudsenNumber:number;
  readonly dragCoefficient:number|null;
  readonly liftCoefficient:number|null;
  readonly aerodynamicRegime:"continuum"|"transition"|"free-molecular"|null;
  readonly dragAccelerationMps2:Vec3;
  readonly liftAccelerationMps2:Vec3;
  readonly stagnationHeatFluxWm2:number|null;
}
export const G0_MPS2=9.80665;
export const FIXED_PHYSICS_STEP_S=1/120;
export const ZERO_VECTOR:Vec3=Object.freeze({x:0,y:0,z:0});
export const IDENTITY_QUATERNION:Quaternion=Object.freeze({w:1,x:0,y:0,z:0});
export const SPACECRAFT_CONFIGS:Readonly<Record<SpacecraftConfig["id"],SpacecraftConfig>>=Object.freeze({
 "space-shuttle":Object.freeze({
  id:"space-shuttle",displayName:"SPACE SHUTTLE ORBITER",propulsionName:"OMS / RCS",
  dryMassKg:78000,propellantCapacityKg:4800,engineMaxThrustN:53400,
  engineSpecificImpulseS:316,rcsMaxForceN:2000,rcsSpecificImpulseS:220,
  rcsMaxTorqueNm:18000,rcsLeverArmM:8,
  inertia:Object.freeze({xKgM2:3.4e6,yKgM2:4.5e6,zKgM2:1.1e6}),
  // NASA Shuttle Orbiter nose radius: 62 in = 1.5748 m (NASA report 1970-0005887).
  aerodynamics:Object.freeze({referenceAreaM2:249.9,referenceBodyMeanRadiusM:6_371_008.8,noseRadiusM:1.5748}),
  parameterStatus:"SIMULATOR ESTIMATES · NOT FLIGHT-CERTIFIED"
 }),
 "deep-space-shuttle":Object.freeze({
  id:"deep-space-shuttle",displayName:"DEEP SPACE SHUTTLE",
  propulsionName:"FICTIONAL DEEP-SPACE DRIVE / RCS",
  dryMassKg:95000,propellantCapacityKg:30000,engineMaxThrustN:420000,
  engineSpecificImpulseS:900,rcsMaxForceN:9000,rcsSpecificImpulseS:300,
  rcsMaxTorqueNm:45000,rcsLeverArmM:12,
  inertia:Object.freeze({xKgM2:8.5e6,yKgM2:1.1e7,zKgM2:4.2e6}),
  parameterStatus:"FICTIONAL CONFIGURATION · ESTIMATED PARAMETERS"
 })
});
export const NEUTRAL_CONTROLS:FlightControls=Object.freeze({
 throttle:0,translation:ZERO_VECTOR,rotation:ZERO_VECTOR
});
function add(a:Vec3,b:Vec3):Vec3{return{x:a.x+b.x,y:a.y+b.y,z:a.z+b.z};}
function sub(a:Vec3,b:Vec3):Vec3{return{x:a.x-b.x,y:a.y-b.y,z:a.z-b.z};}
function mul(v:Vec3,s:number):Vec3{return{x:v.x*s,y:v.y*s,z:v.z*s};}
function dot(a:Vec3,b:Vec3):number{return a.x*b.x+a.y*b.y+a.z*b.z;}
function cross(a:Vec3,b:Vec3):Vec3{return{x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x};}
export function magnitude(v:Vec3):number{return Math.sqrt(dot(v,v));}
function clamp(v:number,min:number,max:number):number{return Math.min(max,Math.max(min,v));}
function normalizeControls(c:FlightControls):FlightControls{
 return{throttle:clamp(c.throttle,0,1),
  translation:{x:clamp(c.translation.x,-1,1),y:clamp(c.translation.y,-1,1),z:clamp(c.translation.z,-1,1)},
  rotation:{x:clamp(c.rotation.x,-1,1),y:clamp(c.rotation.y,-1,1),z:clamp(c.rotation.z,-1,1)}};
}
export function quaternionNormalize(q:Quaternion):Quaternion{
 const n=Math.sqrt(q.w*q.w+q.x*q.x+q.y*q.y+q.z*q.z);
 if(!Number.isFinite(n)||n<1e-15)throw new Error("Spacecraft orientation quaternion is invalid.");
 return{w:q.w/n,x:q.x/n,y:q.y/n,z:q.z/n};
}
function quaternionMultiply(a:Quaternion,b:Quaternion):Quaternion{
 return{w:a.w*b.w-a.x*b.x-a.y*b.y-a.z*b.z,
 x:a.w*b.x+a.x*b.w+a.y*b.z-a.z*b.y,
 y:a.w*b.y-a.x*b.z+a.y*b.w+a.z*b.x,
 z:a.w*b.z+a.x*b.y-a.y*b.x+a.z*b.w};
}
export function rotateBodyVectorToWorld(qInput:Quaternion,v:Vec3):Vec3{
 const q=quaternionNormalize(qInput),u={x:q.x,y:q.y,z:q.z};
 const uv=cross(u,v),uuv=cross(u,uv);
 return add(v,add(mul(uv,2*q.w),mul(uuv,2)));
}
function quaternionFromAngularVelocity(w:Vec3,dt:number):Quaternion{
 const speed=magnitude(w),angle=speed*dt;
 if(angle<1e-12)return quaternionNormalize({w:1,x:w.x*dt*.5,y:w.y*dt*.5,z:w.z*dt*.5});
 const half=angle*.5,factor=Math.sin(half)/speed;
 return{w:Math.cos(half),x:w.x*factor,y:w.y*factor,z:w.z*factor};
}
function validateConfig(c:SpacecraftConfig):void{
 const positive=[c.dryMassKg,c.engineSpecificImpulseS,c.rcsSpecificImpulseS,c.rcsLeverArmM,
  c.inertia.xKgM2,c.inertia.yKgM2,c.inertia.zKgM2];
 if(positive.some(v=>!Number.isFinite(v)||v<=0))throw new Error("Spacecraft mass, inertia, lever arm and Isp must be positive.");
 const nonnegative=[c.propellantCapacityKg,c.engineMaxThrustN,c.rcsMaxForceN,c.rcsMaxTorqueNm];
 if(nonnegative.some(v=>!Number.isFinite(v)||v<0))throw new Error("Propellant and actuator limits cannot be negative.");
}
export function createInitialFlightState(c:SpacecraftConfig,positionM:Vec3=ZERO_VECTOR,velocityMps:Vec3=ZERO_VECTOR):FlightState{
 validateConfig(c);
 return{positionM:{...positionM},velocityMps:{...velocityMps},accelerationMps2:ZERO_VECTOR,
 orientation:IDENTITY_QUATERNION,angularVelocityRadPerSec:ZERO_VECTOR,
 angularAccelerationRadPerSec2:ZERO_VECTOR,propellantKg:c.propellantCapacityKg,
 massKg:c.dryMassKg+c.propellantCapacityKg,simulationTimeS:0,
 mainThrustN:0,rcsForceN:0,controlTorqueNm:ZERO_VECTOR,environment:null};
}
export function stepFlight(state:FlightState,input:FlightControls,c:SpacecraftConfig,dt:number,gravityBodies:readonly GravityBody[]=[]):FlightState{
 validateConfig(c);
 if(!Number.isFinite(dt)||dt<=0||dt>.25)throw new Error("Physics timestep must be in (0, 0.25] seconds.");
 const controls=normalizeControls(input);
 const requestedMain=controls.throttle*c.engineMaxThrustN;
 const requestedRcs=mul(controls.translation,c.rcsMaxForceN);
 // The pilot yaw axis also commands a modest body-roll RCS component so a heading change
 // produces an aircraft-like bank. Both components are real actuator torque integrated below.
 const yawBankAssistRatio=0.35;
 const mixedRotation={x:controls.rotation.x,y:controls.rotation.y,
  z:controls.rotation.z-controls.rotation.y*yawBankAssistRatio};
 const requestedTorque=mul(mixedRotation,c.rcsMaxTorqueNm);
 const mainFlow=requestedMain/(c.engineSpecificImpulseS*G0_MPS2);
 const rcsEquivalent=magnitude(requestedRcs)+magnitude(requestedTorque)/c.rcsLeverArmM;
 const rcsFlow=rcsEquivalent/(c.rcsSpecificImpulseS*G0_MPS2);
 const requestedFuel=(mainFlow+rcsFlow)*dt;
 const actuatorScale=requestedFuel>0?Math.min(1,state.propellantKg/requestedFuel):1;
 const mainThrust=requestedMain*actuatorScale;
 const rcs=mul(requestedRcs,actuatorScale);
 const torque=mul(requestedTorque,actuatorScale);
 const usedFuel=Math.min(state.propellantKg,requestedFuel);
 const nextFuel=Math.max(0,state.propellantKg-usedFuel);
 const averageMass=Math.max(c.dryMassKg,state.massKg-usedFuel*.5);

 // Main engine thrust is along body -Z. Convert body force to inertial frame.
 const forceBody=add({x:0,y:0,z:-mainThrust},rcs);
 const thrustAcceleration=mul(rotateBodyVectorToWorld(state.orientation,forceBody),1/averageMass);
 // Advance cached ephemeris sources from their common reference epoch using their
 // instantaneous velocities. This is local first-order drift, not an N-body ephemeris.
 const gravityBodiesAtCurrentTime=gravityBodies.map(body=>{
  if(!body.velocityMps)return body;
  const referenceTime=body.referenceEpochSimulationTimeS??0;
  const elapsedS=state.simulationTimeS-referenceTime;
  return{...body,positionM:add(body.positionM,mul(body.velocityMps,elapsedS))};
 });
 // Re-evaluate the parent/child SOI hierarchy at every fixed physics step.
 const selectedGravityBody=gravityBodiesAtCurrentTime.length>0
  ?selectHierarchicalGravityBody(state.positionM,gravityBodiesAtCurrentTime):null;
 const gravityAcceleration=selectedGravityBody
  ?accelerationFromBody(state.positionM,selectedGravityBody):ZERO_VECTOR;
 let aerodynamicAcceleration:Vec3=ZERO_VECTOR;
 let environment:AtmosphericFlightTelemetry|null=null;
 const aeroConfig=c.aerodynamics;
 const airspeed=magnitude(state.velocityMps);
 if(aeroConfig&&airspeed>0){
  const radiusM=magnitude(state.positionM);
  if(radiusM>0){
   const geometricAltitudeM=radiusM-aeroConfig.referenceBodyMeanRadiusM;
   const geopotentialAltitudeM=geopotentialAltitudeFromGeometricAltitudeM(geometricAltitudeM);
   const atmosphere=usStandardAtmosphere(geopotentialAltitudeM);
   if(atmosphere){
    const mach=airspeed/atmosphere.speedOfSoundMps;
    const bodyForwardWorld=rotateBodyVectorToWorld(state.orientation,{x:0,y:0,z:-1});
    const cosineAlpha=clamp(dot(bodyForwardWorld,mul(state.velocityMps,1/airspeed)),-1,1);
    const alphaDeg=Math.acos(cosineAlpha)*180/Math.PI;
    const meanFreePathM=atmosphere.meanFreePathM;
    const knudsenNumber=meanFreePathM/SHUTTLE_MEAN_AERODYNAMIC_CHORD_M;
    // NASA-TM-111566 force resolution: Cd=Ca*cos(alpha)+Cn*sin(alpha); Cl=Cn*cos(alpha)-Ca*sin(alpha).
    const coefficients=spaceShuttleEntryCoefficients(alphaDeg,mach,knudsenNumber);
    const dragAcceleration=coefficients
     ?aerodynamicDragAcceleration(state.velocityMps,atmosphere.densityKgM3,
       coefficients.dragCoefficient,aeroConfig.referenceAreaM2,averageMass):ZERO_VECTOR;
    const liftAcceleration=coefficients
     ?aerodynamicLiftAcceleration(state.velocityMps,bodyForwardWorld,atmosphere.densityKgM3,
       coefficients.liftCoefficient,aeroConfig.referenceAreaM2,averageMass):ZERO_VECTOR;
    aerodynamicAcceleration=add(dragAcceleration,liftAcceleration);
    // Sutton–Graves is used only for continuum, hypersonic stagnation heating; it is not a TPS limit.
    const stagnationHeatFluxWm2=knudsenNumber<=1e-3&&mach>=5
     ?suttonGravesStagnationHeatFluxWm2(atmosphere.densityKgM3,airspeed,aeroConfig.noseRadiusM):null;
    environment={altitudeM:geometricAltitudeM,geopotentialAltitudeM,densityKgM3:atmosphere.densityKgM3,
     pressurePa:atmosphere.pressurePa,temperatureK:atmosphere.temperatureK,machNumber:mach,
     angleOfAttackDeg:alphaDeg,meanFreePathM,knudsenNumber,
     dragCoefficient:coefficients?.dragCoefficient??null,liftCoefficient:coefficients?.liftCoefficient??null,
     aerodynamicRegime:coefficients?.regime??null,dragAccelerationMps2:dragAcceleration,
     liftAccelerationMps2:liftAcceleration,stagnationHeatFluxWm2};
   }
  }
 }
 const acceleration=add(add(thrustAcceleration,gravityAcceleration),aerodynamicAcceleration);
 const velocity=add(state.velocityMps,mul(acceleration,dt));
 const position=add(state.positionM,mul(velocity,dt));

 // I*omega_dot = torque - omega x (I*omega), in body coordinates.
 const omega=state.angularVelocityRadPerSec;
 const inertiaOmega={x:c.inertia.xKgM2*omega.x,y:c.inertia.yKgM2*omega.y,z:c.inertia.zKgM2*omega.z};
 const netTorque=sub(torque,cross(omega,inertiaOmega));
 const angularAcceleration={x:netTorque.x/c.inertia.xKgM2,
  y:netTorque.y/c.inertia.yKgM2,z:netTorque.z/c.inertia.zKgM2};
 const nextOmega=add(omega,mul(angularAcceleration,dt));
 const averageOmega=mul(add(omega,nextOmega),.5);
 const orientation=quaternionNormalize(quaternionMultiply(
  state.orientation,quaternionFromAngularVelocity(averageOmega,dt)));
 return{positionM:position,velocityMps:velocity,accelerationMps2:acceleration,
  orientation,angularVelocityRadPerSec:nextOmega,angularAccelerationRadPerSec2:angularAcceleration,
  propellantKg:nextFuel,massKg:c.dryMassKg+nextFuel,simulationTimeS:state.simulationTimeS+dt,
  mainThrustN:mainThrust,rcsForceN:magnitude(rcs),controlTorqueNm:torque,environment};
}
export function interpolateQuaternion(a:Quaternion,b:Quaternion,alphaInput:number):Quaternion{
 const alpha=clamp(alphaInput,0,1);
 let end=b;
 if(a.w*b.w+a.x*b.x+a.y*b.y+a.z*b.z<0)end={w:-b.w,x:-b.x,y:-b.y,z:-b.z};
 return quaternionNormalize({w:a.w+(end.w-a.w)*alpha,x:a.x+(end.x-a.x)*alpha,
  y:a.y+(end.y-a.y)*alpha,z:a.z+(end.z-a.z)*alpha});
}
export function interpolateFlightState(a:FlightState,b:FlightState,alphaInput:number):FlightState{
 const alpha=clamp(alphaInput,0,1),lerp=(x:Vec3,y:Vec3)=>add(x,mul(sub(y,x),alpha));
 return{...b,positionM:lerp(a.positionM,b.positionM),velocityMps:lerp(a.velocityMps,b.velocityMps),
  accelerationMps2:b.accelerationMps2,orientation:interpolateQuaternion(a.orientation,b.orientation,alpha),
  angularVelocityRadPerSec:lerp(a.angularVelocityRadPerSec,b.angularVelocityRadPerSec),
  angularAccelerationRadPerSec2:b.angularAccelerationRadPerSec2};
}
export class FixedStepFlightSimulation{
 private accumulator=0;
 private controls:FlightControls=NEUTRAL_CONTROLS;
 readonly config:SpacecraftConfig;
 private previous:FlightState;
 private current:FlightState;
 private readonly gravityBodies:readonly GravityBody[];
 constructor(config:SpacecraftConfig,initialState:FlightState=createInitialFlightState(config),gravityBodies:readonly GravityBody[]=[]){
  validateConfig(config);this.config=config;this.gravityBodies=gravityBodies;this.previous=initialState;this.current=initialState;
 }
 get previousState():FlightState{return this.previous;}
 get currentState():FlightState{return this.current;}
 get interpolationAlpha():number{return this.accumulator/FIXED_PHYSICS_STEP_S;}
 setControls(controls:FlightControls):void{this.controls=normalizeControls(controls);}
 advance(realDeltaS:number):number{
  if(!Number.isFinite(realDeltaS)||realDeltaS<0)throw new Error("Frame time must be finite and non-negative.");
  // Cap suspended-app catch-up; never substitute a variable physics timestep.
  this.accumulator+=Math.min(realDeltaS,.25);
  let steps=0;
  while(this.accumulator+1e-12>=FIXED_PHYSICS_STEP_S&&steps<30){
   this.previous=this.current;
   this.current=stepFlight(this.current,this.controls,this.config,FIXED_PHYSICS_STEP_S,this.gravityBodies);
   this.accumulator-=FIXED_PHYSICS_STEP_S;steps++;
  }
  return steps;
 }
 reset(state:FlightState=createInitialFlightState(this.config)):void{
  this.previous=state;this.current=state;this.accumulator=0;this.controls=NEUTRAL_CONTROLS;
 }
}
