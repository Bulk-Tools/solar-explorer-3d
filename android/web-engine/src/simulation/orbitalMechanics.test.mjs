import test from "node:test";
import assert from "node:assert/strict";
import { EARTH_GM_M3_S2, EARTH_EQUATORIAL_RADIUS_M, escapeVelocityMps, circularOrbitVelocityMps, elementsFromState, stateFromElements, propagateKeplerian, hohmannTransfer, circularizationDeltaV } from "./orbitalMechanics.ts";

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
