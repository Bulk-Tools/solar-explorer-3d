import * as THREE from "three";
import { MAIN_ENGINE_BELL_POSITIONS } from "./mainEngineLayout";

export type SpacecraftId = "space-shuttle" | "deep-space-shuttle";

/** Presentation-only scale: physics remains in SI units and is never scaled. */
export const SPACECRAFT_PRESENTATION_SCALE = 0.05;

export interface SpacecraftVisual {
  id: SpacecraftId;
  displayName: string;
  root: THREE.Group;
  cockpitInterior: THREE.Group;
  instrumentScreens: Array<{ canvas: HTMLCanvasElement; texture: THREE.CanvasTexture }>;
}

const sharedHull = (color: number) =>
  new THREE.MeshStandardMaterial({ color, metalness: 0.28, roughness: 0.58 });
const darkMaterial = new THREE.MeshStandardMaterial({
  color: 0x172432, metalness: 0.62, roughness: 0.38
});
const windowMaterial = new THREE.MeshPhysicalMaterial({
  color: 0x173c58, metalness: 0.45, roughness: 0.16, transparent: true, opacity: 0.72,
  clearcoat: 0.9, emissive: 0x061827
});

function addBox(
  parent: THREE.Object3D,
  size: THREE.Vector3,
  position: THREE.Vector3,
  material: THREE.Material,
  rotation?: THREE.Euler
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(size.x, size.y, size.z), material);
  mesh.position.copy(position);
  if (rotation) mesh.rotation.copy(rotation);
  parent.add(mesh);
  return mesh;
}

function addCylinder(
  parent: THREE.Object3D,
  radiusTop: number,
  radiusBottom: number,
  length: number,
  position: THREE.Vector3,
  material: THREE.Material,
  radialSegments = 20
): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, length, radialSegments),
    material
  );
  mesh.rotation.x = Math.PI / 2;
  mesh.position.copy(position);
  parent.add(mesh);
  return mesh;
}

function addStrut(
  parent: THREE.Object3D,
  start: THREE.Vector3,
  end: THREE.Vector3,
  radius: number,
  material: THREE.Material
): THREE.Mesh {
  const direction = new THREE.Vector3().subVectors(end, start);
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, direction.length(), 10),
    material
  );
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  parent.add(mesh);
  return mesh;
}

function createWings(parent: THREE.Group, hull: THREE.Material): void {
  const shape = new THREE.Shape();
  shape.moveTo(0.28, -1.55);
  shape.lineTo(4.05, 1.55);
  shape.lineTo(0.58, 1.2);
  shape.lineTo(0.46, -1.55);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.16, bevelEnabled: true, bevelSegments: 1,
    steps: 1, bevelSize: 0.025, bevelThickness: 0.025
  });
  geometry.translate(0, 0, -0.08);

  const rightWing = new THREE.Mesh(geometry, hull);
  rightWing.rotation.x = Math.PI / 2;
  rightWing.position.y = -0.08;
  parent.add(rightWing);

  const leftGeometry = geometry.clone();
  leftGeometry.scale(-1, 1, 1);
  leftGeometry.computeVertexNormals();
  const leftWing = new THREE.Mesh(leftGeometry, hull);
  leftWing.rotation.x = Math.PI / 2;
  leftWing.position.y = -0.08;
  parent.add(leftWing);
}

function createThermalTiles(parent: THREE.Group): void {
  const geometry = new THREE.BoxGeometry(0.19, 0.035, 0.23);
  const material = new THREE.MeshStandardMaterial({
    color: 0x252b32, roughness: 0.94, metalness: 0.04
  });
  const count = 7 * 12;
  const tiles = new THREE.InstancedMesh(geometry, material, count);
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const scale = new THREE.Vector3(1, 1, 1);
  let index = 0;

  for (let row = -3; row <= 3; row += 1) {
    for (let column = 0; column < 12; column += 1) {
      position.set(row * 0.12, -0.43, -1.28 + column * 0.23);
      matrix.compose(position, rotation, scale);
      tiles.setMatrixAt(index, matrix);
      index += 1;
    }
  }
  tiles.instanceMatrix.needsUpdate = true;
  parent.add(tiles);
}

