import * as THREE from "three";

export type CameraMode = "cockpit" | "chase" | "inspection" | "free" | "surface";

export const CAMERA_MODES: ReadonlyArray<{ id: CameraMode; label: string }> = [
  { id: "cockpit", label: "COCKPIT" },
  { id: "chase", label: "CHASE" },
  { id: "inspection", label: "INSPECTION" },
  { id: "free", label: "FREE" },
  { id: "surface", label: "SURFACE" }
];

interface ActivePointer {
  x: number;
  y: number;
  button: number;
}

export class CameraController {
  private mode: CameraMode = "chase";
  private yaw = 0;
  private pitch = 0.12;
  private distance = 8.2;
  private readonly freePan = new THREE.Vector3();
  private readonly pointers = new Map<number, ActivePointer>();
  private previousPinchDistance = 0;
  private previousPinchMidpoint = new THREE.Vector2();

  constructor(
    private readonly camera: THREE.PerspectiveCamera,
    private readonly inputElement: HTMLElement
  ) {
    inputElement.addEventListener("pointerdown", this.onPointerDown);
    inputElement.addEventListener("pointermove", this.onPointerMove);
    inputElement.addEventListener("pointerup", this.onPointerUp);
    inputElement.addEventListener("pointercancel", this.onPointerUp);
    inputElement.addEventListener("lostpointercapture", this.onPointerUp);
    inputElement.addEventListener("wheel", this.onWheel, { passive: false });
    inputElement.addEventListener("contextmenu", this.onContextMenu);
  }

  get currentMode(): CameraMode {
    return this.mode;
  }

  get currentDistance(): number {
    return this.distance;
  }

  setMode(mode: CameraMode): void {
    this.mode = mode;
    this.yaw = 0;
    this.pitch = mode === "surface" ? 0.08 : 0.12;
    this.distance = mode === "inspection" ? 8.5 : mode === "surface" ? 5.5 : mode === "free" ? 10 : 8.2;
    this.freePan.set(0, 0, 0);
  }

  zoomIn(): void {
    if (this.mode !== "cockpit") this.setDistance(this.distance * 0.8);
  }

  zoomOut(): void {
    if (this.mode !== "cockpit") this.setDistance(this.distance * 1.25);
  }

  update(spacecraft: THREE.Object3D): void {
    if (this.mode === "cockpit") {
      const visualScale = spacecraft.getWorldScale(new THREE.Vector3()).x;
      const cockpitAnchor = new THREE.Vector3(0, 0.2, -1.08).multiplyScalar(visualScale);
      this.camera.position.copy(spacecraft.localToWorld(cockpitAnchor.clone()));
      this.camera.up.copy(spacecraft.localToWorld(
        new THREE.Vector3(0, 1, -1.08).multiplyScalar(visualScale)
      ).sub(this.camera.position).normalize());
      const forward = new THREE.Vector3(
        Math.sin(this.yaw) * Math.cos(this.pitch) * 40,
        Math.sin(this.pitch) * 40,
        -Math.cos(this.yaw) * Math.cos(this.pitch) * 40
      );
      this.camera.lookAt(spacecraft.localToWorld(cockpitAnchor.add(forward)));
      return;
    }

    const horizontal = Math.cos(this.pitch) * this.distance;
    const offset = new THREE.Vector3(
      Math.sin(this.yaw) * horizontal,
      Math.sin(this.pitch) * this.distance + (this.mode === "chase" ? 2.1 : this.mode === "surface" ? 1.1 : 1.4),
      Math.cos(this.yaw) * horizontal
    );

    if (this.mode === "free") {
      // Free mode is a world-frame camera: panning and orbiting never alter spacecraft physics.
      const worldPosition = spacecraft.getWorldPosition(new THREE.Vector3()).add(this.freePan);
      this.camera.position.copy(worldPosition).add(offset);
      this.camera.up.set(0, 1, 0);
      this.camera.lookAt(worldPosition);
      return;
    }

    // Keep camera framing in scene units even though the rendered craft is presentation-scaled.
    const visualScale = spacecraft.getWorldScale(new THREE.Vector3()).x;
    const inverseScale = 1 / Math.max(visualScale, 1e-6);
    const lookTarget = spacecraft.localToWorld(new THREE.Vector3(0, -1.35, -0.8).multiplyScalar(inverseScale));
    this.camera.position.copy(spacecraft.localToWorld(offset.multiplyScalar(inverseScale)));
    // Chase and inspection frames inherit the physical spacecraft attitude.
    // This makes yaw rotate the view direction and roll bank the horizon; no visual-only turn is added.
    this.camera.up.set(0, 1, 0).applyQuaternion(
      spacecraft.getWorldQuaternion(new THREE.Quaternion())
    ).normalize();
    this.camera.lookAt(lookTarget);
  }

