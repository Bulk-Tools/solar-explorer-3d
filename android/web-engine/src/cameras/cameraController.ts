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
  private yaw = 0.62;
  private pitch = 0.24;
  private distance = 9;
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
    inputElement.addEventListener("wheel", this.onWheel, { passive: false });
  }

  get currentMode(): CameraMode {
    return this.mode;
  }

  setMode(mode: CameraMode): void {
    this.mode = mode;
    this.yaw = 0.62;
    this.pitch = mode === "surface" ? 0.08 : 0.24;
    this.distance = mode === "inspection" ? 7 : mode === "surface" ? 4.5 : 11;
  }

  update(spacecraft: THREE.Object3D): void {
    const lookTarget = spacecraft.localToWorld(new THREE.Vector3(0, 0.18, -1.2));

    if (this.mode === "cockpit") {
      this.camera.position.copy(
        spacecraft.localToWorld(new THREE.Vector3(0, 0.2, -1.08))
      );
      this.camera.up.copy(spacecraft.localToWorld(new THREE.Vector3(0, 1, -1.08))
        .sub(this.camera.position).normalize());
      this.camera.lookAt(
        spacecraft.localToWorld(new THREE.Vector3(0, 0.18, -40))
      );
      return;
    }

    if (this.mode === "chase") {
      this.camera.position.copy(
        spacecraft.localToWorld(new THREE.Vector3(0, 3.1, 9.5))
      );
      this.camera.up.set(0, 1, 0);
      this.camera.lookAt(lookTarget);
      return;
    }

    if (this.mode === "surface") {
      this.camera.position.copy(
        spacecraft.localToWorld(new THREE.Vector3(0, 1.25, 5.4))
      );
      this.camera.up.set(0, 1, 0);
      this.camera.lookAt(
        spacecraft.localToWorld(new THREE.Vector3(0, 0.35, -2.4))
      );
      return;
    }

    const target = spacecraft.getWorldPosition(new THREE.Vector3());
    const horizontal = Math.cos(this.pitch) * this.distance;
    const offset = new THREE.Vector3(
      Math.sin(this.yaw) * horizontal,
      Math.sin(this.pitch) * this.distance,
      Math.cos(this.yaw) * horizontal
    );
    if (this.mode === "free") {
      offset.y += 1.4;
    }
    this.camera.position.copy(target).add(offset);
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(target);
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (this.mode === "cockpit" || this.mode === "chase") return;
    this.dragging = true;
    this.lastX = event.clientX;
    this.lastY = event.clientY;
    this.inputElement.setPointerCapture(event.pointerId);
  };

  private readonly onPointerMove = (event: PointerEvent): void => {
    if (!this.dragging) return;
    const deltaX = event.clientX - this.lastX;
    const deltaY = event.clientY - this.lastY;
    this.lastX = event.clientX;
    this.lastY = event.clientY;
    this.yaw -= deltaX * 0.006;
    this.pitch = THREE.MathUtils.clamp(
      this.pitch + deltaY * 0.004,
      -1.05,
      1.05
    );
  };

  private readonly onPointerUp = (): void => {
    this.dragging = false;
  };

  private readonly onWheel = (event: WheelEvent): void => {
    if (this.mode === "cockpit" || this.mode === "chase") return;
    event.preventDefault();
    const minimum = this.mode === "surface" ? 2.8 : 4;
    const maximum = this.mode === "free" ? 36 : 22;
    this.distance = THREE.MathUtils.clamp(
      this.distance + event.deltaY * 0.012,
      minimum,
      maximum
    );
  };
}
