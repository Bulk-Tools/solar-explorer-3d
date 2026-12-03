import * as THREE from "three";
import { loadAstronomyCoordinateContract, readAstronomySnapshot, type AstronomyEphemerisSnapshot } from "./astronomy/coordinateTime.ts";
import { CELESTIAL_VISUALS } from "./catalogue/catalogueVisuals.ts";
import { LazyCelestialBodyLoader } from "./catalogue/lazyCelestialBodyLoader.ts";
import { CAMERA_MODES, CameraController, type CameraMode } from "./cameras/cameraController";
import { createSpacecraft, updateSpacecraftDisplays, type SpacecraftId, type SpacecraftVisual } from "./spacecraft/spacecraftFactory";
import { MAIN_ENGINE_BELL_POSITIONS } from "./spacecraft/mainEngineLayout";
import {
  FixedStepFlightSimulation,
  SPACECRAFT_CONFIGS,
  createInitialFlightState,
  interpolateFlightState,
  magnitude,
  type FlightControls,
  type FlightState,
  type Vec3
} from "./simulation/flightDynamics";
import { EARTH_GRAVITY_BODY, type GravityBody } from "./simulation/gravity.ts";
import { evaluateAtmosphericFlightSafety, evaluateOrbitalSafety } from "./simulation/flightSafety.ts";
import { ASTRONOMICAL_UNIT_M, EARTH_MEAN_RADIUS_M, EARTH_EQUATORIAL_RADIUS_M, EARTH_GM_M3_S2, MOON_GM_M3_S2, SUN_GM_M3_S2, circularOrbitVelocityMps, elementsFromState } from "./simulation/orbitalMechanics.ts";

// Load the bundled ICRF/TDB contract defensively. A missing or invalid optional
// astronomy payload must not prevent the core Earth-orbit simulator from starting.
let astronomyCoordinateContract: Awaited<ReturnType<typeof loadAstronomyCoordinateContract>> | null = null;
let astronomySnapshot: AstronomyEphemerisSnapshot | null = null;
try {
  astronomyCoordinateContract = await loadAstronomyCoordinateContract();
  astronomySnapshot = readAstronomySnapshot(astronomyCoordinateContract);
} catch (error) {
  console.warn("Astronomy contract or seeded ephemeris unavailable; using the safe fallback.", error);
  astronomyCoordinateContract = null;
  astronomySnapshot = null;
}

// Earth radius maps to the globe 8 render units; spacecraft geometry remains presentation-scaled.
const METRES_TO_SCENE_UNITS = 8 / EARTH_EQUATORIAL_RADIUS_M;
const EARTH_ROTATION_RATE_RAD_S = 7.2921150e-5;
const INITIAL_ORBIT_ALTITUDE_M = 400_000;
const INITIAL_ORBIT_RADIUS_M = EARTH_EQUATORIAL_RADIUS_M + INITIAL_ORBIT_ALTITUDE_M;
function initialEarthOrbitState(config: (typeof SPACECRAFT_CONFIGS)[keyof typeof SPACECRAFT_CONFIGS]): FlightState {
  return createInitialFlightState(config,
    { x: INITIAL_ORBIT_RADIUS_M, y: 0, z: 0 },
    { x: 0, y: circularOrbitVelocityMps(EARTH_GM_M3_S2, INITIAL_ORBIT_RADIUS_M), z: 0 });
}
function relativeVector(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}
function gravitySourcesFromEphemeris(snapshot: AstronomyEphemerisSnapshot | null): readonly GravityBody[] {
  if (!snapshot) return [EARTH_GRAVITY_BODY];
  const body = (targetId: string) => snapshot.bodies.find((candidate) => candidate.targetId === targetId);
  const sun = body("10");
  const earth = body("399");
  const moon = body("301");
  const ceres = body("1;");
  // Flight-state coordinates are Earth-centred when Earth is available. Keep
  // every seeded source that exists; a missing sibling must not discard valid
  // ephemerides for the remaining bodies.
  const earthOrigin = earth ? { x: earth.xM, y: earth.yM, z: earth.zM } : { x: 0, y: 0, z: 0 };
  const earthVelocity = earth ? { x: earth.vxMps, y: earth.vyMps, z: earth.vzMps } : { x: 0, y: 0, z: 0 };
  const sources: GravityBody[] = [];
  if (sun) {
    sources.push({
      id: "10", name: "Sun", gravitationalParameterM3PerS2: SUN_GM_M3_S2,
      positionM: relativeVector({ x: sun.xM, y: sun.yM, z: sun.zM }, earthOrigin),
      velocityMps: relativeVector({ x: sun.vxMps, y: sun.vyMps, z: sun.vzMps }, earthVelocity),
      referenceEpochSimulationTimeS: 0, parentId: null
    });
  }
  if (earth) {
    sources.push({
      id: "399", name: "Earth", gravitationalParameterM3PerS2: EARTH_GM_M3_S2,
      positionM: { x: 0, y: 0, z: 0 }, velocityMps: { x: 0, y: 0, z: 0 },
      referenceEpochSimulationTimeS: 0, parentId: sun ? "10" : null,
      ...(sun ? { semiMajorAxisM: ASTRONOMICAL_UNIT_M } : {})
    });
  }
  if (moon) {
    sources.push({
      id: "301", name: "Moon", gravitationalParameterM3PerS2: MOON_GM_M3_S2,
      positionM: relativeVector({ x: moon.xM, y: moon.yM, z: moon.zM }, earthOrigin),
      velocityMps: relativeVector({ x: moon.vxMps, y: moon.vyMps, z: moon.vzMps }, earthVelocity),
      referenceEpochSimulationTimeS: 0, parentId: earth ? "399" : null,
      ...(earth ? { semiMajorAxisM: 384_400_000 } : {})
    });
  }
  if (ceres) {
    sources.push({
      id: "20000001", name: "Ceres", gravitationalParameterM3PerS2: 62.6284e9,
      positionM: relativeVector({ x: ceres.xM, y: ceres.yM, z: ceres.zM }, earthOrigin),
      velocityMps: relativeVector({ x: ceres.vxMps, y: ceres.vyMps, z: ceres.vzMps }, earthVelocity),
      referenceEpochSimulationTimeS: 0, parentId: sun ? "10" : null,
      ...(sun ? { semiMajorAxisM: 2.769289292143484 * ASTRONOMICAL_UNIT_M } : {})
    });
  }
  return sources.length > 0 ? sources : [EARTH_GRAVITY_BODY];
}
const EARTH_GRAVITY_SOURCES = gravitySourcesFromEphemeris(astronomySnapshot);