  private setDistance(distance: number): void {
    const minimum = this.mode === "surface" ? 1.2 : 0.45;
    const maximum = this.mode === "free" ? 1200 : this.mode === "inspection" ? 240 : 80;
    this.distance = THREE.MathUtils.clamp(distance, minimum, maximum);
  }

  private viewportWorldUnitsPerPixel(): number {
    const height = Math.max(this.inputElement.clientHeight, 1);
    return 2 * this.distance * Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5)) / height;
  }

  private panByPixels(deltaX: number, deltaY: number): void {
    if (this.mode !== "free") return;
    const unitsPerPixel = this.viewportWorldUnitsPerPixel();
    this.freePan.x -= deltaX * unitsPerPixel;
    this.freePan.y += deltaY * unitsPerPixel;
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (event.button !== 0 && event.button !== 1 && event.button !== 2) return;
    event.preventDefault();
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, button: event.button });
    this.inputElement.setPointerCapture(event.pointerId);
    if (this.pointers.size >= 2) this.resetPinchGesture();
  };

  private readonly onPointerMove = (event: PointerEvent): void => {
    const pointer = this.pointers.get(event.pointerId);
    if (!pointer) return;

    const deltaX = event.clientX - pointer.x;
    const deltaY = event.clientY - pointer.y;
    pointer.x = event.clientX;
    pointer.y = event.clientY;

    if (this.pointers.size >= 2) {
      const active = Array.from(this.pointers.values()).slice(0, 2);
      const first = active[0];
      const second = active[1];
      if (!first || !second) return;
      const dx = second.x - first.x;
      const dy = second.y - first.y;
      const pinchDistance = Math.hypot(dx, dy);
      const midpointX = (first.x + second.x) * 0.5;
      const midpointY = (first.y + second.y) * 0.5;
      if (this.previousPinchDistance > 0 && pinchDistance > 0) {
        this.setDistance(this.distance * this.previousPinchDistance / pinchDistance);
        this.panByPixels(midpointX - this.previousPinchMidpoint.x, midpointY - this.previousPinchMidpoint.y);
      }
      this.previousPinchDistance = pinchDistance;
      this.previousPinchMidpoint.set(midpointX, midpointY);
      return;
    }

    if (pointer.button !== 0 || event.shiftKey) {
      this.panByPixels(deltaX, deltaY);
      return;
    }
    this.yaw -= deltaX * 0.006;
    this.pitch = THREE.MathUtils.clamp(this.pitch + deltaY * 0.004, -1.05, 1.05);
  };

  private resetPinchGesture(): void {
    const active = Array.from(this.pointers.values()).slice(0, 2);
    const first = active[0];
    const second = active[1];
    if (!first || !second) {
      this.previousPinchDistance = 0;
      return;
    }
    this.previousPinchDistance = Math.hypot(second.x - first.x, second.y - first.y);
    this.previousPinchMidpoint.set((first.x + second.x) * 0.5, (first.y + second.y) * 0.5);
  }

  private readonly onPointerUp = (event: PointerEvent): void => {
    this.pointers.delete(event.pointerId);
    this.resetPinchGesture();
  };

  private readonly onWheel = (event: WheelEvent): void => {
    if (this.mode === "cockpit") return;
    event.preventDefault();
    this.setDistance(this.distance * Math.exp(event.deltaY * 0.001));
  };

  private readonly onContextMenu = (event: Event): void => {
    event.preventDefault();
  };
}
