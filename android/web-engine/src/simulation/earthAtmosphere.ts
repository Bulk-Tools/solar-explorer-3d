export interface AtmosphericState {
  readonly geopotentialAltitudeM: number;
  readonly temperatureK: number;
  readonly pressurePa: number;
  readonly densityKgM3: number;
}
interface Layer { readonly baseAltitudeM:number; readonly baseTemperatureK:number; readonly lapseRateKPerM:number; readonly basePressurePa:number; }
const G0=9.80665, R_AIR=287.05287;
const LAYERS:readonly Layer[]=[
 {baseAltitudeM:0,baseTemperatureK:288.15,lapseRateKPerM:-0.0065,basePressurePa:101325},
 {baseAltitudeM:11000,baseTemperatureK:216.65,lapseRateKPerM:0,basePressurePa:22632.06},
 {baseAltitudeM:20000,baseTemperatureK:216.65,lapseRateKPerM:0.001,basePressurePa:5474.889},
 {baseAltitudeM:32000,baseTemperatureK:228.65,lapseRateKPerM:0.0028,basePressurePa:868.0187},
 {baseAltitudeM:47000,baseTemperatureK:270.65,lapseRateKPerM:0,basePressurePa:110.9063},
 {baseAltitudeM:51000,baseTemperatureK:270.65,lapseRateKPerM:-0.0028,basePressurePa:66.93887},
 {baseAltitudeM:71000,baseTemperatureK:214.65,lapseRateKPerM:-0.002,basePressurePa:3.956420},
 {baseAltitudeM:84852,baseTemperatureK:186.946,lapseRateKPerM:0,basePressurePa:0.3734}
];

/**
 * US Standard Atmosphere 1976 tabulated lower-atmosphere layers, geopotential
 * altitude. Returns null outside 0–86 km: no extrapolated thermosphere model.
 */
export function usStandardAtmosphere(geopotentialAltitudeM:number):AtmosphericState|null {
  if(!Number.isFinite(geopotentialAltitudeM)||geopotentialAltitudeM<0||geopotentialAltitudeM>86000)return null;
  let layer=LAYERS[0];
  for(const candidate of LAYERS){if(candidate.baseAltitudeM<=geopotentialAltitudeM)layer=candidate;else break;}
  const dh=geopotentialAltitudeM-layer.baseAltitudeM, lapse=layer.lapseRateKPerM;
  const temperature=layer.baseTemperatureK+lapse*dh;
  const pressure=lapse===0
    ?layer.basePressurePa*Math.exp(-G0*dh/(R_AIR*layer.baseTemperatureK))
    :layer.basePressurePa*Math.pow(temperature/layer.baseTemperatureK,-G0/(lapse*R_AIR));
  return {geopotentialAltitudeM,temperatureK:temperature,pressurePa:pressure,densityKgM3:pressure/(R_AIR*temperature)};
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
