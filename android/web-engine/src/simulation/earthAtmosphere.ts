export interface AtmosphericState {
  readonly geopotentialAltitudeM: number;
  readonly geometricAltitudeM: number;
  readonly temperatureK: number;
  readonly pressurePa: number;
  readonly densityKgM3: number;
  readonly meanFreePathM: number;
  readonly speedOfSoundMps: number;
}
interface Layer { readonly baseAltitudeM:number; readonly baseTemperatureK:number; readonly lapseRateKPerM:number; readonly basePressurePa:number; }
const G0=9.80665, R_AIR=287.05287;
const USSA76_GEOPOTENTIAL_RADIUS_M=6_356_766;
const UNIVERSAL_GAS_CONSTANT=8.314462618;
const BOLTZMANN_CONSTANT=1.380649e-23;
const AVOGADRO_PER_KMOL=6.02214076e26;
/** Convert geometric altitude to the USSA 1976 geopotential altitude datum. */
export function geopotentialAltitudeFromGeometricAltitudeM(geometricAltitudeM:number):number {
  if(!Number.isFinite(geometricAltitudeM)||geometricAltitudeM<0)throw new RangeError("Geometric altitude must be finite and non-negative.");
  return USSA76_GEOPOTENTIAL_RADIUS_M*geometricAltitudeM/(USSA76_GEOPOTENTIAL_RADIUS_M+geometricAltitudeM);
}
/** NASA-TM-111566 Orbiter mean aerodynamic chord, used in Kn = lambda / L. */
export const SHUTTLE_MEAN_AERODYNAMIC_CHORD_M=12.058;
const LAYERS:readonly Layer[]=[
 {baseAltitudeM:0,baseTemperatureK:288.15,lapseRateKPerM:-0.0065,basePressurePa:101325},
 {baseAltitudeM:11000,baseTemperatureK:216.65,lapseRateKPerM:0,basePressurePa:22632.06},
 {baseAltitudeM:20000,baseTemperatureK:216.65,lapseRateKPerM:0.001,basePressurePa:5474.889},
 {baseAltitudeM:32000,baseTemperatureK:228.65,lapseRateKPerM:0.0028,basePressurePa:868.0187},
 {baseAltitudeM:47000,baseTemperatureK:270.65,lapseRateKPerM:0,basePressurePa:110.9063},
 {baseAltitudeM:51000,baseTemperatureK:270.65,lapseRateKPerM:-0.0028,basePressurePa:66.93887},
 {baseAltitudeM:71000,baseTemperatureK:214.65,lapseRateKPerM:-0.002,basePressurePa:3.956420},
 {baseAltitudeM:84852,baseTemperatureK:186.8673,lapseRateKPerM:0,basePressurePa:0.3734}
];

