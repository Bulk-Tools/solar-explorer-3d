import test from "node:test";
import assert from "node:assert/strict";
import { loadAstronomySnapshotSafely, parseAstronomySnapshot } from "./coordinateTime.ts";
const contract = {
  referenceFrame:"ICRF", referenceFrameDescription:"ICRF aligned with J2000", timeScale:"TDB",
  positionUnit:"m", velocityUnit:"m/s", j2000EpochTdbJd:2451545,
  starterEpochTdbJd:2451544.5, secondsPerDay:86400, metresPerKilometre:1000
};
const bodies = [
  {targetId:"10",name:"Sun",xM:1,yM:2,zM:3,vxMps:4,vyMps:5,vzMps:6},
  {targetId:"399",name:"Earth",xM:7,yM:8,zM:9,vxMps:10,vyMps:11,vzMps:12},
  {targetId:"301",name:"Moon",xM:13,yM:14,zM:15,vxMps:16,vyMps:17,vzMps:18},
  {targetId:"1;",name:"Ceres",xM:19,yM:20,zM:21,vxMps:22,vyMps:23,vzMps:24}
];
test("flight display accepts only shared ICRF/TDB SI barycentric states",()=>{
 const snapshot=parseAstronomySnapshot(JSON.stringify({referenceFrame:"ICRF",timeScale:"TDB",positionUnit:"m",velocityUnit:"m/s",epochTdbJd:2451544.5,origin:"0",bodies}),contract);
 assert.equal(snapshot.bodies.length,4); assert.equal(snapshot.bodies[3].xM,19); assert.equal(snapshot.epochTdbJd,2451544.5);
});
test("flight display rejects coordinate frame, time scale and epoch mismatches",()=>{
 const payload={referenceFrame:"ICRF",timeScale:"TDB",positionUnit:"m",velocityUnit:"m/s",epochTdbJd:2451544.5,origin:"0",bodies};
 assert.throws(()=>parseAstronomySnapshot(JSON.stringify({...payload,referenceFrame:"ECLIPJ2000"}),contract));
 assert.throws(()=>parseAstronomySnapshot(JSON.stringify({...payload,timeScale:"UTC"}),contract));
 assert.throws(()=>parseAstronomySnapshot(JSON.stringify({...payload,epochTdbJd:2451545}),contract));
});

test("a throwing astronomy contract load leaves the flight app bootstrap usable", async () => {
 let errorReported = false;
 const snapshot = await loadAstronomySnapshotSafely(
  async () => { throw new Error("contract asset unavailable"); },
  () => { throw new Error("snapshot reader must not run after contract load fails"); },
  (error) => { errorReported = error instanceof Error && error.message === "contract asset unavailable"; }
 );
 // null selects main.ts's existing Earth-only gravity fallback; importantly,
 // the optional astronomy bootstrap resolves instead of rejecting app startup.
 assert.equal(snapshot, null);
 assert.equal(errorReported, true);
});

test("JPL offline snapshot retains optional catalogue gravity metadata for planetary targets", () => {
 const planetaryBodies = [...bodies,
  {targetId:"499",name:"Mars",xM:2.069269460321208E11,yM:-1.219184698380205E9,zM:-6.139494632257340E9,
   vxMps:1304.308855632342,vyMps:23906.50106001589,vzMps:10930.24811104263,
   gravitationalParameterM3PerS2:4.282837362e13,semiMajorAxisM:2.2794382e11,parentId:"10"}
 ];
 const parsed = parseAstronomySnapshot(JSON.stringify({
  referenceFrame:"ICRF",timeScale:"TDB",positionUnit:"m",velocityUnit:"m/s",
  epochTdbJd:2451544.5,origin:"0",bodies:planetaryBodies
 }),contract);
 const mars = parsed.bodies.find((body)=>body.targetId==="499");
 assert.equal(mars?.gravitationalParameterM3PerS2,4.282837362e13);
 assert.equal(mars?.semiMajorAxisM,2.2794382e11);
 assert.equal(mars?.parentId,"10");
});
test("partial ephemeris snapshots remain parseable so present bodies are not discarded", () => {
 const partial = parseAstronomySnapshot(JSON.stringify({
  referenceFrame:"ICRF",timeScale:"TDB",positionUnit:"m",velocityUnit:"m/s",
  epochTdbJd:2451544.5,origin:"0",bodies:[bodies[1]]
 }),contract);
 assert.equal(partial.bodies.length,1);
 assert.equal(partial.bodies[0]?.targetId,"399");
});
