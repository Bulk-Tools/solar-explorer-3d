import * as THREE from "three";

export type CameraMode = "cockpit" | "chase" | "inspection" | "free" | "surface";

export const CAMERA_MODES: ReadonlyArray<{ id: CameraMode; label: string }> = [
  { id: "cockpit", label: "COCKPIT" },
  { id: "chase", label: "CHASE" },
  { id: "inspection", label: "INSPECTION" },
  { id: "free", label: "FREE" },
  { id: "surface", label: "SURFACE" }
];

export class CameraController {
  private mode: CameraMode = "chase";
  private yaw = 0;
  private pitch = 0.12;
  private distance = 8.2;
  private dragging = false;
  private lastX = 0;
  private lastY = 0;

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
  }

  get currentMode(): CameraMode {
    return this.mode;
  }

  setMode(mode: CameraMode): void {
    this.mode = mode;
    this.yaw = 0;
    this.pitch = mode === "surface" ? 0.08 : 0.12;
    this.distance = mode === "inspection" ? 8.5 : mode === "surface" ? 5.5 : mode === "free" ? 10 : 8.2;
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
      offset.y += 0.6;
      // Free exploration is inertial/world-frame: spacecraft attitude must not rotate the camera offset.
      const worldPosition = spacecraft.getWorldPosition(new THREE.Vector3());
      this.camera.position.copy(worldPosition).add(offset);
      this.camera.up.set(0, 1, 0);
      this.camera.lookAt(worldPosition);
      return;
    }

    // Keep camera framing in scene units even though the rendered craft is presentation-scaled.
    const visualScale = spacecraft.getWorldScale(new THREE.Vector3()).x;
    const inverseScale = 1 / Math.max(visualScale, 1e-6);
    // Chase, inspection and surface views intentionally remain spacecraft-relative.
    const lookTarget = spacecraft.localToWorld(new THREE.Vector3(0, -1.35, -0.8).multiplyScalar(inverseScale));
    this.camera.position.copy(spacecraft.localToWorld(offset.multiplyScalar(inverseScale)));
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(lookTarget);
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (event.button !== 0 || !event.isPrimary) return;
    this.dragging = true;
    this.lastX = event.clientX;
    this.lastY = event.clientY;
    event.preventDefault();
    this.inputElement.setPointerCapture(event.pointerId);
  };

  private readonly onPointerMove = (event: PointerEvent): void => {
    if (!this.dragging) return;
    const deltaX = event.clientX - this.lastX;
    const deltaY = event.clientY - this.lastY;
    this.lastX = event.clientX;
    this.lastY = event.clientY;
    this.yaw -= deltaX * 0.006;
    this.pitch = THREE.MathUtils.clamp(this.pitch + deltaY * 0.004, -1.05, 1.05);
  };

  private readonly onPointerUp = (): void => {
    this.dragging = false;
  };

  private readonly onWheel = (event: WheelEvent): void => {
    if (this.mode === "cockpit") return;
    event.preventDefault();
    const minimum = this.mode === "surface" ? 2.8 : 4;
    const maximum = this.mode === "free" ? 36 : 22;
    this.distance = THREE.MathUtils.clamp(this.distance + event.deltaY * 0.012, minimum, maximum);
  };
}