interface UpperAtmosphereAnchor {
 readonly geopotentialAltitudeM:number;
 readonly geometricAltitudeM:number;
 readonly numberDensityM3:number;
 readonly meanParticleSpeedMps:number;
 readonly meanFreePathM:number;
 readonly meanMolecularMassKgPerKmol:number;
}
/** NASA USSA 1976 Table II anchors, geometric altitudes 86–220 km. */
const UPPER_ATMOSPHERE:readonly UpperAtmosphereAnchor[]=[
 {geopotentialAltitudeM:84_852,geometricAltitudeM:86_000,numberDensityM3:1.447e20,meanParticleSpeedMps:369.7,meanFreePathM:1.17e-2,meanMolecularMassKgPerKmol:28.95},
 {geopotentialAltitudeM:88_744,geometricAltitudeM:90_000,numberDensityM3:7.116e19,meanParticleSpeedMps:369.9,meanFreePathM:2.37e-2,meanMolecularMassKgPerKmol:28.91},
 {geopotentialAltitudeM:98_451,geometricAltitudeM:100_000,numberDensityM3:1.189e19,meanParticleSpeedMps:381.4,meanFreePathM:1.42e-1,meanMolecularMassKgPerKmol:28.40},
 {geopotentialAltitudeM:108_129,geometricAltitudeM:110_000,numberDensityM3:2.144e18,meanParticleSpeedMps:431.7,meanFreePathM:7.88e-1,meanMolecularMassKgPerKmol:27.27},
 {geopotentialAltitudeM:117_777,geometricAltitudeM:120_000,numberDensityM3:5.107e17,meanParticleSpeedMps:539.3,meanFreePathM:3.31,meanMolecularMassKgPerKmol:26.20},
 {geopotentialAltitudeM:127_395,geometricAltitudeM:130_000,numberDensityM3:1.930e17,meanParticleSpeedMps:625.0,meanFreePathM:8.8,meanMolecularMassKgPerKmol:25.44},
 {geopotentialAltitudeM:136_983,geometricAltitudeM:140_000,numberDensityM3:9.322e16,meanParticleSpeedMps:691.9,meanFreePathM:18,meanMolecularMassKgPerKmol:24.75},
 {geopotentialAltitudeM:146_542,geometricAltitudeM:150_000,numberDensityM3:5.186e16,meanParticleSpeedMps:746.5,meanFreePathM:33,meanMolecularMassKgPerKmol:24.10},
 {geopotentialAltitudeM:156_072,geometricAltitudeM:160_000,numberDensityM3:3.162e16,meanParticleSpeedMps:792.2,meanFreePathM:53,meanMolecularMassKgPerKmol:23.49},
 {geopotentialAltitudeM:165_572,geometricAltitudeM:170_000,numberDensityM3:2.055e16,meanParticleSpeedMps:831.3,meanFreePathM:82,meanMolecularMassKgPerKmol:22.90},
 {geopotentialAltitudeM:175_043,geometricAltitudeM:180_000,numberDensityM3:1.400e16,meanParticleSpeedMps:865.3,meanFreePathM:120,meanMolecularMassKgPerKmol:22.34},
 {geopotentialAltitudeM:184_486,geometricAltitudeM:190_000,numberDensityM3:9.887e15,meanParticleSpeedMps:895.1,meanFreePathM:172,meanMolecularMassKgPerKmol:21.81},
 {geopotentialAltitudeM:193_899,geometricAltitudeM:200_000,numberDensityM3:7.182e15,meanParticleSpeedMps:921.6,meanFreePathM:240,meanMolecularMassKgPerKmol:21.30},
 {geopotentialAltitudeM:203_284,geometricAltitudeM:210_000,numberDensityM3:5.337e15,meanParticleSpeedMps:945.2,meanFreePathM:320,meanMolecularMassKgPerKmol:20.83},
 {geopotentialAltitudeM:212_641,geometricAltitudeM:220_000,numberDensityM3:4.040e15,meanParticleSpeedMps:966.5,meanFreePathM:420,meanMolecularMassKgPerKmol:20.37}
];
function interpolateLog(a:number,b:number,f:number):number{return Math.exp(Math.log(a)+(Math.log(b)-Math.log(a))*f);}

/**
 * US Standard Atmosphere 1976. Lower layers use the tabulated geopotential
 * model; 86–220 km uses Table II number density, mean particle speed,
 * mean free path and molecular mass with bounded interpolation. Null outside
 * the published 0–220 km range; no thermosphere extrapolation is performed.
 */