function requireElement<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (element === null) throw new Error("Required Solar Explorer element not found: " + selector);
  return element;
}

const app = requireElement<HTMLDivElement>("#app");
const status = requireElement<HTMLDivElement>("#system-status");
const astronomyStateHud = requireElement<HTMLElement>("#astronomy-state");
const cameraLabel = requireElement<HTMLSpanElement>("#camera-label");
const spacecraftLabel = requireElement<HTMLSpanElement>("#spacecraft-label");
const speedValue = requireElement<HTMLElement>("#speed-value");
const accelerationValue = requireElement<HTMLElement>("#acceleration-value");
const positionValue = requireElement<HTMLElement>("#position-value");
const attitudeValue = requireElement<HTMLElement>("#attitude-value");
const propellantValue = requireElement<HTMLElement>("#propellant-value");
const massValue = requireElement<HTMLElement>("#mass-value");
const thrustValue = requireElement<HTMLElement>("#thrust-value");
const rcsValue = requireElement<HTMLElement>("#rcs-value");
const propulsionStatus = requireElement<HTMLElement>("#propulsion-status");
const throttleInput = requireElement<HTMLInputElement>("#throttle");
const throttleValue = requireElement<HTMLElement>("#throttle-value");
const cameraButtons = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-camera-mode]"));
const spacecraftButtons = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-spacecraft-id]"));
const controlButtons = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-control-axis]"));
const controlDock = requireElement<HTMLElement>("#control-dock");
const dockToggle = requireElement<HTMLButtonElement>("#dock-toggle");
const catalogueSelect = requireElement<HTMLSelectElement>("#catalogue-body");
const catalogueLoadButton = requireElement<HTMLButtonElement>("#catalogue-load");
const catalogueUnloadButton = requireElement<HTMLButtonElement>("#catalogue-unload");
const catalogueStatus = requireElement<HTMLElement>("#catalogue-status");

function renderAstronomySnapshot(snapshot: AstronomyEphemerisSnapshot | null): void {
  if (!snapshot) {
    astronomyStateHud.textContent = "JPL EPHEMERIS · NATIVE DATABASE BRIDGE UNAVAILABLE";
    return;
  }
  const lines = snapshot.bodies.map((body) =>
    body.name + " XYZ " + body.xM.toExponential(2) + " " +
    body.yM.toExponential(2) + " " + body.zM.toExponential(2) + " m"
  );
  astronomyStateHud.textContent = "JPL HORIZONS · " + snapshot.referenceFrame + "/" +
    snapshot.timeScale + " · TDB JD " + snapshot.epochTdbJd.toFixed(1) + "\n" + lines.join("\n");
}
renderAstronomySnapshot(astronomySnapshot);

