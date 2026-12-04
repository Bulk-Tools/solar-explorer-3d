import assert from "node:assert/strict";
import test from "node:test";
import {FIXED_PHYSICS_STEP_S,FixedStepFlightSimulation,SPACECRAFT_CONFIGS,createInitialFlightState,magnitude,quaternionNormalize,rotateBodyVectorToWorld,stepFlight} from "./flightDynamics.ts";
import {MAIN_ENGINE_BELL_POSITIONS} from "../spacecraft/mainEngineLayout.ts";
import {EARTH_GRAVITY_BODY,accelerationFromBody} from "./gravity.ts";
import {usStandardAtmosphere,spaceShuttleEntryAxialDragCoefficient,spaceShuttleEntryNormalForceCoefficient,spaceShuttleEntryDragCoefficient} from "./earthAtmosphere.ts";
import {EARTH_EQUATORIAL_RADIUS_M,EARTH_GM_M3_S2,circularOrbitVelocityMps} from "./orbitalMechanics.ts";
const config=SPACECRAFT_CONFIGS["deep-space-shuttle"];
const neutral={throttle:0,translation:{x:0,y:0,z:0},rotation:{x:0,y:0,z:0}};
test("main thrust accelerates along body -Z",()=>{
 const s=stepFlight(createInitialFlightState(config),{...neutral,throttle:1},config,.01);
 assert.ok(s.velocityMps.z<0);assert.ok(s.accelerationMps2.z<0);assert.ok(s.mainThrustN>0);
});
test("RCS translates along all three body axes",()=>{
 const s=stepFlight(createInitialFlightState(config),{...neutral,translation:{x:1,y:-1,z:1}},config,.01);
 assert.ok(s.accelerationMps2.x>0);assert.ok(s.accelerationMps2.y<0);assert.ok(s.accelerationMps2.z>0);
});
test("roll pitch yaw produce angular motion and normalized quaternion",()=>{
 const s=stepFlight(createInitialFlightState(config),{...neutral,rotation:{x:1,y:-1,z:.5}},config,.02);
 assert.ok(magnitude(s.angularVelocityRadPerSec)>0);
 const q=s.orientation;assert.ok(Math.abs(Math.hypot(q.w,q.x,q.y,q.z)-1)<1e-12);
});
test("propellant consumption reduces mass without crossing dry mass",()=>{
 const initial=createInitialFlightState(config),s=stepFlight(initial,{...neutral,throttle:1},config,.1);
 assert.ok(s.propellantKg<initial.propellantKg);assert.ok(s.massKg<initial.massKg);
 assert.ok(s.massKg>=config.dryMassKg);
});
test("empty tank produces no thrust or RCS output",()=>{
 const initial={...createInitialFlightState(config),propellantKg:0,massKg:config.dryMassKg};
 const s=stepFlight(initial,{throttle:1,translation:{x:1,y:0,z:0},rotation:{x:0,y:1,z:0}},config,.01);
 assert.equal(s.mainThrustN,0);assert.equal(s.rcsForceN,0);
 assert.ok(Object.values(s.controlTorqueNm).every(value=>value===0));
});
test("unforced inertial motion preserves velocity",()=>{
 const initial={...createInitialFlightState(config),velocityMps:{x:12,y:-3,z:4}};
 const s=stepFlight(initial,neutral,config,.1);
 assert.deepEqual(s.velocityMps,initial.velocityMps);
 assert.ok(Math.abs(s.positionM.x-1.2)<1e-12);
});
test("fixed-step simulation is deterministic for identical controls",()=>{
 const a=new FixedStepFlightSimulation(config),b=new FixedStepFlightSimulation(config);
 const controls={throttle:.63,translation:{x:.2,y:-.1,z:.3},rotation:{x:.15,y:.08,z:-.12}};
 a.setControls(controls);b.setControls(controls);
 for(let i=0;i<240;i++){a.advance(1/120);b.advance(1/120);}
 assert.deepEqual(a.currentState,b.currentState);assert.ok(Math.abs(a.currentState.simulationTimeS-2)<1e-12);
});
test("different render frame partitions produce identical fixed-step state",()=>{
 const a=new FixedStepFlightSimulation(config),b=new FixedStepFlightSimulation(config);
 a.setControls({...neutral,throttle:.4});b.setControls({...neutral,throttle:.4});
 for(let i=0;i<120;i++)a.advance(1/120);
 for(let i=0;i<60;i++)b.advance(1/60);
 assert.deepEqual(a.currentState,b.currentState);
});
test("invalid timestep and zero quaternion are rejected",()=>{
 assert.throws(()=>stepFlight(createInitialFlightState(config),neutral,config,0));
 assert.throws(()=>quaternionNormalize({w:0,x:0,y:0,z:0}));
});