export function usStandardAtmosphere(geopotentialAltitudeM:number):AtmosphericState|null {
  if(!Number.isFinite(geopotentialAltitudeM)||geopotentialAltitudeM<0||geopotentialAltitudeM>212_641)return null;
  if(geopotentialAltitudeM>=84_852){
    let lower=UPPER_ATMOSPHERE[0],upper=UPPER_ATMOSPHERE[UPPER_ATMOSPHERE.length-1];
    for(let i=1;i<UPPER_ATMOSPHERE.length;i++){
      if(geopotentialAltitudeM<=UPPER_ATMOSPHERE[i].geopotentialAltitudeM){lower=UPPER_ATMOSPHERE[i-1];upper=UPPER_ATMOSPHERE[i];break;}
    }
    const fraction=(geopotentialAltitudeM-lower.geopotentialAltitudeM)/(upper.geopotentialAltitudeM-lower.geopotentialAltitudeM);
    const numberDensity=interpolateLog(lower.numberDensityM3,upper.numberDensityM3,fraction);
    const meanFreePath=interpolateLog(lower.meanFreePathM,upper.meanFreePathM,fraction);
    const particleSpeed=lower.meanParticleSpeedMps+(upper.meanParticleSpeedMps-lower.meanParticleSpeedMps)*fraction;
    const molecularMass=lower.meanMolecularMassKgPerKmol+(upper.meanMolecularMassKgPerKmol-lower.meanMolecularMassKgPerKmol)*fraction;
    const temperature=Math.PI*(molecularMass/1000)*particleSpeed*particleSpeed/(8*UNIVERSAL_GAS_CONSTANT);
    const pressure=numberDensity*BOLTZMANN_CONSTANT*temperature;
    const density=numberDensity*molecularMass/AVOGADRO_PER_KMOL;
    // Gamma transitions from diatomic-air to monatomic-gas limits as mean molecular mass falls.
    const gamma=1.4+(5/3-1.4)*(28.95-molecularMass)/(28.95-20.37);
    const specificGasConstant=UNIVERSAL_GAS_CONSTANT/(molecularMass/1000);
    const speedOfSound=Math.sqrt(gamma*specificGasConstant*temperature);
    const geometricAltitude=lower.geometricAltitudeM+(upper.geometricAltitudeM-lower.geometricAltitudeM)*fraction;
    return{geopotentialAltitudeM,geometricAltitudeM:geometricAltitude,temperatureK:temperature,pressurePa:pressure,
      densityKgM3:density,meanFreePathM:meanFreePath,speedOfSoundMps:speedOfSound};
  }
  let layer=LAYERS[0];
  for(const candidate of LAYERS){if(candidate.baseAltitudeM<=geopotentialAltitudeM)layer=candidate;else break;}
  const dh=geopotentialAltitudeM-layer.baseAltitudeM, lapse=layer.lapseRateKPerM;
  const temperature=layer.baseTemperatureK+lapse*dh;
  const pressure=lapse===0
    ?layer.basePressurePa*Math.exp(-G0*dh/(R_AIR*layer.baseTemperatureK))
    :layer.basePressurePa*Math.pow(temperature/layer.baseTemperatureK,-G0/(lapse*R_AIR));
  const density=pressure/(R_AIR*temperature);
  const geometricAltitude=USSA76_GEOPOTENTIAL_RADIUS_M*geopotentialAltitudeM/(USSA76_GEOPOTENTIAL_RADIUS_M-geopotentialAltitudeM);
  return{geopotentialAltitudeM,geometricAltitudeM:geometricAltitude,temperatureK:temperature,pressurePa:pressure,
    densityKgM3:density,meanFreePathM:airMeanFreePathM(temperature,pressure),
    speedOfSoundMps:Math.sqrt(1.4*R_AIR*temperature)};
}

/** Drag acceleration in an inertial frame; Cd and reference area are configuration inputs. */
export function aerodynamicDragAcceleration(
  velocityRelativeToAirMps:{readonly x:number;readonly y:number;readonly z:number},
  densityKgM3:number, dragCoefficient:number, referenceAreaM2:number, massKg:number
):{readonly x:number;readonly y:number;readonly z:number}{
  if(densityKgM3<0||dragCoefficient<0||referenceAreaM2<0||!(massKg>0))
    throw new RangeError("Atmospheric drag parameters are invalid.");
  const speed=Math.hypot(velocityRelativeToAirMps.x,velocityRelativeToAirMps.y,velocityRelativeToAirMps.z);
  if(speed===0||densityKgM3===0||dragCoefficient===0||referenceAreaM2===0)return{x:0,y:0,z:0};
  const factor=-0.5*densityKgM3*dragCoefficient*referenceAreaM2*speed/massKg;
  return{x:velocityRelativeToAirMps.x*factor,y:velocityRelativeToAirMps.y*factor,z:velocityRelativeToAirMps.z*factor};
}

