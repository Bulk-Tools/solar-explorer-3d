import test from "node:test";
import assert from "node:assert/strict";
import { usStandardAtmosphere, aerodynamicDragAcceleration } from "./earthAtmosphere.ts";

test("US Standard Atmosphere 1976 reproduces standard sea-level density",()=>{
 const sea=usStandardAtmosphere(0);
 assert.ok(sea);
 assert.ok(Math.abs(sea.densityKgM3-1.225)<0.002);
 assert.ok(Math.abs(sea.pressurePa-101325)<1);
});
test("atmospheric density decreases with altitude and unsupported thermosphere is not extrapolated",()=>{
 const low=usStandardAtmosphere(0), high=usStandardAtmosphere(50_000);
 assert.ok(low&&high);
 assert.ok(high.densityKgM3<low.densityKgM3);
 assert.equal(usStandardAtmosphere(100_000),null);
});
test("aerodynamic drag opposes velocity relative to air",()=>{
 const drag=aerodynamicDragAcceleration({x:100,y:0,z:0},1.2,1.0,10,1000);
 assert.ok(drag.x<0);
 assert.ok(Math.abs(drag.y)<Number.EPSILON);
});
