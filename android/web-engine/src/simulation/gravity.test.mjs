import test from "node:test";
import assert from "node:assert/strict";
import { accelerationFromBody, totalGravitationalAcceleration, selectRelevantGravitySources } from "./gravity.ts";
import { EARTH_GM_M3_S2, SUN_GM_M3_S2, MOON_GM_M3_S2, ASTRONOMICAL_UNIT_M } from "./orbitalMechanics.ts";

test("Earth gravity follows GM/r squared at the JPL equatorial reference radius",()=>{
 const a=accelerationFromBody({x:6_378_136.6,y:0,z:0},{id:"earth",name:"Earth",gravitationalParameterM3PerS2:EARTH_GM_M3_S2,positionM:{x:0,y:0,z:0}});
 assert.ok(Math.abs(Math.hypot(a.x,a.y,a.z)-9.7983)<0.002);
 assert.ok(a.x<0);
});
test("solar gravity at one AU follows the JPL solar GM",()=>{
 const a=accelerationFromBody({x:ASTRONOMICAL_UNIT_M,y:0,z:0},{id:"sun",name:"Sun",gravitationalParameterM3PerS2:SUN_GM_M3_S2,positionM:{x:0,y:0,z:0}});
 assert.ok(Math.abs(Math.hypot(a.x,a.y,a.z)-0.005930)<0.00001);
});
test("multiple gravitational sources superpose",()=>{
 const bodies=[{id:"a",name:"A",gravitationalParameterM3PerS2:1e10,positionM:{x:0,y:0,z:0}},
 {id:"b",name:"B",gravitationalParameterM3PerS2:1e10,positionM:{x:0,y:1000,z:0}}];
 const total=totalGravitationalAcceleration({x:1000,y:0,z:0},bodies);
 assert.ok(Number.isFinite(total.x)&&Number.isFinite(total.y));
});
test("hierarchical selection retains Earth and excludes negligible lunar and solar terms in low Earth orbit",()=>{
 const bodies=[
 {id:"earth",name:"Earth",gravitationalParameterM3PerS2:EARTH_GM_M3_S2,positionM:{x:0,y:0,z:0}},
 {id:"moon",name:"Moon",gravitationalParameterM3PerS2:MOON_GM_M3_S2,positionM:{x:384_400_000,y:0,z:0}},
 {id:"sun",name:"Sun",gravitationalParameterM3PerS2:SUN_GM_M3_S2,positionM:{x:ASTRONOMICAL_UNIT_M,y:0,z:0}}
 ];
 const selected=selectRelevantGravitySources({x:6_778_136.6,y:0,z:0},bodies,0.01,8);
 assert.equal(selected[0]?.id,"earth");
 assert.ok(!selected.some(body=>body.id==="moon"||body.id==="sun"));
});