function createCockpitInterior(id: SpacecraftId, instrumentScreens: Array<{ canvas: HTMLCanvasElement; texture: THREE.CanvasTexture }>): THREE.Group {
  const interior = new THREE.Group();
  const panelMaterial = new THREE.MeshStandardMaterial({
    color: 0x172637, metalness: 0.48, roughness: 0.42
  });
  const trimMaterial = new THREE.MeshStandardMaterial({
    color: 0x627b8d, metalness: 0.72, roughness: 0.3
  });

  addBox(interior, new THREE.Vector3(2.9, 0.16, 0.72),
    new THREE.Vector3(0, -0.25, -1.48), panelMaterial,
    new THREE.Euler(-0.12, 0, 0));

  addBox(interior, new THREE.Vector3(0.12, 0.62, 0.12),
    new THREE.Vector3(-1.42, 0.2, -1.42), trimMaterial);
  addBox(interior, new THREE.Vector3(0.12, 0.62, 0.12),
    new THREE.Vector3(1.42, 0.2, -1.42), trimMaterial);

  const screenLabels = id === "space-shuttle"
    ? ["ORBITER SYSTEMS", "PAYLOAD / OMS", "RCS / ELECTRICAL"]
    : ["DEEP SPACE SYSTEMS", "POWER / RADIATORS", "NAVIGATION / COMMS"];

  for (let i = 0; i < 3; i += 1) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 256;
    const context = canvas.getContext("2d");
    if (context) {
      context.fillStyle = "#06111d";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.strokeStyle = "#3e8eb4";
      context.lineWidth = 5;
      context.strokeRect(12, 12, 488, 232);
      context.fillStyle = "#8edfff";
      context.font = "bold 27px monospace";
      context.fillText(screenLabels[i], 28, 58);
      context.fillStyle = "#d6e9f4";
      context.font = "21px monospace";
      context.fillText("VISUAL SYSTEMS ONLINE", 28, 112);
      context.fillStyle = "#f2c879";
      context.fillText("SIM DATA NOT ACTIVE", 28, 164);
      context.fillStyle = "#8ba5b8";
      context.font = "17px monospace";
      context.fillText("FLIGHT PHYSICS MILESTONE 3", 28, 210);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    instrumentScreens.push({ canvas, texture });
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.58, 0.29),
      new THREE.MeshBasicMaterial({ map: texture })
    );
    screen.position.set(-0.72 + i * 0.72, -0.17, -1.24);
    interior.add(screen);
  }

  for (let i = 0; i < 12; i += 1) {
    const button = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 0.035, 12),
      i % 3 === 0
        ? new THREE.MeshStandardMaterial({ color: 0xe0a84d, emissive: 0x3a1f05 })
        : trimMaterial
    );
    button.rotation.x = Math.PI / 2;
    button.position.set(-1.05 + (i % 6) * 0.42, -0.11, -1.29 - Math.floor(i / 6) * 0.19);
    interior.add(button);
  }

  addBox(interior, new THREE.Vector3(0.42, 0.78, 0.48),
    new THREE.Vector3(-0.82, -0.38, 0.42), darkMaterial);
  addBox(interior, new THREE.Vector3(0.42, 0.78, 0.48),
    new THREE.Vector3(0.82, -0.38, 0.42), darkMaterial);

  return interior;
}

