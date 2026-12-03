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


test("chase camera preserves scene-space framing for presentation-scaled spacecraft", () => {
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
  const input = new EventTarget();
  const controller = new CameraController(camera, input);
  controller.setMode("chase");

  const spacecraft = new THREE.Object3D();
  spacecraft.position.set(12, -4, 27);
  spacecraft.scale.setScalar(0.05);
  spacecraft.updateMatrixWorld(true);

  controller.update(spacecraft);

  const expectedOffset = new THREE.Vector3(0, Math.sin(0.12) * 8.2 + 2.1, Math.cos(0.12) * 8.2);
  const expectedPosition = spacecraft.position.clone().add(expectedOffset);
  assert.ok(camera.position.distanceTo(expectedPosition) < 1e-10,
    "chase camera must retain its intended world-space distance after visual scaling");
});