if (cameraButtons.length !== CAMERA_MODES.length || spacecraftButtons.length !== 2 || controlButtons.length !== 12) {
  throw new Error("Expected two spacecraft, five camera modes and twelve flight controls.");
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
const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.05, 3200);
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
const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({
  color: 0xd8edff, size: 1.35, sizeAttenuation: false
}));
scene.add(stars);

function createProceduralEarthTexture(): THREE.CanvasTexture {
  // Deterministic illustrative map, not observed NASA PDS imagery.
  const canvas=document.createElement("canvas");canvas.width=1024;canvas.height=512;
  const ctx=canvas.getContext("2d");
  if(!ctx)throw new Error("Canvas 2D context unavailable for Earth texture.");
  const ocean=ctx.createLinearGradient(0,0,0,512);
  ocean.addColorStop(0,"#174e7c");ocean.addColorStop(.5,"#0d3d6d");ocean.addColorStop(1,"#082b4d");
  ctx.fillStyle=ocean;ctx.fillRect(0,0,1024,512);
  const continents:number[][][]=[
   [[80,85],[115,60],[155,65],[185,90],[210,100],[225,130],[205,150],[190,180],[170,205],[160,245],[140,270],[125,240],[115,205],[95,180],[82,145]],
   [[185,260],[220,275],[245,310],[255,350],[240,395],[220,430],[205,405],[195,365],[180,330],[170,295]],
   [[280,80],[330,60],[380,70],[420,85],[460,80],[500,95],[540,90],[585,110],[620,130],[650,145],[680,135],[720,150],[750,170],[780,165],[805,190],[790,220],[755,225],[730,210],[700,230],[670,220],[650,245],[620,235],[600,210],[570,220],[545,205],[520,215],[500,190],[470,180],[450,155],[420,160],[400,140],[370,150],[345,130],[320,140],[300,120]],
   [[460,190],[490,210],[510,250],[505,290],[485,330],[465,360],[445,330],[435,290],[440,250]],
   [[720,300],[755,290],[790,305],[820,330],[810,355],[780,370],[750,355],[730,330]],
   [[850,70],[890,65],[915,90],[900,120],[870,115]]
  ];
  for(const polygon of continents){ctx.beginPath();polygon.forEach(([x,y],i)=>i===0?ctx.moveTo(x,y):ctx.lineTo(x,y));
   ctx.closePath();ctx.fillStyle="#477c58";ctx.fill();ctx.strokeStyle="#91a575";ctx.lineWidth=2;ctx.stroke();}
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=THREE.RepeatWrapping;return texture;
}
function createProceduralCloudTexture(): THREE.CanvasTexture {
  // Deterministic cloud-like bands, deliberately not an observed weather map.
  const canvas=document.createElement("canvas");canvas.width=1024;canvas.height=512;
  const ctx=canvas.getContext("2d");
  if(!ctx)throw new Error("Canvas 2D context unavailable for cloud texture.");
  let state=0x4c10a7;
  const next=():number=>{state=(state*1664525+1013904223)>>>0;return state/4294967296;};
  for(let i=0;i<420;i++){const x=next()*1024,y=next()*512,w=18+next()*65,h=2+next()*8;
   ctx.beginPath();ctx.ellipse(x,y,w,h,next()*.5,0,Math.PI*2);
   ctx.fillStyle="rgba(235,245,255,"+(0.035+next()*.12)+")";ctx.fill();}
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=THREE.RepeatWrapping;return texture;
}
const earth = new THREE.Mesh(
  new THREE.SphereGeometry(8, 64, 48),
  new THREE.MeshStandardMaterial({ map:createProceduralEarthTexture(), roughness:0.94, metalness:0.01 })
);
earth.position.set(0, 0, 0);
earth.rotation.x = Math.PI / 2; // align the rendered globe pole with the ECI +Z axis
scene.add(earth);
const earthClouds=new THREE.Mesh(
  new THREE.SphereGeometry(8.055,48,32),
  new THREE.MeshBasicMaterial({map:createProceduralCloudTexture(),transparent:true,opacity:0.72,depthWrite:false})
);
earthClouds.position.copy(earth.position);earthClouds.rotation.x=Math.PI/2;scene.add(earthClouds);
earth.add(new THREE.Mesh(
  new THREE.SphereGeometry(8.18, 48, 32),
  new THREE.MeshBasicMaterial({color:0x398bd2,transparent:true,opacity:0.12,side:THREE.BackSide})
));