function createOrbiter(id: SpacecraftId): THREE.Group {
  const root = new THREE.Group();
  const hull = sharedHull(id === "space-shuttle" ? 0xd6dce1 : 0xb9c8d5);
  const accent = new THREE.MeshStandardMaterial({
    color: id === "space-shuttle" ? 0x34495c : 0x28647c,
    metalness: 0.62, roughness: 0.38
  });

  const fuselage = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.42, 3.35, 8, 20), hull
  );
  fuselage.rotation.x = Math.PI / 2;
  fuselage.position.z = -0.05;
  root.add(fuselage);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.28, 28), hull);
  nose.rotation.x = -Math.PI / 2;
  nose.position.z = -2.35;
  root.add(nose);

  createWings(root, hull);

  const verticalTailShape = new THREE.Shape();
  verticalTailShape.moveTo(-0.08, 0);
  verticalTailShape.lineTo(0.08, 0);
  verticalTailShape.lineTo(0.66, 1.65);
  verticalTailShape.lineTo(-0.24, 1.35);
  verticalTailShape.closePath();
  const tail = new THREE.Mesh(
    new THREE.ExtrudeGeometry(verticalTailShape, { depth: 0.14, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 }),
    accent
  );
  tail.position.set(0, 0.3, 0.55);
  root.add(tail);

  for (const side of [-1, 1]) {
    const window = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.06), windowMaterial);
    window.position.set(side * 0.18, 0.32, -1.62);
    window.rotation.y = side * -0.18;
    root.add(window);

    const oms = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.85, 4, 10), accent);
    oms.rotation.x = Math.PI / 2;
    oms.position.set(side * 0.48, 0.22, 1.22);
    root.add(oms);

    const wheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.12, 16),
      darkMaterial
    );
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(side * 0.55, -0.78, 0.78);
    root.add(wheel);
    addStrut(root, new THREE.Vector3(side * 0.52, -0.34, 0.78),
      new THREE.Vector3(side * 0.55, -0.7, 0.78), 0.045, accent);
  }

  for (const enginePosition of MAIN_ENGINE_BELL_POSITIONS) {
    addCylinder(root, 0.19, 0.24, 0.48,
      new THREE.Vector3(enginePosition.x, enginePosition.y, enginePosition.z),
      darkMaterial, 20);
  }

  for (const side of [-1, 1]) {
    addBox(root, new THREE.Vector3(0.43, 0.055, 3.05),
      new THREE.Vector3(side * 0.25, 0.43, 0.05), accent);
  }

  const payloadBay = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.05, 2.5),
    accent
  );
  payloadBay.position.set(0, 0.43, 0.15);
  root.add(payloadBay);

  const arm = new THREE.Group();
  addStrut(arm, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.22, 0.55, -0.3), 0.045, accent);
  addStrut(arm, new THREE.Vector3(0.22, 0.55, -0.3), new THREE.Vector3(0.55, 0.92, -0.72), 0.035, accent);
  addStrut(arm, new THREE.Vector3(0.55, 0.92, -0.72), new THREE.Vector3(0.8, 0.92, -0.72), 0.025, darkMaterial);
  arm.position.set(0.2, 0.48, 0.2);
  root.add(arm);

  createThermalTiles(root);

  if (id === "deep-space-shuttle") {
    const tankMaterial = new THREE.MeshStandardMaterial({
      color: 0x8b9da9, metalness: 0.78, roughness: 0.3
    });
    const radiatorMaterial = new THREE.MeshStandardMaterial({
      color: 0x287f9b, metalness: 0.42, roughness: 0.34,
      emissive: 0x062431
    });
    const solarMaterial = new THREE.MeshStandardMaterial({
      color: 0x173f79, metalness: 0.55, roughness: 0.28,
      emissive: 0x06152b
    });

    for (const side of [-1, 1]) {
      const tank = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 3.25, 24),
        tankMaterial
      );
      tank.rotation.x = Math.PI / 2;
      tank.position.set(side * 0.92, 0.24, 0.3);
      root.add(tank);

      addBox(root, new THREE.Vector3(1.45, 0.045, 2.35),
        new THREE.Vector3(side * 3.05, 0.18, 0.2), radiatorMaterial);
      addBox(root, new THREE.Vector3(1.55, 0.035, 2.2),
        new THREE.Vector3(side * 4.48, 0.2, 0.2), solarMaterial);
      addStrut(root, new THREE.Vector3(side * 1.05, 0.18, 0.4),
        new THREE.Vector3(side * 2.25, 0.18, 0.4), 0.045, accent);
      addStrut(root, new THREE.Vector3(side * 3.78, 0.2, 0.2),
        new THREE.Vector3(side * 3.78, 0.2, 1.45), 0.025, tankMaterial);
    }

    const shield = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.16, 1.25),
      new THREE.MeshStandardMaterial({ color: 0x56636d, metalness: 0.82, roughness: 0.46 })
    );
    shield.position.set(0, -0.48, 0.85);
    root.add(shield);

    const antenna = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 1.15, 8),
      tankMaterial
    );
    antenna.position.set(0, 0.9, 1.0);
    root.add(antenna);
    const dish = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      tankMaterial
    );
    dish.position.set(0, 1.48, 1.0);
    root.add(dish);
  }

  return root;
}

export function createSpacecraft(id: SpacecraftId): SpacecraftVisual {
  const root = createOrbiter(id);
  root.scale.setScalar(SPACECRAFT_PRESENTATION_SCALE);
  const instrumentScreens: Array<{ canvas: HTMLCanvasElement; texture: THREE.CanvasTexture }> = [];
  const cockpitInterior = createCockpitInterior(id, instrumentScreens);
  root.add(cockpitInterior);
  const spacecraftFillLight = new THREE.PointLight(0x8edfff, 16, 24, 2);
  spacecraftFillLight.position.set(0, 2.1, 1.8);
  spacecraftFillLight.name = "spacecraft-fill-light";
  root.add(spacecraftFillLight);

  return {
    id,
    displayName: id === "space-shuttle" ? "SPACE SHUTTLE ORBITER" : "DEEP SPACE SHUTTLE",
    root,
    cockpitInterior,
    instrumentScreens
  };
}

export function updateSpacecraftDisplays(
  spacecraft: SpacecraftVisual,
  panels: ReadonlyArray<{ title: string; lines: ReadonlyArray<string> }>
): void {
  spacecraft.instrumentScreens.forEach((screen, index) => {
    const panel = panels[index];
    const context = screen.canvas.getContext("2d");
    if (!panel || !context) return;

    context.fillStyle = "#06111d";
    context.fillRect(0, 0, screen.canvas.width, screen.canvas.height);
    context.strokeStyle = "#3e8eb4";
    context.lineWidth = 5;
    context.strokeRect(12, 12, 488, 232);
    context.fillStyle = "#8edfff";
    context.font = "bold 27px monospace";
    context.fillText(panel.title, 28, 54);
    context.fillStyle = "#d6e9f4";
    context.font = "22px monospace";
    panel.lines.slice(0, 5).forEach((line, lineIndex) => {
      context.fillText(line.slice(0,  32), 28, 104 + lineIndex *  32);
    });
    screen.texture.needsUpdate = true;
  });
}
