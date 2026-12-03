import type { CartesianState } from "./orbitalMechanics.ts";
import { elementsFromState } from "./orbitalMechanics.ts";

export type WarningSeverity = "information" | "caution" | "warning" | "critical";
export interface FlightWarning {
  readonly code: string;
  readonly severity: WarningSeverity;
  readonly message: string;
}
const STANDARD_GRAVITY_MPS2 = 9.80665;

/** Generates only two-body geometric warnings; no atmosphere or thermal assumptions. */
export function evaluateOrbitalSafety(
  state: CartesianState, gravitationalParameterM3S2: number, bodyMeanRadiusM: number
): readonly FlightWarning[] {
  if (!(bodyMeanRadiusM > 0)) throw new RangeError("Reference-body radius must be positive.");
  const elements = elementsFromState(state, gravitationalParameterM3S2);
  const periapsisM = elements.semiLatusRectumM / (1 + elements.eccentricity);
  const currentRadiusM = Math.hypot(state.positionM.x, state.positionM.y, state.positionM.z);
  const warnings: FlightWarning[] = [];
  if (currentRadiusM <= bodyMeanRadiusM || periapsisM <= bodyMeanRadiusM) {
    warnings.push({
      code: "BODY_INTERSECTION",
      severity: "critical",
      message: "The current position or two-body osculating periapsis intersects the reference body's mean surface."
    });
  }
  if (elements.conicType === "hyperbolic") {
    warnings.push({
      code: "UNBOUND_TRAJECTORY",
      severity: "information",
      message: "The current two-body osculating trajectory is hyperbolic and is not a closed orbit."
    });
  }
  return warnings;
}

/** Rocket-equation fuel check for a specified burn plan and configured Isp. */
export function evaluateBurnFuelMargin(
  currentMassKg: number, availablePropellantKg: number, plannedDeltaVMps: number, specificImpulseS: number
): FlightWarning | null {
  if (!(currentMassKg > 0) || availablePropellantKg < 0 ||
      plannedDeltaVMps < 0 || !(specificImpulseS > 0)) {
    throw new RangeError("Burn fuel-budget inputs are outside their physical domain.");
  }
  const requiredPropellantKg = currentMassKg *
    (1 - Math.exp(-plannedDeltaVMps / (specificImpulseS * STANDARD_GRAVITY_MPS2)));
  if (availablePropellantKg >= requiredPropellantKg) return null;
  return {
    code: "INSUFFICIENT_BURN_PROPELLANT",
    severity: "warning",
    message: "Available propellant is below the ideal rocket-equation requirement for the planned delta-v; reserves and losses are not included."
  };
}

/** Compares a supplied modelled heat flux with a sourced/configured TPS limit. */
export function evaluateThermalLimit(
  heatFluxWm2: number, configuredLimitWm2: number
): FlightWarning | null {
  if (heatFluxWm2 < 0 || !(configuredLimitWm2 > 0) ||
      !Number.isFinite(heatFluxWm2) || !Number.isFinite(configuredLimitWm2)) {
    throw new RangeError("Thermal warning inputs must be finite and within their physical domain.");
  }
  if (heatFluxWm2 <= configuredLimitWm2) return null;
  return {
    code: "THERMAL_LIMIT_EXCEEDED",
    severity: "critical",
    message: "Calculated stagnation-point heat flux exceeds the configured thermal-protection limit."
  };
}


/** Calculation-driven atmospheric decay/heating indicators; no TPS damage limit is assumed. */
export function evaluateAtmosphericFlightSafety(
  state:CartesianState,gravitationalParameterM3S2:number,dragAccelerationMps2:{readonly x:number;readonly y:number;readonly z:number},
  stagnationHeatFluxWm2:number|null
):readonly FlightWarning[]{
  const values=[state.positionM.x,state.positionM.y,state.positionM.z,state.velocityMps.x,state.velocityMps.y,state.velocityMps.z,
    dragAccelerationMps2.x,dragAccelerationMps2.y,dragAccelerationMps2.z];
  if(values.some(value=>!Number.isFinite(value))||!(gravitationalParameterM3S2>0)||
     (stagnationHeatFluxWm2!==null&&(!Number.isFinite(stagnationHeatFluxWm2)||stagnationHeatFluxWm2<0)))
    throw new RangeError("Atmospheric safety inputs must be finite and physically valid.");
  const warnings:FlightWarning[]=[];
  const elements=elementsFromState(state,gravitationalParameterM3S2);
  const orbitalWorkRate=state.velocityMps.x*dragAccelerationMps2.x+
    state.velocityMps.y*dragAccelerationMps2.y+state.velocityMps.z*dragAccelerationMps2.z;
  if(elements.conicType==="elliptic"&&elements.semiMajorAxisM!==null&&elements.semiMajorAxisM>0&&orbitalWorkRate<0){
    const semiMajorAxisRateMps=2*elements.semiMajorAxisM**2/gravitationalParameterM3S2*orbitalWorkRate;
    const periodS=2*Math.PI*Math.sqrt(elements.semiMajorAxisM**3/gravitationalParameterM3S2);
    warnings.push({code:"ORBITAL_DECAY",severity:"caution",message:
      "Atmospheric drag is removing orbital energy; instantaneous semi-major-axis decay is "+
      semiMajorAxisRateMps.toFixed(4)+" m/s (approximately "+(semiMajorAxisRateMps*periodS).toFixed(1)+" m per current orbital period)."});
  }
  if(stagnationHeatFluxWm2!==null&&stagnationHeatFluxWm2>0){
    warnings.push({code:"ATMOSPHERIC_HEATING_ACTIVE",severity:"information",message:
      "Calculated Sutton–Graves stagnation heating is "+(stagnationHeatFluxWm2/1e4).toFixed(2)+
      " W/cm²; this is an engineering estimate, not a TPS-limit or vehicle-safety assessment."});
  }
  return warnings;
}
