import test from "node:test";
import assert from "node:assert/strict";
import { evaluateOrbitalSafety, evaluateBurnFuelMargin, evaluateThermalLimit } from "./flightSafety.ts";
import { EARTH_GM_M3_S2, EARTH_EQUATORIAL_RADIUS_M, circularOrbitVelocityMps } from "./orbitalMechanics.ts";

const frame={referenceFrame:"Earth-centred inertial (ECI), J2000-aligned axes",timeScale:"TDB"};
test("orbital safety warns only when the osculating periapsis intersects the body",()=>{
 const radius=EARTH_EQUATORIAL_RADIUS_M+400_000;
 const circular={positionM:{x:radius,y:0,z:0},velocityMps:{x:0,y:0,z:circularOrbitVelocityMps(EARTH_GM_M3_S2,radius)},frame};
 assert.equal(evaluateOrbitalSafety(circular,EARTH_GM_M3_S2,EARTH_EQUATORIAL_RADIUS_M).length,0);
 const impact={...circular,velocityMps:{x:0,y:0,z:circular.velocityMps.z*.7}};
 assert.equal(evaluateOrbitalSafety(impact,EARTH_GM_M3_S2,EARTH_EQUATORIAL_RADIUS_M)[0]?.code,"BODY_INTERSECTION");
});
test("fuel warning follows the ideal rocket equation and supplied plan",()=>{
 assert.equal(evaluateBurnFuelMargin(1000,100,100,300),null);
 assert.equal(evaluateBurnFuelMargin(1000,1,1000,300)?.code,"INSUFFICIENT_BURN_PROPELLANT");
});
test("thermal warning compares calculated heat flux to configured TPS limit",()=>{
 assert.equal(evaluateThermalLimit(100,200),null);
 assert.equal(evaluateThermalLimit(300,200)?.severity,"critical");
});
