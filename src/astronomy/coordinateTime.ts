export interface AstronomyCoordinateContract {
  readonly referenceFrame: "ICRF";
  readonly referenceFrameDescription: string;
  readonly timeScale: "TDB";
  readonly positionUnit: "m";
  readonly velocityUnit: "m/s";
  readonly j2000EpochTdbJd: number;
  readonly starterEpochTdbJd: number;
  readonly secondsPerDay: number;
  readonly metresPerKilometre: number;
}
export interface AstronomyEphemerisBody {
  readonly targetId: string; readonly name: string;
  readonly xM: number; readonly yM: number; readonly zM: number;
  readonly vxMps: number; readonly vyMps: number; readonly vzMps: number;
  readonly gravitationalParameterM3PerS2?: number;
  readonly semiMajorAxisM?: number;
  readonly parentId?: string;
}
export interface AstronomyEphemerisSnapshot {
  readonly referenceFrame: "ICRF"; readonly timeScale: "TDB";
  readonly positionUnit: "m"; readonly velocityUnit: "m/s";
  readonly epochTdbJd: number; readonly origin: "0";
  readonly bodies: readonly AstronomyEphemerisBody[];
}
declare global {
  interface Window { SolarAstronomy?: { getSeededEphemerisSnapshot(): string; }; }
}
function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new TypeError("Astronomy payload must be a JSON object.");
  return value as Record<string, unknown>;
}
function finiteNumber(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new TypeError("Astronomy field " + field + " must be finite.");
  return value;
}
function nonEmptyString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.length === 0) throw new TypeError("Astronomy field " + field + " must be a non-empty string.");
  return value;
}

/**
 * Optional ephemeris bootstrap must never prevent the core flight simulator
 * from starting. On failure, callers receive null and can use their safe
 * local fallback (Earth-only gravity).
 */
export async function loadAstronomySnapshotSafely(
  loadContract: () => Promise<AstronomyCoordinateContract>,
  readSnapshot: (contract: AstronomyCoordinateContract) => AstronomyEphemerisSnapshot | null,
  onError: (error: unknown) => void = () => {}
): Promise<AstronomyEphemerisSnapshot | null> {
  try {
    return readSnapshot(await loadContract());
  } catch (error) {
    onError(error);
    return null;
  }
}

export async function loadAstronomyCoordinateContract(): Promise<AstronomyCoordinateContract> {
  const response = await fetch("./astronomy-coordinate-contract.json", { cache: "no-store" });
  if (!response.ok) throw new Error("Unable to load the bundled astronomy coordinate contract.");
  const value = asRecord(await response.json() as unknown);
  if (value.referenceFrame !== "ICRF" || value.timeScale !== "TDB" || value.positionUnit !== "m" || value.velocityUnit !== "m/s") {
    throw new Error("Bundled astronomy coordinate contract is not the supported ICRF/TDB SI contract.");
  }
  const contract: AstronomyCoordinateContract = {
    referenceFrame: "ICRF", referenceFrameDescription: nonEmptyString(value.referenceFrameDescription, "referenceFrameDescription"),
    timeScale: "TDB", positionUnit: "m", velocityUnit: "m/s",
    j2000EpochTdbJd: finiteNumber(value.j2000EpochTdbJd, "j2000EpochTdbJd"),
    starterEpochTdbJd: finiteNumber(value.starterEpochTdbJd, "starterEpochTdbJd"),
    secondsPerDay: finiteNumber(value.secondsPerDay, "secondsPerDay"),
    metresPerKilometre: finiteNumber(value.metresPerKilometre, "metresPerKilometre")
  };
  if (contract.j2000EpochTdbJd !== 2451545 || contract.starterEpochTdbJd !== 2451544.5 ||
      contract.secondsPerDay !== 86400 || contract.metresPerKilometre !== 1000) {
    throw new Error("Bundled astronomy epoch/unit constants do not match the Kotlin conversion contract.");
  }
  return contract;
}
export function parseAstronomySnapshot(json: string, contract: AstronomyCoordinateContract): AstronomyEphemerisSnapshot {
  const payload = asRecord(JSON.parse(json) as unknown);
  if (payload.referenceFrame !== contract.referenceFrame || payload.timeScale !== contract.timeScale ||
      payload.positionUnit !== contract.positionUnit || payload.velocityUnit !== contract.velocityUnit || payload.origin !== "0") {
    throw new Error("Cached vectors do not match the shared ICRF/TDB/SI barycentric contract.");
  }
  const epochTdbJd = finiteNumber(payload.epochTdbJd, "epochTdbJd");
  if (epochTdbJd !== contract.starterEpochTdbJd) throw new Error("Cached vectors are not at the shared starter epoch.");
  if (!Array.isArray(payload.bodies)) throw new TypeError("Astronomy bodies must be an array.");
  const bodies: AstronomyEphemerisBody[] = payload.bodies.map((item: unknown) => {
    const body = asRecord(item);
    return {
      targetId: nonEmptyString(body.targetId, "targetId"), name: nonEmptyString(body.name, "name"),
      xM: finiteNumber(body.xM, "xM"), yM: finiteNumber(body.yM, "yM"), zM: finiteNumber(body.zM, "zM"),
      vxMps: finiteNumber(body.vxMps, "vxMps"), vyMps: finiteNumber(body.vyMps, "vyMps"), vzMps: finiteNumber(body.vzMps, "vzMps"),
      ...(body.gravitationalParameterM3PerS2 === undefined ? {} : {
        gravitationalParameterM3PerS2: finiteNumber(body.gravitationalParameterM3PerS2, "gravitationalParameterM3PerS2")
      }),
      ...(body.semiMajorAxisM === undefined ? {} : {
        semiMajorAxisM: finiteNumber(body.semiMajorAxisM, "semiMajorAxisM")
      }),
      ...(body.parentId === undefined ? {} : {
        parentId: nonEmptyString(body.parentId, "parentId")
      })
    };
  });
  if (bodies.length === 0) throw new Error("Offline ephemeris snapshot contains no state vectors.");
  return { referenceFrame: "ICRF", timeScale: "TDB", positionUnit: "m", velocityUnit: "m/s", epochTdbJd, origin: "0", bodies };
}
export function readAstronomySnapshot(contract: AstronomyCoordinateContract): AstronomyEphemerisSnapshot | null {
  if (!window.SolarAstronomy) return null;
  return parseAstronomySnapshot(window.SolarAstronomy.getSeededEphemerisSnapshot(), contract);
}