/** Lift acceleration normal to the relative airflow; liftUp defines the chosen lift side. */
export function aerodynamicLiftAcceleration(
  velocityRelativeToAirMps:{readonly x:number;readonly y:number;readonly z:number},
  liftUp:{readonly x:number;readonly y:number;readonly z:number},
  densityKgM3:number,liftCoefficient:number,referenceAreaM2:number,massKg:number
):{readonly x:number;readonly y:number;readonly z:number}{
  if(densityKgM3<0||!Number.isFinite(liftCoefficient)||referenceAreaM2<0||!(massKg>0))
    throw new RangeError("Atmospheric lift parameters are invalid.");
  const speed=Math.hypot(velocityRelativeToAirMps.x,velocityRelativeToAirMps.y,velocityRelativeToAirMps.z);
  if(speed===0||densityKgM3===0||liftCoefficient===0||referenceAreaM2===0)return{x:0,y:0,z:0};
  const direction={x:velocityRelativeToAirMps.x/speed,y:velocityRelativeToAirMps.y/speed,z:velocityRelativeToAirMps.z/speed};
  const projection=direction.x*liftUp.x+direction.y*liftUp.y+direction.z*liftUp.z;
  const perpendicular={x:liftUp.x-projection*direction.x,y:liftUp.y-projection*direction.y,z:liftUp.z-projection*direction.z};
  const length=Math.hypot(perpendicular.x,perpendicular.y,perpendicular.z);
  if(length<1e-12)return{x:0,y:0,z:0};
  const magnitude=0.5*densityKgM3*speed*speed*liftCoefficient*referenceAreaM2/massKg;
  return{x:perpendicular.x/length*magnitude,y:perpendicular.y/length*magnitude,z:perpendicular.z/length*magnitude};
}

/**
 * Sutton–Graves stagnation-point convective heating correlation for Earth air.
 * k is the commonly used SI engineering coefficient; applicability depends on
 * gas model, nose radius and flow regime. This is a correlation, not TPS analysis.
 */
export function suttonGravesStagnationHeatFluxWm2(
  densityKgM3:number,velocityMps:number,noseRadiusM:number
):number{
  if(densityKgM3<0||velocityMps<0||!(noseRadiusM>0))
    throw new RangeError("Heating correlation inputs are outside their physical domain.");
  const earthAirCoefficient=1.7415e-4;
  return earthAirCoefficient*Math.sqrt(densityKgM3/noseRadiusM)*velocityMps*velocityMps*velocityMps;
}


/**
 * Shuttle Orbiter hypersonic-continuum axial force coefficient from NASA
 * TM-111566 equation (3). Valid only for 35–45 deg angle of attack.
 */
export function spaceShuttleEntryAxialDragCoefficient(angleOfAttackDeg:number):number|null {
  if(!Number.isFinite(angleOfAttackDeg)||angleOfAttackDeg<35||angleOfAttackDeg>45)return null;
  const a=angleOfAttackDeg;
  const coefficient=5.86689e-7*a*a*a-6.72027e-5*a*a+3.32044e-3*a-0.0086314;
  return coefficient>0?coefficient:null;
}

/**
 * Shuttle Orbiter hypersonic-continuum normal-force coefficient from NASA
 * TM-111566 equation (2), on the same 35–45 deg angle-of-attack envelope.
 */
export function spaceShuttleEntryNormalForceCoefficient(angleOfAttackDeg:number):number|null {
  if(!Number.isFinite(angleOfAttackDeg)||angleOfAttackDeg<35||angleOfAttackDeg>45)return null;
  const a=angleOfAttackDeg;
  const coefficient=-9.25704e-5*a*a+5.23808e-2*a-0.839782;
  return coefficient>0?coefficient:null;
}

/**
 * Flow-aligned drag coefficient from the axial and normal force projections:
 * Cd = Ca cos(alpha) + Cn sin(alpha). This includes the normal-force
 * contribution to drag; the perpendicular normal-force (lift) component is
 * not applied by the current point-mass flight integrator.
 */
