import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { CameraController } from "./cameraController.ts";

test("free camera offset stays in world frame when spacecraft rolls and pitches", () => {
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
  const input = new EventTarget();
  const controller = new CameraController(camera, input);
  controller.setMode("free");

  const spacecraft = new THREE.Object3D();
  spacecraft.position.set(12, -4, 27);
  spacecraft.rotation.set(0.7, -0.5, 1.1);
  spacecraft.updateMatrixWorld(true);

  controller.update(spacecraft);

  const expectedOffset = new THREE.Vector3(0, Math.sin(0.12) * 10 + 2, Math.cos(0.12) * 10);
  const expectedPosition = new THREE.Vector3(12, -4, 27).add(expectedOffset);
  assert.ok(camera.position.distanceTo(expectedPosition) < 1e-10,
    "free camera position must use world position plus unrotated yaw/pitch/distance offset");
  assert.deepEqual(camera.up.toArray(), [0, 1, 0]);
});
