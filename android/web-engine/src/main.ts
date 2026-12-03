import * as THREE from "three";
import { CAMERA_MODES, CameraController, type CameraMode } from "./cameras/cameraController";
import { createSpacecraft, type SpacecraftId, type SpacecraftVisual } from "./spacecraft/spacecraftFactory";

function requireElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (element === null) {
    throw new Error("Required Solar Explorer element not found: " + selector);
  }
  return element;
}

const app = requireElement<HTMLDivElement>("#app");
const status = requireElement<HTMLDivElement>("#system-status");
const cameraLabel = requireElement<HTMLSpanElement>("#camera-label");
const spacecraftLabel = requireElement<HTMLSpanElement>("#spacecraft-label");
const cameraButtons = Array.from(
  document.querySelectorAll<HTMLButtonElement>("[data-camera-mode]")
);
const spacecraftButtons = Array.from(
  document.querySelectorAll<HTMLButtonElement>("[data-spacecraft-id]")
);

if (cameraButtons.length !== CAMERA_MODES.length || spacecraftButtons.length !== 2) {
  throw new Error("The spacecraft selector and five camera controls must be present.");
}

let renderer: THREE.WebGLRenderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
} catch (error) {
  status.textContent = "WEBGL 2 UNAVAILABLE";
  const message = document.createElement("div");
  message.className = "error";
  message.textContent = "This device or WebView could not initialise WebGL 2.";
  document.body.appendChild(message);
  throw error;
}

renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x030712);

const camera = new THREE.PerspectiveCamera(
  62, window.innerWidth / window.innerHeight, 0.05, 3200
);
scene.add(new THREE.HemisphereLight(0x9bcfff, 0x101827, 1.25));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.3);
keyLight.position.set(-8, 5, 7);
scene.add(keyLight);
const rimLight = new THREE.PointLight(0x3b9bcb, 18, 65, 2);
rimLight.position.set(5, 2, 4);
scene.add(rimLight);

let seed = 0x51a7;
function random(): number {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}

const starPositions = new Float32Array(2600 * 3);
for (let i = 0; i < 2600; i += 1) {
  const radius = 500 + random() * 1200;
  const theta = random() * Math.PI * 2;
  const vertical = random() * 2 - 1;
  const ring = Math.sqrt(1 - vertical * vertical);
  starPositions[i * 3] = radius * ring * Math.cos(theta);
  starPositions[i * 3 + 1] = radius * vertical;
  starPositions[i * 3 + 2] = radius * ring * Math.sin(theta);
}
const starGeometry = new THREE.BufferGeometry();
starGeometry.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
const stars = new THREE.Points(
  starGeometry,
  new THREE.PointsMaterial({ color: 0xd8edff, size: 1.35, sizeAttenuation: false })
);
scene.add(stars);

const earth = new THREE.Mesh(
  new THREE.SphereGeometry(8, 48, 32),
  new THREE.MeshStandardMaterial({ color: 0x1c5f9c, roughness: 0.92, metalness: 0.02 })
);
earth.position.set(-16, -4, -42);
scene.add(earth);
const atmosphere = new THREE.Mesh(
  new THREE.SphereGeometry(8.18, 48, 32),
  new THREE.MeshBasicMaterial({
    color: 0x398bd2, transparent: true, opacity: 0.12, side: THREE.BackSide
  })
);
earth.add(atmosphere);

function disposeObject(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (mesh.geometry) geometries.add(mesh.geometry);
    if (Array.isArray(mesh.material)) {
      mesh.material.forEach((material) => materials.add(material));
    } else if (mesh.material) {
      materials.add(mesh.material);
    }
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => {
    const candidate = material as THREE.Material & { map?: THREE.Texture | null };
    candidate.map?.dispose();
    material.dispose();
  });
}

let activeSpacecraft: SpacecraftVisual = createSpacecraft("deep-space-shuttle");
scene.add(activeSpacecraft.root);

const cameraController = new CameraController(camera, renderer.domElement);

function setCameraMode(mode: CameraMode): void {
  cameraController.setMode(mode);
  activeSpacecraft.root.children.forEach((child) => {
    const isCockpitInterior = child === activeSpacecraft.cockpitInterior;
    child.visible = mode === "cockpit" ? isCockpitInterior : !isCockpitInterior;
  });
  const selected = CAMERA_MODES.find((item) => item.id === mode);
  cameraLabel.textContent = selected ? selected.label : mode.toUpperCase();
  cameraButtons.forEach((button) => {
    const active = button.dataset.cameraMode === mode;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

function selectSpacecraft(id: SpacecraftId): void {
  if (activeSpacecraft.id === id) return;
  scene.remove(activeSpacecraft.root);
  disposeObject(activeSpacecraft.root);
  activeSpacecraft = createSpacecraft(id);
  scene.add(activeSpacecraft.root);
  spacecraftLabel.textContent = activeSpacecraft.displayName;
  spacecraftButtons.forEach((button) => {
    const active = button.dataset.spacecraftId === id;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  setCameraMode(cameraController.currentMode);
}

cameraButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const mode = button.dataset.cameraMode as CameraMode | undefined;
    if (mode && CAMERA_MODES.some((item) => item.id === mode)) setCameraMode(mode);
  });
});

spacecraftButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const id = button.dataset.spacecraftId as SpacecraftId | undefined;
    if (id === "space-shuttle" || id === "deep-space-shuttle") selectSpacecraft(id);
  });
});

spacecraftLabel.textContent = activeSpacecraft.displayName;
spacecraftButtons.forEach((button) => {
  const active = button.dataset.spacecraftId === activeSpacecraft.id;
  button.classList.toggle("active", active);
  button.setAttribute("aria-pressed", String(active));
});
setCameraMode("chase");

status.textContent = "SPACECRAFT VISUAL SYSTEMS ONLINE";
const clock = new THREE.Clock();

function animate(): void {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.05);
  earth.rotation.y += delta * 0.035;
  stars.rotation.y += delta * 0.00035;
  cameraController.update(activeSpacecraft.root);
  renderer.render(scene, camera);
}
animate();

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
});

window.addEventListener("error", (event) => {
  status.textContent = "RENDERING ERROR · CHECK DIAGNOSTICS";
  console.error("Solar Explorer runtime error:", event.message);
});