export function spaceShuttleEntryDragCoefficient(angleOfAttackDeg:number):number|null {
  const axial=spaceShuttleEntryAxialDragCoefficient(angleOfAttackDeg);
  const normal=spaceShuttleEntryNormalForceCoefficient(angleOfAttackDeg);
  if(axial===null||normal===null)return null;
  const alphaRad=angleOfAttackDeg*Math.PI/180;
  return axial*Math.cos(alphaRad)+normal*Math.sin(alphaRad);
}

/** Mean free path from Sutherland viscosity and the kinetic-theory relation. */
export function airMeanFreePathM(temperatureK:number,pressurePa:number):number {
  if(!Number.isFinite(temperatureK)||temperatureK<=0||!Number.isFinite(pressurePa)||pressurePa<=0)
    throw new RangeError("Mean-free-path inputs must be finite and positive.");
  const viscosityPaS=1.716e-5*Math.pow(temperatureK/273.15,1.5)*(273.15+110.4)/(temperatureK+110.4);
  return viscosityPaS/pressurePa*Math.sqrt(Math.PI*R_AIR*temperatureK/2);
}

export interface ShuttleEntryCoefficients {
  readonly axialCoefficient:number;
  readonly normalCoefficient:number;
  readonly dragCoefficient:number;
  readonly liftCoefficient:number;
  readonly regime:"continuum"|"transition"|"free-molecular";
}

/**
 * NASA-TM-111566 three-regime Orbiter coefficient model. The continuum fits
 * require Mach 15–30 and alpha 35–45 deg; free-molecular fits require alpha
 * 0–60 deg. Transition blending uses the report's Knudsen-number functions.
 * Returns null whenever the required source fit is outside its stated domain.
 */
export function spaceShuttleEntryCoefficients(
  angleOfAttackDeg:number,mach:number,knudsenNumber:number
):ShuttleEntryCoefficients|null {
  if(!Number.isFinite(angleOfAttackDeg)||angleOfAttackDeg<0||angleOfAttackDeg>60||
     !Number.isFinite(mach)||mach<0||!Number.isFinite(knudsenNumber)||knudsenNumber<=0)return null;
  const alpha=angleOfAttackDeg,logKn=Math.log10(knudsenNumber);
  const freeNormal=-7.16528e-6*alpha**3+9.66197e-4*alpha**2+9.18422e-3*alpha+1.58739e-3;
  const freeAxial=-1.17117e-5*alpha**3+5.92205e-4*alpha**2+0.0164864*alpha+0.751105;
  const normalBlend=logKn<1.3849
    ?Math.sqrt(Math.exp(-0.29981*Math.pow(1.3849-logKn,1.7128))):1;
  const axialBlend=logKn<1.2042
    ?Math.exp(-0.2262*Math.pow(1.2042-logKn,1.8410)):1;
  let normal=freeNormal,axial=freeAxial;
  if(normalBlend<1||axialBlend<1){
    if(alpha<35||alpha>45||mach<15||mach>30)return null;
    const continuumNormal=-9.25704e-5*alpha**2+5.23808e-2*alpha-0.839782;
    const continuumAxial=5.86689e-7*alpha**3-6.72027e-5*alpha**2+3.32044e-3*alpha-0.0086314;
    normal=continuumNormal+(freeNormal-continuumNormal)*normalBlend;
    axial=continuumAxial+(freeAxial-continuumAxial)*axialBlend;
  }
  const radians=alpha*Math.PI/180;
  const drag=axial*Math.cos(radians)+normal*Math.sin(radians);
  const lift=normal*Math.cos(radians)-axial*Math.sin(radians);
  if(!Number.isFinite(drag)||!Number.isFinite(lift)||drag<0)return null;
  const regime=normalBlend>=0.99&&axialBlend>=0.99?"free-molecular":
    normalBlend<=0.01&&axialBlend<=0.01?"continuum":"transition";
  return{axialCoefficient:axial,normalCoefficient:normal,dragCoefficient:drag,liftCoefficient:lift,regime};
}