function disposeObject(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (mesh.geometry) geometries.add(mesh.geometry);
    if (Array.isArray(mesh.material)) mesh.material.forEach((material) => materials.add(material));
    else if (mesh.material) materials.add(mesh.material);
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => {
    const candidate = material as THREE.Material & { map?: THREE.Texture | null };
    candidate.map?.dispose();
    material.dispose();
  });
}

interface MainExhaustVisual {
  readonly group: THREE.Group;
  readonly outerMaterial: THREE.MeshBasicMaterial;
  readonly innerMaterial: THREE.MeshBasicMaterial;
  readonly glowMaterial: THREE.MeshBasicMaterial;
}

function createMainEngineExhaust(parent: THREE.Group): MainExhaustVisual[] {
  const visuals: MainExhaustVisual[] = [];
  for (const enginePosition of MAIN_ENGINE_BELL_POSITIONS) {
    const group = new THREE.Group();
    group.position.set(enginePosition.x, enginePosition.y, enginePosition.z + 0.2);
    const outerMaterial = new THREE.MeshBasicMaterial({
      color: 0xff6a22, transparent: true, opacity: 0.72,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    });
    const innerMaterial = new THREE.MeshBasicMaterial({
      color: 0xffe7a0, transparent: true, opacity: 0.92,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    });
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: 0xff8a32, transparent: true, opacity: 0.42,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.8, 18), outerMaterial);
    outer.rotation.x = -Math.PI / 2;
    outer.position.z = 0.9;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.115, 1.25, 16), innerMaterial);
    inner.rotation.x = -Math.PI / 2;
    inner.position.z = 0.625;
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), glowMaterial);
    glow.position.z = 0.04;
    group.add(outer, inner, glow);
    group.visible = false;
    parent.add(group);
    visuals.push({ group, outerMaterial, innerMaterial, glowMaterial });
  }
  return visuals;
}

function updateMainEngineExhaust(visuals: readonly MainExhaustVisual[], thrustN: number, maxThrustN: number): void {
  const throttle = maxThrustN > 0 ? THREE.MathUtils.clamp(thrustN / maxThrustN, 0, 1) : 0;
  for (const visual of visuals) {
    visual.group.visible = thrustN > 0;
    visual.group.scale.z = 0.16 + 0.84 * throttle;
    visual.outerMaterial.opacity = 0.38 + 0.34 * throttle;
    visual.innerMaterial.opacity = 0.55 + 0.4 * throttle;
    visual.glowMaterial.opacity = 0.12 + 0.42 * throttle;
  }
}

let activeSpacecraft: SpacecraftVisual = createSpacecraft("deep-space-shuttle");
let mainEngineExhaust = createMainEngineExhaust(activeSpacecraft.root);
let simulation = new FixedStepFlightSimulation(
  SPACECRAFT_CONFIGS["deep-space-shuttle"],
  initialEarthOrbitState(SPACECRAFT_CONFIGS["deep-space-shuttle"]),
  EARTH_GRAVITY_SOURCES
);
let controls: FlightControls = {
  throttle: 0,
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0 }
};
scene.add(activeSpacecraft.root);
const catalogueLoader = new LazyCelestialBodyLoader(scene, undefined, 2);
let activeCatalogueVisualId: string | null = null;
let activeCatalogueVisualGroup: THREE.Group | null = null;
const cameraController = new CameraController(camera, renderer.domElement);

