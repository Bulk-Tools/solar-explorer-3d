import test from "node:test";
import assert from "node:assert/strict";
import { EARTH_GM_M3_S2, EARTH_EQUATORIAL_RADIUS_M, escapeVelocityMps, circularOrbitVelocityMps, elementsFromState, stateFromElements, propagateKeplerian, hohmannTransfer, circularizationDeltaV, propagateTwoBodyRK4, gravityAssistVelocity, collinearLagrangePoints } from "./orbitalMechanics.ts";

const frame={referenceFrame:"Earth-centred inertial (ECI), J2000-aligned axes",timeScale:"TDB"};
const close=(a,b,tolerance)=>assert.ok(Math.abs(a-b)<=tolerance,Math.abs(a-b)+" exceeds "+tolerance);

test("Earth escape velocity at the mean radius matches JPL's 11.19 km/s value within one percent",()=>{
 close(escapeVelocityMps(EARTH_GM_M3_S2,6_371_008.4),11_186.0,112);
});
test("circular state converts to Keplerian elements and back",()=>{
 const radius=EARTH_EQUATORIAL_RADIUS_M+400_000, speed=circularOrbitVelocityMps(EARTH_GM_M3_S2,radius);
 const state={positionM:{x:radius,y:0,z:0},velocityMps:{x:0,y:0,z:speed},frame};
 const elements=elementsFromState(state,EARTH_GM_M3_S2);
 close(elements.eccentricity,0,1e-12);
 close(elements.semiMajorAxisM??0,radius,1e-5);
 const restored=stateFromElements(elements,EARTH_GM_M3_S2);
 close(restored.positionM.x,radius,1e-5);
 close(restored.velocityMps.z,speed,1e-8);
});
test("Kepler propagation preserves a circular orbit radius for one complete period",()=>{
 const radius=EARTH_EQUATORIAL_RADIUS_M+400_000, speed=circularOrbitVelocityMps(EARTH_GM_M3_S2,radius);
 const state={positionM:{x:radius,y:0,z:0},velocityMps:{x:0,y:0,z:speed},frame};
 const period=2*Math.PI*Math.sqrt(radius**3/EARTH_GM_M3_S2);
 const end=propagateKeplerian(state,EARTH_GM_M3_S2,period);
 close(Math.hypot(end.positionM.x,end.positionM.y,end.positionM.z),radius,0.01);
 close(Math.hypot(end.velocityMps.x,end.velocityMps.y,end.velocityMps.z),speed,1e-7);
});
test("orbital insertion burn calculates the tangential circularization delta-v",()=>{
 const radius=EARTH_EQUATORIAL_RADIUS_M+400_000, target=circularOrbitVelocityMps(EARTH_GM_M3_S2,radius);
 const state={positionM:{x:radius,y:0,z:0},velocityMps:{x:0,y:0,z:target-100},frame};
 const burn=circularizationDeltaV(state,EARTH_GM_M3_S2);
 close(Math.hypot(burn.x,burn.y,burn.z),100,1e-8);
 const inserted={...state,velocityMps:{x:state.velocityMps.x+burn.x,y:state.velocityMps.y+burn.y,z:state.velocityMps.z+burn.z}};
 const planned=elementsFromState(inserted,EARTH_GM_M3_S2);
 close(planned.eccentricity,0,1e-12);
 close(planned.semiMajorAxisM??0,radius,1e-5);
});
test("Hohmann transfer returns outward burn magnitudes and a positive transfer time",()=>{
 const transfer=hohmannTransfer(EARTH_GM_M3_S2,EARTH_EQUATORIAL_RADIUS_M+300_000,EARTH_EQUATORIAL_RADIUS_M+800_000);
 assert.ok(transfer.departureDeltaVMps>0&&transfer.arrivalDeltaVMps>0&&transfer.transferTimeS>0);
});
test("hyperbolic state vectors retain frame and conic classification",()=>{
 const state={positionM:{x:EARTH_EQUATORIAL_RADIUS_M+500_000,y:0,z:0},velocityMps:{x:0,y:0,z:15_000},frame};
 const elements=elementsFromState(state,EARTH_GM_M3_S2);
 assert.equal(elements.conicType,"hyperbolic");
 assert.equal(elements.frame.referenceFrame,frame.referenceFrame);
});

test("RK4 numerical propagation keeps a circular Earth orbit bounded for one full revolution",()=>{
 const radius=EARTH_EQUATORIAL_RADIUS_M+400_000, speed=circularOrbitVelocityMps(EARTH_GM_M3_S2,radius);
 const state={positionM:{x:radius,y:0,z:0},velocityMps:{x:0,y:0,z:speed},frame};
 const period=2*Math.PI*Math.sqrt(radius**3/EARTH_GM_M3_S2);
 const end=propagateTwoBodyRK4(state,EARTH_GM_M3_S2,period,10);
 close(Math.hypot(end.positionM.x,end.positionM.y,end.positionM.z),radius,0.1);
});
test("parabolic trajectory is classified and propagated without a finite semimajor axis",()=>{
 const radius=7_000_000, speed=escapeVelocityMps(EARTH_GM_M3_S2,radius);
 const state={positionM:{x:radius,y:0,z:0},velocityMps:{x:0,y:0,z:speed},frame};
 const elements=elementsFromState(state,EARTH_GM_M3_S2);
 assert.equal(elements.conicType,"parabolic");
 assert.equal(elements.semiMajorAxisM,null);
 const later=propagateKeplerian(state,EARTH_GM_M3_S2,1000);
 assert.ok(Number.isFinite(later.positionM.x)&&Number.isFinite(later.velocityMps.z));
});
test("CR3BP collinear Lagrange points are correctly ordered for Earth-Moon mass ratio",()=>{
 const points=collinearLagrangePoints(384_400_000,0.0121505856);
 assert.ok(points.l1.x>0&&points.l1.x<384_400_000);
 assert.ok(points.l2.x>384_400_000);
 assert.ok(points.l3.x<0);
});
test("patched-conic gravity assist preserves planet-relative hyperbolic excess speed",()=>{
 const incoming={x:0,y:12_000,z:0},planet={x:29_000,y:0,z:0};
 const outgoing=gravityAssistVelocity(planet,incoming,4.9028e12,1_900_000,1);
 close(Math.hypot(outgoing.x-planet.x,outgoing.y-planet.y,outgoing.z-planet.z),12_000,1e-8);
});
