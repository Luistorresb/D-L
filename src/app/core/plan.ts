import { Day, Rx, Station } from './models';

export const WEEKDAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

const rx = (ex: string, sets: number, min: number, max: number, kg = 0, rest = 60): Rx => ({ ex, sets, min, max, kg, rest });
const st = (id: string, mujer?: Rx, hombre?: Rx): Station => ({ id, mujer, hombre });

/**
 * Plan en pareja. Ella: tres días de pierna y glúteo para definir.
 * Él: los mismos básicos para conservar músculo, con más cardio para bajar de peso.
 */
export const defaultPlan = (): Day[] => [
  { title: 'Glúteo y pierna', focus: { mujer: 'Glúteo pesado', hombre: 'Pierna y cardio' }, stations: [
    st('l1', rx('hip-thrust', 4, 8, 12, 40, 90), rx('hip-thrust', 3, 10, 12, 40, 90)),
    st('l2', rx('sentadilla', 4, 8, 10, 30, 90), rx('sentadilla', 4, 10, 12, 40, 90)),
    st('l3', rx('prensa', 3, 10, 12, 60, 75), rx('prensa', 3, 12, 15, 80, 75)),
    st('l4', rx('abduccion', 4, 15, 20, 25, 45), rx('bicicleta', 1, 12, 12)),
    st('l5', rx('plancha', 3, 30, 40, 0, 40), rx('plancha', 3, 30, 40, 0, 40))
  ] },
  { title: 'Torso y abdomen', focus: { mujer: 'Torso y abdomen', hombre: 'Empuje y cardio' }, stations: [
    st('m1', rx('press-banca', 3, 10, 12, 20, 75), rx('press-banca', 4, 8, 10, 30, 90)),
    st('m2', rx('press-militar', 3, 10, 12, 10, 75), rx('press-militar', 3, 10, 12, 20, 75)),
    st('m3', rx('laterales', 3, 12, 15, 4, 45), rx('laterales', 3, 12, 15, 6, 45)),
    st('m4', rx('triceps', 3, 12, 15, 10, 45), rx('triceps', 3, 12, 15, 15, 45)),
    st('m5', rx('crunch-inverso', 4, 12, 15, 0, 40), rx('caminadora', 1, 15, 15))
  ] },
  { title: 'Femoral y glúteo', focus: { mujer: 'Femoral y glúteo', hombre: 'Femoral y cardio' }, stations: [
    st('x1', rx('rumano', 4, 8, 10, 30, 90), rx('rumano', 4, 10, 12, 40, 90)),
    st('x2', rx('curl-femoral', 4, 10, 12, 20, 60), rx('curl-femoral', 3, 12, 15, 25, 60)),
    st('x3', rx('zancadas', 3, 10, 12, 6, 60), rx('zancadas', 3, 10, 12, 8, 60)),
    st('x4', rx('patada', 4, 15, 20, 0, 40), rx('remo-maquina', 1, 10, 10)),
    st('x5', rx('elevacion-piernas', 3, 12, 15, 0, 40), rx('elevacion-piernas', 3, 10, 15, 0, 40))
  ] },
  { title: 'Descanso', focus: { mujer: 'Recuperar', hombre: 'Recuperar' }, stations: [] },
  { title: 'Espalda y hombros', focus: { mujer: 'Espalda y escaladora', hombre: 'Espalda y swings' }, stations: [
    st('v1', rx('jalon-pecho', 3, 10, 12, 25, 75), rx('jalon-pecho', 4, 8, 12, 35, 75)),
    st('v2', rx('remo-sentado', 3, 10, 12, 20, 75), rx('remo-sentado', 4, 10, 12, 30, 75)),
    st('v3', rx('face-pull', 3, 12, 15, 10, 45), rx('face-pull', 3, 12, 15, 12.5, 45)),
    st('v4', rx('curl-biceps', 3, 10, 12, 4, 45), rx('curl-biceps', 3, 10, 12, 8, 45)),
    st('v5', rx('escaladora', 1, 12, 12), rx('swing', 4, 12, 15, 12, 45))
  ] },
  { title: 'Pierna completa', focus: { mujer: 'Glúteo y marcación', hombre: 'Circuito de pierna' }, stations: [
    st('s1', rx('bulgara', 4, 8, 12, 6, 75), rx('bulgara', 3, 10, 12, 8, 75)),
    st('s2', rx('sumo', 4, 12, 15, 14, 60), rx('goblet', 4, 12, 15, 14, 60)),
    st('s3', rx('extension-pierna', 3, 12, 15, 20, 50), rx('extension-pierna', 3, 12, 15, 25, 50)),
    st('s4', rx('puente', 3, 12, 15, 0, 40), rx('escaladores', 4, 30, 30, 0, 30)),
    st('s5', rx('caminadora', 1, 15, 15), rx('caminadora', 1, 20, 20))
  ] },
  { title: 'Descanso', focus: { mujer: 'Recuperar', hombre: 'Recuperar' }, stations: [] }
];