function setCameraMode(mode: CameraMode): void {
  cameraController.setMode(mode);
  activeSpacecraft.root.children.forEach((child) => {
    child.visible = mode === "cockpit"
      ? child === activeSpacecraft.cockpitInterior
      : child !== activeSpacecraft.cockpitInterior;
  });
  const selected = CAMERA_MODES.find((item) => item.id === mode);
  cameraLabel.textContent = selected ? selected.label : mode.toUpperCase();
  cameraButtons.forEach((button) => {
    const active = button.dataset.cameraMode === mode;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

dockToggle.addEventListener("click", () => {
  const collapsed = controlDock.classList.toggle("collapsed");
  dockToggle.setAttribute("aria-expanded", String(!collapsed));
  dockToggle.textContent = collapsed ? "SHOW CONTROLS +" : "HIDE CONTROLS −";
});

catalogueLoadButton.addEventListener("click", async () => {
  const descriptor = CELESTIAL_VISUALS.find((body) => body.id === catalogueSelect.value);
  if (!descriptor) {
    catalogueStatus.textContent = "Select a catalogue body first.";
    return;
  }
  if (activeCatalogueVisualId) catalogueLoader.unload(activeCatalogueVisualId);
  try {
    activeCatalogueVisualGroup = await catalogueLoader.load(descriptor, new THREE.Vector3());
    activeCatalogueVisualId = descriptor.id;
    catalogueStatus.textContent = descriptor.name + " · VISUAL PREVIEW ONLY · NOT TO SCALE · NOT AN EPHEMERIS POSITION";
  } catch (error) {
    activeCatalogueVisualGroup = null;
    activeCatalogueVisualId = null;
    catalogueStatus.textContent = "Preview load failed: " + (error instanceof Error ? error.message : String(error));
  }
});

catalogueUnloadButton.addEventListener("click", () => {
  if (activeCatalogueVisualId) catalogueLoader.unload(activeCatalogueVisualId);
  activeCatalogueVisualId = null;
  activeCatalogueVisualGroup = null;
  catalogueStatus.textContent = "No catalogue preview loaded.";
});

function setControls(next: FlightControls): void {
  controls = next;
  simulation.setControls(controls);
}
function setAxis(group: "translation" | "rotation", component: "x" | "y" | "z", value: number): void {
  const nextVector: Vec3 = { ...controls[group], [component]: value };
  setControls({ ...controls, [group]: nextVector });
}
function setThrottle(value: number): void {
  const throttle = THREE.MathUtils.clamp(value, 0, 1);
  setControls({ ...controls, throttle });
  throttleInput.value = String(throttle);
  throttleValue.textContent = String(Math.round(throttle * 100)) + "%";
}

function selectSpacecraft(id: SpacecraftId): void {
  if (activeSpacecraft.id === id) return;
  scene.remove(activeSpacecraft.root);
  disposeObject(activeSpacecraft.root);
  activeSpacecraft = createSpacecraft(id);
  mainEngineExhaust = createMainEngineExhaust(activeSpacecraft.root);
  simulation = new FixedStepFlightSimulation(
    SPACECRAFT_CONFIGS[id], initialEarthOrbitState(SPACECRAFT_CONFIGS[id]), EARTH_GRAVITY_SOURCES
  );
  controls = {
    throttle: 0,
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 }
  };
  throttleInput.value = "0";
  throttleValue.textContent = "0%";
  scene.add(activeSpacecraft.root);
  spacecraftLabel.textContent = activeSpacecraft.displayName;
  spacecraftButtons.forEach((button) => {
    const active = button.dataset.spacecraftId === id;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  setCameraMode(cameraController.currentMode);
  status.textContent = "CRAFT CHANGED · FLIGHT STATE RESET";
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
throttleInput.addEventListener("input", () => setThrottle(Number(throttleInput.value)));

function bindMomentaryControl(button: HTMLButtonElement): void {
  const axis = button.dataset.controlAxis;
  const value = Number(button.dataset.controlValue);
  if (!axis || !Number.isFinite(value)) return;
  const [group, component] = axis.split("-");
  if ((group !== "translation" && group !== "rotation") ||
      (component !== "x" && component !== "y" && component !== "z")) return;
  const press = (event: PointerEvent): void => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    setAxis(group, component, value);
    button.classList.add("pressed");
  };
  const release = (): void => {
    setAxis(group, component, 0);
    button.classList.remove("pressed");
  };
  button.addEventListener("pointerdown", press);
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
  button.addEventListener("contextmenu", (event) => event.preventDefault());
}
controlButtons.forEach(bindMomentaryControl);

const keyboardControls: Readonly<Record<string, {
  axis: "translation" | "rotation"; component: "x" | "y" | "z"; value: number
}>> = {
  KeyA: { axis: "translation", component: "x", value: -1 },
  KeyD: { axis: "translation", component: "x", value: 1 },
  KeyF: { axis: "translation", component: "y", value: -1 },
  KeyR: { axis: "translation", component: "y", value: 1 },
  KeyS: { axis: "translation", component: "z", value: 1 },
  KeyW: { axis: "translation", component: "z", value: -1 },
  ArrowDown: { axis: "rotation", component: "x", value: 1 },
  ArrowUp: { axis: "rotation", component: "x", value: -1 },
  ArrowRight: { axis: "rotation", component: "y", value: -1 },
  ArrowLeft: { axis: "rotation", component: "y", value: 1 },
  KeyE: { axis: "rotation", component: "z", value: 1 },
  KeyQ: { axis: "rotation", component: "z", value: -1 }
};
window.addEventListener("keydown", (event) => {
  const control = keyboardControls[event.code];
  if (!control || event.repeat) return;
  event.preventDefault();
  setAxis(control.axis, control.component, control.value);
});
window.addEventListener("keyup", (event) => {
  const control = keyboardControls[event.code];
  if (control) setAxis(control.axis, control.component, 0);
});
window.addEventListener("blur", () => {
  setThrottle(0);
  setControls({
    ...controls,
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 }
  });
});

spacecraftLabel.textContent = activeSpacecraft.displayName;
spacecraftButtons.forEach((button) => {
  const active = button.dataset.spacecraftId === activeSpacecraft.id;
  button.classList.toggle("active", active);
  button.setAttribute("aria-pressed", String(active));
});
setCameraMode("chase");

function format(value: number, digits = 2): string {
  return Number.isFinite(value) ? value.toFixed(digits) : "—";
}
function applyFlightState(state: FlightState): void {
  activeSpacecraft.root.position.set(
    state.positionM.x * METRES_TO_SCENE_UNITS,
    state.positionM.y * METRES_TO_SCENE_UNITS,
    state.positionM.z * METRES_TO_SCENE_UNITS
  );
  activeSpacecraft.root.quaternion.set(
    state.orientation.x, state.orientation.y, state.orientation.z, state.orientation.w
  );
  updateMainEngineExhaust(
    mainEngineExhaust, state.mainThrustN, simulation.config.engineMaxThrustN
  );
}
function renderTelemetry(state: FlightState): void {
  const speed = magnitude(state.velocityMps);
  const acceleration = magnitude(state.accelerationMps2);
  const euler = new THREE.Euler().setFromQuaternion(
    new THREE.Quaternion(
      state.orientation.x, state.orientation.y, state.orientation.z, state.orientation.w
    ), "YXZ"
  );
  const degrees = 180 / Math.PI;
  const radiusM = magnitude(state.positionM);
  const altitudeM = radiusM - EARTH_EQUATORIAL_RADIUS_M;
  const orbit = elementsFromState({ positionM: state.positionM, velocityMps: state.velocityMps,
    frame: { referenceFrame: "Earth-centred inertial (ECI), J2000-aligned axes", timeScale: "TDB" } }, EARTH_GM_M3_S2);
  const periapsisM = orbit.semiMajorAxisM === null ? orbit.semiLatusRectumM / (1 + orbit.eccentricity) : orbit.semiMajorAxisM * (1 - orbit.eccentricity);
  const apoapsisM = orbit.conicType === "elliptic" && orbit.semiMajorAxisM !== null
    ? orbit.semiMajorAxisM * (1 + orbit.eccentricity) : Number.NaN;
  const inclinationDeg = orbit.inclinationRad * 180 / Math.PI;
  speedValue.textContent = format(speed, 2) + " m/s";
  accelerationValue.textContent = format(acceleration, 3) + " m/s²";
  positionValue.textContent = format(state.positionM.x, 1) + ", " +
    format(state.positionM.y, 1) + ", " + format(state.positionM.z, 1) + " m";
  const cartesianState = { positionM: state.positionM, velocityMps: state.velocityMps,
    frame: { referenceFrame: "Earth-centred inertial (ECI), J2000-aligned axes", timeScale: "TDB" } as const };
  const safetyWarnings = [
    ...evaluateOrbitalSafety(cartesianState, EARTH_GM_M3_S2, EARTH_MEAN_RADIUS_M),
    ...(state.environment ? evaluateAtmosphericFlightSafety(cartesianState, EARTH_GM_M3_S2,
      state.environment.dragAccelerationMps2, state.environment.stagnationHeatFluxWm2) : []),
    ...(state.environment && state.environment.aerodynamicRegime === null ? [{
      code: "AERODYNAMIC_MODEL_OUTSIDE_DOMAIN", severity: "information" as const,
      message: "Atmosphere is modelled, but no validated Shuttle coefficient fit covers this Mach/AoA/Kn state; aerodynamic forces are not applied."
    }] : [])
  ];
  requireElement<HTMLElement>("#flight-warning").textContent = safetyWarnings.length > 0
    ? safetyWarnings.map((warning) => warning.severity.toUpperCase() + " · " + warning.message).join(" | ")
    : "NO CURRENTLY MODELLED ORBITAL OR ATMOSPHERIC WARNING";
  requireElement<HTMLElement>("#altitude-value").textContent = format(altitudeM / 1000, 2) + " km";
  requireElement<HTMLElement>("#periapsis-value").textContent = format(periapsisM / 1000, 2) + " km";
  requireElement<HTMLElement>("#apoapsis-value").textContent = Number.isFinite(apoapsisM) ? format(apoapsisM / 1000, 2) + " km" : "UNBOUND";
  requireElement<HTMLElement>("#inclination-value").textContent = format(inclinationDeg, 3) + "°";
  requireElement<HTMLElement>("#eccentricity-value").textContent = format(orbit.eccentricity, 6);
  const environment = state.environment;
  requireElement<HTMLElement>("#atmos-density-value").textContent = environment ? environment.densityKgM3.toExponential(2)+" kg/m³" : "OUTSIDE MODEL";
  requireElement<HTMLElement>("#atmos-pressure-value").textContent = environment ? environment.pressurePa.toExponential(2)+" Pa" : "—";
  requireElement<HTMLElement>("#atmos-temp-value").textContent = environment ? format(environment.temperatureK,1)+" K" : "—";
  requireElement<HTMLElement>("#mach-value").textContent = environment ? format(environment.machNumber,2) : "—";
  requireElement<HTMLElement>("#heat-flux-value").textContent = environment?.stagnationHeatFluxWm2 !== null && environment?.stagnationHeatFluxWm2 !== undefined
    ? format(environment.stagnationHeatFluxWm2/1e4,2)+" W/cm²" : "NOT MODELLED";
  attitudeValue.textContent = format(euler.z * degrees, 1) + "° / " +
    format(euler.x * degrees, 1) + "° / " + format(euler.y * degrees, 1) + "°";
  propellantValue.textContent = format(state.propellantKg, 1) + " kg";
  massValue.textContent = format(state.massKg, 1) + " kg";
  thrustValue.textContent = format(state.mainThrustN / 1000, 2) + " kN";
  rcsValue.textContent = format(state.rcsForceN, 1) + " N";
  propulsionStatus.textContent = state.mainThrustN > 0 ? "MAIN ENGINE FIRING" :
    state.rcsForceN > 0 || magnitude(state.controlTorqueNm) > 0 ? "RCS FIRING" :
    state.propellantKg <= 0 ? "PROPELLANT DEPLETED" : "STANDBY";

  updateSpacecraftDisplays(activeSpacecraft, [
    { title: "FLIGHT / VELOCITY", lines: [
      "SPEED " + format(speed, 2) + " m/s",
      "ACCEL " + format(acceleration, 3) + " m/s2",
      "SIM TIME " + format(state.simulationTimeS, 2) + " s"
    ]},
    { title: "ATTITUDE / MASS", lines: [
      "ROLL " + format(euler.z * degrees, 1) + " deg",
      "PITCH " + format(euler.x * degrees, 1) + " deg",
      "YAW " + format(euler.y * degrees, 1) + " deg",
      "MASS " + format(state.massKg, 1) + " kg"
    ]},
    { title: "PROPULSION", lines: [
      "MAIN " + format(state.mainThrustN / 1000, 2) + " kN",
      "RCS " + format(state.rcsForceN, 1) + " N",
      "FUEL " + format(state.propellantKg, 1) + " kg",
      propulsionStatus.textContent
    ]},
    { title: "ATMOSPHERE / AEROTHERMAL", lines: [
      environment ? "DENSITY " + environment.densityKgM3.toExponential(2) + " kg/m3" : "DENSITY NOT MODELLED",
      environment ? "MACH " + format(environment.machNumber,2) + " · AoA " + format(environment.angleOfAttackDeg,1) + " deg" : "OUTSIDE ATMOSPHERE MODEL",
      environment?.stagnationHeatFluxWm2 !== null && environment?.stagnationHeatFluxWm2 !== undefined
        ? "STAGNATION HEAT " + format(environment.stagnationHeatFluxWm2/1e4,2) + " W/cm2" : "HEAT FLUX NOT MODELLED"
    ]}
  ]);
}

status.textContent = "EARTH-CENTRED INERTIAL · NEWTONIAN EARTH GRAVITY · 120 HZ";
const performanceHud = requireElement<HTMLElement>("#performance-value");
const benchmarkBootMs = performance.now();
const benchmarkFrames: { atMs:number; frameMs:number }[] = [];
let benchmarkStartMs = 0;
let benchmarkLastUpdateMs = 0;
let benchmarkMinRollingFps = Number.POSITIVE_INFINITY;
let benchmarkMaxRollingP95Ms = 0;
let benchmarkCompleted = false;
function recordFrameBenchmark(frameDeltaMs:number):void {
  const now = performance.now();
  if (benchmarkCompleted) return;
  if (benchmarkStartMs === 0) {
    const warmupElapsedMs = now - benchmarkBootMs;
    if (warmupElapsedMs < 30_000) {
      performanceHud.textContent = "PERF WARM-UP · " + Math.ceil((30_000 - warmupElapsedMs) / 1000) + " s";
      return;
    }
    benchmarkStartMs = now;
    performanceHud.textContent = "PERF MEASUREMENT STARTED · 5 MIN";
  }
  if (!Number.isFinite(frameDeltaMs) || frameDeltaMs <= 0) return;
  benchmarkFrames.push({ atMs: now, frameMs: frameDeltaMs });
  while (benchmarkFrames.length > 0) {
    const firstSample = benchmarkFrames[0];
    if (!firstSample || firstSample.atMs >= now - 5_000) break;
    benchmarkFrames.shift();
  }
  if (now - benchmarkLastUpdateMs >= 1_000 && benchmarkFrames.length > 1) {
    const firstSample = benchmarkFrames[0];
    if (firstSample && now - firstSample.atMs >= 4_500) {
      const frameTimes = benchmarkFrames.map((sample) => sample.frameMs);
      const averageFps = frameTimes.length * 1000 / frameTimes.reduce((sum, value) => sum + value, 0);
      const sortedFrameTimes = [...frameTimes].sort((a, b) => a - b);
      const p95Index = Math.min(sortedFrameTimes.length - 1, Math.ceil(sortedFrameTimes.length * 0.95) - 1);
      const p95FrameMs = sortedFrameTimes[p95Index] ?? 0;
      benchmarkMinRollingFps = Math.min(benchmarkMinRollingFps, averageFps);
      benchmarkMaxRollingP95Ms = Math.max(benchmarkMaxRollingP95Ms, p95FrameMs);
      performanceHud.textContent = "5 s AVG " + averageFps.toFixed(1) + " FPS · P95 " + p95FrameMs.toFixed(1) + " ms";
    }
    benchmarkLastUpdateMs = now;
  }
  if (now - benchmarkStartMs >= 300_000) {
    const passed = benchmarkMinRollingFps >= 30 && benchmarkMaxRollingP95Ms <= 33.3;
    performanceHud.textContent = "5-MIN " + (passed ? "PASS" : "FAIL") +
      " · MIN 5 s AVG " + (Number.isFinite(benchmarkMinRollingFps) ? benchmarkMinRollingFps.toFixed(1) : "N/A") +
      " FPS · MAX P95 " + benchmarkMaxRollingP95Ms.toFixed(1) + " ms";
    console.info("SOLAR_EXPLORER_5MIN_PERF", JSON.stringify({
      warmupMs: 30_000, measurementMs: 300_000,
      minRollingFiveSecondAverageFps: benchmarkMinRollingFps,
      maxRollingFiveSecondP95FrameMs: benchmarkMaxRollingP95Ms,
      pass: passed
    }));
    benchmarkCompleted = true;
  }
}
const clock = new THREE.Clock();
let telemetryAccumulatorS = 0;
function animate(): void {
  requestAnimationFrame(animate);
  const rawFrameDeltaS = clock.getDelta();
  recordFrameBenchmark(rawFrameDeltaS * 1000);
  const frameDeltaS = Math.min(rawFrameDeltaS, 0.25);
  simulation.advance(frameDeltaS);
  const displayState = interpolateFlightState(
    simulation.previousState, simulation.currentState, simulation.interpolationAlpha
  );
  applyFlightState(displayState);
  if (activeCatalogueVisualGroup) {
    const previewOffset = new THREE.Vector3(0, 7, -20).applyQuaternion(activeSpacecraft.root.quaternion);
    activeCatalogueVisualGroup.position.copy(activeSpacecraft.root.position).add(previewOffset);
  }
  // rotation.y is the local spin axis after the globe's rotation.x = PI/2 pole alignment.
  // This is presentation-only; the ECI physics frame is never rotated.
  earth.rotation.y += frameDeltaS * EARTH_ROTATION_RATE_RAD_S;
  earthClouds.rotation.y += frameDeltaS * EARTH_ROTATION_RATE_RAD_S;
  stars.rotation.y += frameDeltaS * 0.00035;
  cameraController.update(activeSpacecraft.root);
  telemetryAccumulatorS += frameDeltaS;
  if (telemetryAccumulatorS >= 0.1) {
    telemetryAccumulatorS = 0;
    renderTelemetry(simulation.currentState);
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
