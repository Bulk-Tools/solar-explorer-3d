import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { CameraController } from "./cameraController.ts";

class CameraInput extends EventTarget {
  readonly clientHeight = 800;
  setPointerCapture(_pointerId: number): void {}
}

test("free camera offset stays in world frame when spacecraft rolls and pitches", () => {
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
  const input = new CameraInput();
  const controller = new CameraController(camera, input);
  controller.setMode("free");

  const spacecraft = new THREE.Object3D();
  spacecraft.position.set(12, -4, 27);
  spacecraft.rotation.set(0.7, -0.5, 1.1);
  spacecraft.updateMatrixWorld(true);

  controller.update(spacecraft);

  const expectedOffset = new THREE.Vector3(0, Math.sin(0.12) * 10 + 1.4, Math.cos(0.12) * 10);
  const expectedPosition = new THREE.Vector3(12, -4, 27).add(expectedOffset);
  assert.ok(camera.position.distanceTo(expectedPosition) < 1e-10,
    "free camera position must use world position plus unrotated yaw/pitch/distance offset");
  assert.deepEqual(camera.up.toArray(), [0, 1, 0]);
});

test("chase camera preserves scene-space framing for presentation-scaled spacecraft", () => {
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
  const input = new CameraInput();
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

test("zoom changes actual camera position in chase, free and inspection views", () => {
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
  const controller = new CameraController(camera, new CameraInput());
  const spacecraft = new THREE.Object3D();
  spacecraft.position.set(12, -4, 27);
  spacecraft.scale.setScalar(0.05);
  spacecraft.updateMatrixWorld(true);

  for (const mode of ["chase", "free", "inspection"] as const) {
    controller.setMode(mode);
    controller.update(spacecraft);
    const before = camera.position.clone();
    controller.zoomIn();
    controller.update(spacecraft);
    assert.ok(camera.position.distanceTo(before) > 0.1, mode + " zoom-in must move the real camera");
    const zoomedInDistance = controller.currentDistance;
    controller.zoomOut();
    assert.ok(controller.currentDistance > zoomedInDistance, mode + " zoom-out must increase camera distance");
  }
});

test("pinch gesture zooms the real camera distance", () => {
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
  const input = new CameraInput();
  const controller = new CameraController(camera, input);
  controller.setMode("free");
  const spacecraft = new THREE.Object3D();
  controller.update(spacecraft);
  const initialDistance = controller.currentDistance;

  const pointerEvent = (type: string, pointerId: number, x: number, y: number): Event => {
    const event = new Event(type, { cancelable: true });
    Object.assign(event, { pointerId, clientX: x, clientY: y, button: 0, shiftKey: false });
    return event;
  };
  input.dispatchEvent(pointerEvent("pointerdown", 1, 100, 100));
  input.dispatchEvent(pointerEvent("pointerdown", 2, 200, 100));
  input.dispatchEvent(pointerEvent("pointermove", 2, 250, 100));
  assert.ok(controller.currentDistance < initialDistance, "spreading two pointers must zoom the camera in");
});
