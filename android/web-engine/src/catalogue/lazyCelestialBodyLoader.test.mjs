import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { LazyCelestialBodyLoader } from "./lazyCelestialBodyLoader.ts";

const visual = (id) => ({
  id, name: id, displayRadiusSceneUnits: 1, color: 0x888888,
  surfaceDataStatus: "procedural test visual"
});

test("body meshes are created only on demand and duplicate loads reuse the same mesh", async () => {
  const scene = new THREE.Scene();
  const loader = new LazyCelestialBodyLoader(scene, undefined, 2);
  assert.equal(loader.loadedCount, 0);
  const first = await loader.load(visual("earth"), new THREE.Vector3(1, 2, 3));
  const again = await loader.load(visual("earth"), new THREE.Vector3(4, 5, 6));
  assert.equal(first, again);
  assert.equal(loader.loadedCount, 1);
  assert.equal(scene.children.length, 1);
  assert.deepEqual(first.position.toArray(), [4, 5, 6]);
  loader.dispose();
  assert.equal(loader.loadedCount, 0);
  assert.equal(scene.children.length, 0);
});

test("catalogue preview LRU cap prevents unbounded GPU mesh growth", async () => {
  const scene = new THREE.Scene();
  const loader = new LazyCelestialBodyLoader(scene, undefined, 2);
  await loader.load(visual("earth"), new THREE.Vector3());
  await loader.load(visual("moon"), new THREE.Vector3());
  await loader.load(visual("mars"), new THREE.Vector3());
  assert.equal(loader.loadedCount, 2);
  assert.equal(loader.getLoadedBody("earth"), undefined);
  assert.ok(loader.getLoadedBody("moon"));
  assert.ok(loader.getLoadedBody("mars"));
  loader.unload("moon");
  assert.equal(loader.loadedCount, 1);
  loader.dispose();
});
