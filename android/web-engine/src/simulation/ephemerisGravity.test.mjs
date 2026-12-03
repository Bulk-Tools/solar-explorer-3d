import test from "node:test";
import assert from "node:assert/strict";
import { gravitySourcesFromEphemeris } from "./ephemerisGravity.ts";
import { selectHierarchicalGravityBody } from "./gravity.ts";

const makeBody = (targetId, name, xM, gm, parentId, semiMajorAxisM) => ({
  targetId, name, xM, yM: 0, zM: 0, vxMps: 0, vyMps: 0, vzMps: 0,
  gravitationalParameterM3PerS2: gm, ...(parentId ? { parentId } : {}),
  ...(semiMajorAxisM ? { semiMajorAxisM } : {})
});
const snapshot = (bodies) => ({
  referenceFrame: "ICRF", timeScale: "TDB", positionUnit: "m", velocityUnit: "m/s",
  epochTdbJd: 2451544.5, origin: "0", bodies
});

test("all available JPL planetary sources retain catalogue GM and hierarchical parents", () => {
  const sources = gravitySourcesFromEphemeris(snapshot([
    makeBody("10", "Sun", -1.5e11, 1.32712440041279419e20, null),
    makeBody("399", "Earth", 0, 3.98600435507e14, "10", 1.495978707e11),
    makeBody("499", "Mars", 7.8e10, 4.282837362e13, "10", 2.2794382e11),
    makeBody("301", "Moon", 3.84e8, 4.902800118e12, "399", 3.844e8)
  ]));
  assert.deepEqual(sources.map((body) => body.id), ["10", "399", "499", "301"]);
  assert.equal(sources.find((body) => body.id === "499")?.parentId, "10");
  assert.equal(sources.find((body) => body.id === "301")?.parentId, "399");
  assert.equal(sources.find((body) => body.id === "499")?.gravitationalParameterM3PerS2, 4.282837362e13);
  assert.equal(sources.find((body) => body.id === "399")?.positionM.x, 0);
});

test("a partial snapshot keeps available bodies and promotes children with missing parents to roots", () => {
  const sources = gravitySourcesFromEphemeris(snapshot([
    makeBody("399", "Earth", 0, 3.98600435507e14, "10", 1.495978707e11),
    makeBody("499", "Mars", 2.2e11, 4.282837362e13, "10", 2.2794382e11)
  ]));
  assert.deepEqual(sources.map((body) => body.id), ["399", "499"]);
  assert.equal(sources.find((body) => body.id === "399")?.parentId, null);
  assert.equal(sources.find((body) => body.id === "499")?.parentId, null);
  assert.equal(selectHierarchicalGravityBody({x:10_000_000,y:0,z:0},sources).id,"399");
});

test("missing Earth ephemeris does not mix barycentric positions with Earth-centred flight state", () => {
  const sources = gravitySourcesFromEphemeris(snapshot([
    makeBody("10", "Sun", 0, 1.32712440041279419e20, null)
  ]));
  assert.equal(sources.length,1);
  assert.equal(sources[0]?.id,"earth");
});
