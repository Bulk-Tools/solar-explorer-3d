import * as THREE from "three";

type CameraMode = "external" | "cockpit";

function requireElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (element === null) {
    throw new Error(`Required Solar Explorer element not found: ${selector}`);
  }
  return element;
}

const app = requireElement<HTMLDivElement>("#app");
const status = requireElement<HTMLDivElement>("#system-status");
const cameraLabel = requireElement<HTMLSpanElement>("#camera-label");
const externalButton = requireElement<HTMLButtonElement>("#external-camera");
const cockpitButton = requireElement<HTMLButtonElement>("#cockpit-camera");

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

const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.05, 2500);
scene.add(new THREE.HemisphereLight(0x9bcfff, 0x101827, 1.35));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
keyLight.position.set(-8, 5, 7);
scene.add(keyLight);

const starPositions = new Float32Array(2400 * 3);
for (let i = 0; i < 2400; i += 1) {
  const radius = 500 + Math.random() * 1200;
  const theta = Math.random() * Math.PI * 2;
  const z = Math.random() * 2 - 1;
  const ring = Math.sqrt(1 - z * z);
  starPositions[i * 3] = radius * ring * Math.cos(theta);
  starPositions[i * 3 + 1] = radius * z;
  starPositions[i * 3 + 2] = radius * ring * Math.sin(theta);
}
const starGeometry = new THREE.BufferGeometry();
starGeometry.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
scene.add(new THREE.Points(starGeometry, new THREE.PointsMaterial({
  color: 0xd8edff, size: 1.4, sizeAttenuation: false
})));

const earth = new THREE.Mesh(
  new THREE.SphereGeometry(8, 48, 32),
  new THREE.MeshStandardMaterial({ color: 0x1c5f9c, roughness: 0.92, metalness: 0.02 })
);
earth.position.set(-16, -4, -42);
scene.add(earth);
earth.add(new THREE.Mesh(
  new THREE.SphereGeometry(8.18, 48, 32),
  new THREE.MeshBasicMaterial({
    color: 0x398bd2, transparent: true, opacity: 0.12, side: THREE.BackSide
  })
));

function createShuttlePlaceholder(): THREE.Group {
  const shuttle = new THREE.Group();
  const hull = new THREE.MeshStandardMaterial({ color: 0xc8d0d8, metalness: 0.48, roughness: 0.42 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x26384b, metalness: 0.55, roughness: 0.38 });
  const glass = new THREE.MeshStandardMaterial({
    color: 0x173c58, metalness: 0.65, roughness: 0.18, emissive: 0x071a2a
  });

  const fuselage = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 3.4, 8, 16), hull);
  fuselage.rotation.x = Math.PI / 2;
  fuselage.position.z = -0.1;
  shuttle.add(fuselage);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.35, 24), hull);
  nose.rotation.x = -Math.PI / 2;
  nose.position.z = -2.55;
  shuttle.add(nose);

  const wingGeometry = new THREE.BufferGeometry();
  wingGeometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array([
    0.25, 0, 0.45, 4.2, 0, 1.8, 0.55, 0, -1.65,
    -0.25, 0, 0.45, -4.2, 0, 1.8, -0.55, 0, -1.65
  ]), 3));
  wingGeometry.setIndex([0, 1, 2, 3, 5, 4]);
  wingGeometry.computeVertexNormals();
  const wings = new THREE.Mesh(wingGeometry, hull);
  wings.material.side = THREE.DoubleSide;
  shuttle.add(wings);

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1, 1.5), dark);
  tail.position.set(0, 0.48, 1.1);
  shuttle.add(tail);

  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.28, 0.42), glass);
  cockpit.position.set(0, 0.36, -1.65);
  shuttle.add(cockpit);

  for (let i = -1; i <= 1; i += 1) {
    const engine = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.48, 16), dark);
    engine.rotation.x = Math.PI / 2;
    engine.position.set(i * 0.28, -0.08, 1.9);
    shuttle.add(engine);
  }
  return shuttle;
}

const spacecraft = createShuttlePlaceholder();
scene.add(spacecraft);

let cameraMode: CameraMode = "external";

function setCameraMode(mode: CameraMode): void {
  cameraMode = mode;
  cameraLabel.textContent = mode.toUpperCase();
  externalButton.classList.toggle("active", mode === "external");
  cockpitButton.classList.toggle("active", mode === "cockpit");

  if (mode === "external") {
    camera.position.set(0, 4.5, 11);
    camera.lookAt(spacecraft.position);
  } else {
    camera.position.set(0, 0.34, -1.05);
    camera.lookAt(0, 0.22, -24);
  }
}

externalButton.addEventListener("click", () => setCameraMode("external"));
cockpitButton.addEventListener("click", () => setCameraMode("cockpit"));
setCameraMode("external");

status.textContent = "VISUAL SYSTEMS ONLINE · DEEP SPACE SHUTTLE";
const clock = new THREE.Clock();

function animate(): void {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.05);
  earth.rotation.y += delta * 0.035;
  spacecraft.rotation.y = Math.sin(clock.elapsedTime * 0.12) * 0.025;

  if (cameraMode === "external") {
    camera.position.x = Math.sin(clock.elapsedTime * 0.08) * 0.45;
    camera.lookAt(spacecraft.position);
  }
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
