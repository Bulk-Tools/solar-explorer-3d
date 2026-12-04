import * as THREE from "three";

export interface CelestialBodyVisualDescriptor {
  readonly id: string;
  readonly name: string;
  /** Presentation-only radius; never used for gravity or physical calculations. */
  readonly displayRadiusSceneUnits: number;
  readonly color: number;
  readonly textureAssetId?: string | null;
  readonly surfaceDataStatus: string;
}

export interface CatalogueTextureProvider {
  loadTexture(assetId: string): Promise<THREE.Texture>;
}

/**
 * Creates body meshes only when selected/visible. Loaded geometry and textures
 * are disposed on eviction so catalog browsing has a bounded GPU footprint.
 */
export class LazyCelestialBodyLoader {
  private readonly loaded = new Map<string, THREE.Group>();

  constructor(
    private readonly scene: THREE.Scene,
    private readonly textureProvider?: CatalogueTextureProvider,
    private readonly maximumLoadedBodies = 3
  ) {
    if (!Number.isInteger(maximumLoadedBodies) || maximumLoadedBodies < 1) {
      throw new RangeError("maximumLoadedBodies must be a positive integer.");
    }
  }

  get loadedCount(): number {
    return this.loaded.size;
  }

  getLoadedBody(id: string): THREE.Group | undefined {
    return this.loaded.get(id);
  }

  async load(
    descriptor: CelestialBodyVisualDescriptor,
    position: THREE.Vector3
  ): Promise<THREE.Group> {
    if (!descriptor.id || !descriptor.name ||
        !Number.isFinite(descriptor.displayRadiusSceneUnits) ||
        descriptor.displayRadiusSceneUnits <= 0) {
      throw new RangeError("Celestial visual descriptor is invalid.");
    }
    const existing = this.loaded.get(descriptor.id);
    if (existing) {
      this.loaded.delete(descriptor.id);
      this.loaded.set(descriptor.id, existing);
      existing.position.copy(position);
      return existing;
    }

    while (this.loaded.size >= this.maximumLoadedBodies) {
      const oldestId = this.loaded.keys().next().value;
      if (oldestId === undefined) break;
      this.unload(oldestId);
    }

    const group = new THREE.Group();
    group.name = "catalogue-preview-" + descriptor.id;
    group.position.copy(position);
    let texture: THREE.Texture | null = null;
    if (descriptor.textureAssetId && this.textureProvider) {
      texture = await this.textureProvider.loadTexture(descriptor.textureAssetId);
    }
    const geometry = new THREE.SphereGeometry(descriptor.displayRadiusSceneUnits, 32, 24);
    const material = new THREE.MeshStandardMaterial({
      color: descriptor.color,
      map: texture,
      roughness: 0.92,
      metalness: 0
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = descriptor.name;
    mesh.userData.surfaceDataStatus = descriptor.surfaceDataStatus;
    group.add(mesh);
    this.scene.add(group);
    this.loaded.set(descriptor.id, group);
    return group;
  }

  unload(id: string): void {
    const group = this.loaded.get(id);
    if (!group) return;
    this.loaded.delete(id);
    this.scene.remove(group);
    group.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => {
        const mapped = material as THREE.Material & { map?: THREE.Texture | null };
        mapped.map?.dispose();
        material.dispose();
      });
    });
  }

  dispose(): void {
    for (const id of [...this.loaded.keys()]) this.unload(id);
  }
}
