import test from "node:test";
import assert from "node:assert/strict";
import { usStandardAtmosphere, aerodynamicDragAcceleration, aerodynamicLiftAcceleration, suttonGravesStagnationHeatFluxWm2, airMeanFreePathM, spaceShuttleEntryCoefficients, geopotentialAltitudeFromGeometricAltitudeM } from "./earthAtmosphere.ts";

test("US Standard Atmosphere 1976 reproduces standard sea-level density",()=>{
 const sea=usStandardAtmosphere(0);
 assert.ok(sea);
 assert.ok(Math.abs(sea.densityKgM3-1.225)<0.002);
 assert.ok(Math.abs(sea.pressurePa-101325)<1);
});

test("US Standard Atmosphere 1976 reproduces the 60 km entry reference state",()=>{
 const at60=usStandardAtmosphere(59_439);
 assert.ok(at60);
 assert.ok(Math.abs(at60.temperatureK-247.021)<0.1);
 assert.ok(Math.abs(at60.pressurePa-21.958)<0.05);
 assert.ok(Math.abs(at60.densityKgM3-3.0967e-4)<1e-6);
});
test("atmospheric density decreases with altitude and USSA 1976 is not extrapolated above 220 km",()=>{
 const low=usStandardAtmosphere(0), high=usStandardAtmosphere(50_000);
 assert.ok(low&&high);
 assert.ok(high.densityKgM3<low.densityKgM3);
 assert.equal(usStandardAtmosphere(geopotentialAltitudeFromGeometricAltitudeM(220_001)),null);
});
test("aerodynamic drag opposes velocity relative to air",()=>{
 const drag=aerodynamicDragAcceleration({x:100,y:0,z:0},1.2,1.0,10,1000);
 assert.ok(drag.x<0);
 assert.ok(Math.abs(drag.y)<Number.EPSILON);
});

test("lift acts perpendicular to the airflow in the supplied lift direction",()=>{
 const lift=aerodynamicLiftAcceleration({x:100,y:0,z:0},{x:0,y:1,z:0},1.0,0.5,20,1000);
 assert.ok(lift.y>0);
 assert.equal(lift.x,0);
});
test("Sutton-Graves heating correlation is zero at zero speed and rises with speed",()=>{
 assert.equal(suttonGravesStagnationHeatFluxWm2(1.0,0,0.5),0);
 const slow=suttonGravesStagnationHeatFluxWm2(1.0,1000,0.5);
 const fast=suttonGravesStagnationHeatFluxWm2(1.0,2000,0.5);
 assert.ok(fast>slow*7.9);
});


test("mean free path and Knudsen number inputs remain finite in the standard atmosphere",()=>{
 const sea=usStandardAtmosphere(0);
 assert.ok(sea);
 const lambda=airMeanFreePathM(sea.temperatureK,sea.pressurePa);
 assert.ok(lambda>5e-8&&lambda<8e-8);
});

test("NASA Shuttle entry model supports free-molecular angles outside the continuum fit envelope",()=>{
 const coefficients=spaceShuttleEntryCoefficients(20,5,100);
 assert.ok(coefficients);
 assert.equal(coefficients.regime,"free-molecular");
 assert.ok(coefficients.dragCoefficient>0);
 assert.equal(spaceShuttleEntryCoefficients(20,20,0.1),null,
  "continuum contribution cannot be extrapolated outside 35–45 deg AoA");
});

test("NASA Shuttle entry model blends continuum and free-molecular coefficients in transition flow",()=>{
 const coefficients=spaceShuttleEntryCoefficients(40,20,0.1);
 assert.ok(coefficients);
 assert.equal(coefficients.regime,"transition");
 assert.ok(coefficients.dragCoefficient>0);
 assert.ok(coefficients.liftCoefficient>0);
 const expected=coefficients.axialCoefficient*Math.cos(40*Math.PI/180)+
  coefficients.normalCoefficient*Math.sin(40*Math.PI/180);
 assert.ok(Math.abs(coefficients.dragCoefficient-expected)<1e-12);
});


test("USSA 1976 upper-atmosphere table supports transition and free-molecular entry through 220 km",()=>{
 const at120=usStandardAtmosphere(geopotentialAltitudeFromGeometricAltitudeM(120_000));
 assert.ok(at120);
 assert.ok(Math.abs(at120.meanFreePathM-3.31)<0.01);
 assert.ok(Math.abs(at120.temperatureK-359.9)<1);
 assert.ok(Math.abs(at120.densityKgM3-2.222e-8)<2e-10);
 const transition=spaceShuttleEntryCoefficients(40,20,at120.meanFreePathM/12.058);
 assert.ok(transition);
 assert.equal(transition.regime,"transition");
 const at220=usStandardAtmosphere(geopotentialAltitudeFromGeometricAltitudeM(220_000));
 assert.ok(at220);
 assert.ok(Math.abs(at220.meanFreePathM-420)<1);
 const freeMolecular=spaceShuttleEntryCoefficients(20,5,at220.meanFreePathM/12.058);
 assert.ok(freeMolecular);
 assert.equal(freeMolecular.regime,"free-molecular");
 assert.equal(usStandardAtmosphere(geopotentialAltitudeFromGeometricAltitudeM(220_001)),null);
});