test("historical orbiter dry mass uses the 78000 kg empty-mass estimate",()=>{
 const orbiter=SPACECRAFT_CONFIGS["space-shuttle"];
 assert.equal(orbiter.dryMassKg,78000);
 assert.equal(orbiter.parameterStatus,"SIMULATOR ESTIMATES · NOT FLIGHT-CERTIFIED");
});

test("orbiter model defines three triangular main-engine bell positions",()=>{
 assert.equal(MAIN_ENGINE_BELL_POSITIONS.length,3);
 assert.deepEqual(MAIN_ENGINE_BELL_POSITIONS.map(({x,y})=>({x,y})),[
  {x:-0.28,y:-0.08},{x:0,y:0.22},{x:0.28,y:-0.08}
 ]);
 assert.ok(MAIN_ENGINE_BELL_POSITIONS.every(position=>position.z===1.92));
});

test("fixed-step flight simulation applies Newtonian Earth gravity to authoritative acceleration",()=>{
 const radius=EARTH_EQUATORIAL_RADIUS_M+400_000;
 const speed=circularOrbitVelocityMps(EARTH_GM_M3_S2,radius);
 const initial=createInitialFlightState(config,{x:radius,y:0,z:0},{x:0,y:0,z:speed});
 const sim=new FixedStepFlightSimulation(config,initial,[EARTH_GRAVITY_BODY]);
 sim.advance(1/120);
 assert.ok(sim.currentState.accelerationMps2.x<0);
 assert.ok(Math.abs(sim.currentState.accelerationMps2.x+EARTH_GM_M3_S2/(radius*radius))<1e-9);
});

test("Earth-gravity flight simulation holds a 400 km circular orbit for one period",()=>{
 const radius=EARTH_EQUATORIAL_RADIUS_M+400_000;
 const circularSpeed=circularOrbitVelocityMps(EARTH_GM_M3_S2,radius);
 const initial=createInitialFlightState(config,{x:radius,y:0,z:0},{x:0,y:circularSpeed,z:0});
 const simulation=new FixedStepFlightSimulation(config,initial,[EARTH_GRAVITY_BODY]);
 const period=2*Math.PI*Math.sqrt(radius**3/EARTH_GM_M3_S2);
 const totalSteps=Math.round(period/FIXED_PHYSICS_STEP_S);
 let remaining=totalSteps;
 while(remaining>0){
  const batchSteps=Math.min(30,remaining);
  simulation.advance(batchSteps*FIXED_PHYSICS_STEP_S);
  remaining-=batchSteps;
 }
 const final=simulation.currentState;
 assert.ok(Math.abs(magnitude(final.positionM)-radius)<=100,
  "final radius drift exceeded 100 m: "+(magnitude(final.positionM)-radius));
 assert.ok(Math.abs(magnitude(final.velocityMps)-circularSpeed)<=1,
  "final speed error exceeded 1 m/s: "+(magnitude(final.velocityMps)-circularSpeed));
});

 
test("NASA Shuttle entry drag is coupled to flight acceleration within its documented regime",()=>{
 const orbiter=SPACECRAFT_CONFIGS["space-shuttle"];
 const radius=6_371_008.8+60_000;
 const speed=7_600;
 const half=25*Math.PI/180;
 const initial={...createInitialFlightState(orbiter,{x:radius,y:0,z:0},{x:0,y:speed,z:0}),
  orientation:{w:Math.cos(half),x:Math.sin(half),y:0,z:0}};
 const sim=new FixedStepFlightSimulation(orbiter,initial,[EARTH_GRAVITY_BODY]);
 sim.advance(1/120);
 assert.ok(sim.currentState.accelerationMps2.y<0,"drag must oppose the +Y relative airflow");
 const atmosphere=usStandardAtmosphere(59_440);
 assert.ok(atmosphere&&atmosphere.densityKgM3>0);
 const environment=sim.currentState.environment;
 assert.ok(environment);
 assert.ok(environment.dragCoefficient!==null&&environment.dragCoefficient>0);
 assert.ok(environment.liftCoefficient!==null&&environment.liftCoefficient>0);
 assert.ok(environment.dragAccelerationMps2.y<0);
 assert.ok(environment.liftAccelerationMps2.z<0);
 assert.ok(environment.stagnationHeatFluxWm2!==null&&environment.stagnationHeatFluxWm2>0);
 assert.ok(environment.knudsenNumber<1e-3);
 const axial=spaceShuttleEntryAxialDragCoefficient(40);
 const normal=spaceShuttleEntryNormalForceCoefficient(40);
 const totalDrag=spaceShuttleEntryDragCoefficient(40);
 assert.ok((axial??0)>0);
 assert.ok((normal??0)>1,"NASA normal-force coefficient must be included");
 assert.ok((totalDrag??0)>(axial??0),"normal-force projection must increase flow-aligned drag");
 assert.ok(Math.abs((totalDrag??0)-((axial??0)*Math.cos(40*Math.PI/180)+(normal??0)*Math.sin(40*Math.PI/180)))<1e-12);
 assert.equal(spaceShuttleEntryAxialDragCoefficient(90),null);
 assert.equal(spaceShuttleEntryNormalForceCoefficient(90),null);
 assert.equal(spaceShuttleEntryDragCoefficient(90),null);
});


test("flight integration switches its selected gravity source across nested SOI boundaries",()=>{
 const au=149_597_870_700;
 const earthPosition={x:au,y:0,z:0};
 const moonPosition={x:au+384_400_000,y:0,z:0};
 const bodies=[
  {id:"sun",name:"Sun",gravitationalParameterM3PerS2:1.32712440041279419e20,
   positionM:{x:0,y:0,z:0},parentId:null},
  {id:"earth",name:"Earth",gravitationalParameterM3PerS2:3.98600435507e14,
   positionM:earthPosition,parentId:"sun",semiMajorAxisM:au},
  {id:"moon",name:"Moon",gravitationalParameterM3PerS2:4.902800118e12,
   positionM:moonPosition,parentId:"earth",semiMajorAxisM:384_400_000},
  {id:"ceres",name:"Ceres",gravitationalParameterM3PerS2:62.6284e9,
   positionM:{x:2.769289292143484*au,y:0,z:0},parentId:"sun",
   semiMajorAxisM:2.769289292143484*au}
 ];
 const stateAt=(position)=>createInitialFlightState(config,position,{x:0,y:0,z:0});
 const earthSide={x:au+6_778_136.6,y:0,z:0};
 const moonSide={x:moonPosition.x+1_000_000,y:0,z:0};
 const outsideMoonSoi={x:moonPosition.x+100_000_000,y:0,z:0};
 const ceresSide={x:2.769289292143484*au+1_000_000,y:0,z:0};
 for(const [position,expected] of [[earthSide,bodies[1]],[moonSide,bodies[2]],[outsideMoonSoi,bodies[1]],[ceresSide,bodies[3]]]){
  const state=stepFlight(stateAt(position),neutral,config,.01,bodies);
  const expectedAcceleration=accelerationFromBody(position,expected);
  assert.ok(Math.abs(state.accelerationMps2.x-expectedAcceleration.x)<1e-12,
   "flight step must use selected "+expected.name+" gravity source");
  assert.ok(Math.abs(state.accelerationMps2.y-expectedAcceleration.y)<1e-12);
  assert.ok(Math.abs(state.accelerationMps2.z-expectedAcceleration.z)<1e-12);
 }
});


test("flight step propagates cached gravity positions from the shared ephemeris epoch",()=>{
 const au=149_597_870_700;
 const moonPosition={x:au+384_400_000,y:0,z:0};
 const moon={id:"moon",name:"Moon",gravitationalParameterM3PerS2:4.902800118e12,
  positionM:moonPosition,velocityMps:{x:1_000,y:0,z:0},referenceEpochSimulationTimeS:0,
  parentId:"earth",semiMajorAxisM:384_400_000};
 const bodies=[
  {id:"sun",name:"Sun",gravitationalParameterM3PerS2:1.32712440041279419e20,
   positionM:{x:0,y:0,z:0},parentId:null},
  {id:"earth",name:"Earth",gravitationalParameterM3PerS2:3.98600435507e14,
   positionM:{x:au,y:0,z:0},parentId:"sun",semiMajorAxisM:au},
  moon
 ];
 const position={x:moonPosition.x+10_000+1_000_000,y:0,z:0};
 const initial=createInitialFlightState(config,position,{x:0,y:0,z:0});
 const atTenSeconds={...initial,simulationTimeS:10};
 const state=stepFlight(atTenSeconds,neutral,config,.01,bodies);
 const propagatedMoon={...moon,positionM:{x:moonPosition.x+10_000,y:0,z:0}};
 const expected=accelerationFromBody(position,propagatedMoon);
 assert.ok(Math.abs(state.accelerationMps2.x-expected.x)<1e-12);
 assert.ok(Math.abs(state.accelerationMps2.y-expected.y)<1e-12);
 assert.ok(Math.abs(state.accelerationMps2.z-expected.z)<1e-12);
});


test("physical yaw rotates the spacecraft forward axis without a render animation",()=>{
 const initial=createInitialFlightState(config);
 const state=stepFlight(initial,{...neutral,rotation:{x:0,y:1,z:0}},config,.25);
 const forward=rotateBodyVectorToWorld(state.orientation,{x:0,y:0,z:-1});
 assert.ok(Math.abs(forward.x)>1e-5,"yaw torque must change the inertial heading");
 assert.ok(state.angularVelocityRadPerSec.y>0,"positive yaw input must produce positive body-Y angular velocity");
 assert.ok(state.angularVelocityRadPerSec.z<0,"yaw command must produce the configured physical bank-assist torque");
});
