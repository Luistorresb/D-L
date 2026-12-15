import { STRETCHES } from './stretch';
import { Exercise, Unit } from './models';

const ex = (id: string, name: string, muscle: string, equipment: string, step: number, cues: string[], avoid: string, unit: Unit = 'reps'): Exercise =>
  ({ id, name, muscle, equipment, unit, step, cues, avoid });

export const MUSCLES = ['Glúteos', 'Cuádriceps', 'Femorales', 'Pantorrillas', 'Espalda', 'Pecho', 'Hombros', 'Brazos', 'Abdomen', 'Cardio'];

/** Alternativa más cómoda de cada ejercicio. */
const EASIER: Record<string, string> = {
  sentadilla: 'prensa', prensa: 'extension-pierna', 'hip-thrust': 'jalon-cadera', bulgara: 'goblet', zancadas: 'goblet', rumano: 'jalon-cadera', patada: 'patada-suelo',
  'press-banca': 'flexiones', 'remo-barra': 'remo-sentado', plancha: 'crunch-inverso', 'elevacion-piernas': 'crunch-inverso', escaladora: 'eliptica', caminadora: 'bicicleta', eliptica: 'bicicleta'
};

/** Cada ejercicio tiene dos fotos en public/exercises: `<id>-0.webp` (inicio) y `<id>-1.webp` (final). */
export const LIBRARY: Exercise[] = [
  ex('hip-thrust', 'Hip thrust', 'Glúteos', 'Barra y banco', 5, ['Apoya la espalda alta en el banco y los pies al ancho de la cadera.', 'Sube empujando con los talones hasta alinear rodilla, cadera y hombro.', 'Aprieta el glúteo un segundo arriba y baja controlando.'], 'Arquear la espalda baja para subir más.'),
  ex('abduccion', 'Abducción de cadera', 'Glúteos', 'Máquina', 2.5, ['Siéntate con la espalda apoyada y las rodillas contra las almohadillas.', 'Abre las piernas despacio hasta el máximo cómodo.', 'Aguanta un segundo abierto y vuelve sin soltar el peso.'], 'Usar impulso y dejar que el peso choque al volver.'),
  ex('patada', 'Patada de glúteo', 'Glúteos', 'Polea baja con tobillera', 1, ['Sujétate del soporte e inclina un poco el tronco.', 'Lleva la pierna atrás apretando el glúteo, sin prisa.', 'Vuelve frenando el peso. Completa una pierna y cambia.'], 'Arquear la espalda para subir más la pierna.'),
  ex('patada-suelo', 'Patada en colchoneta', 'Glúteos', 'Colchoneta', 0, ['En cuatro apoyos, manos bajo los hombros.', 'Lleva el talón hacia el techo con la rodilla casi recta.', 'Termina una pierna y cambia a la otra.'], 'Girar la cadera para subir más la pierna.'),
  ex('puente', 'Puente a una pierna', 'Glúteos', 'Colchoneta', 0, ['Boca arriba, un pie apoyado y la otra pierna en alto.', 'Sube la cadera empujando con el talón apoyado.', 'Haz todas las repeticiones de un lado y cambia.'], 'Dejar caer un lado de la cadera.'),
  ex('jalon-cadera', 'Jalón de cadera en polea', 'Glúteos', 'Polea baja', 2.5, ['De espaldas a la polea, toma la cuerda entre las piernas.', 'Lleva la cadera atrás con la espalda recta.', 'Extiende la cadera apretando el glúteo.'], 'Tirar de la cuerda con los brazos.'),
  ex('sumo', 'Sentadilla sumo', 'Glúteos', 'Mancuerna', 2, ['Pies más abiertos que los hombros y puntas hacia afuera.', 'Baja recto con el pecho arriba.', 'Empuja el piso y aprieta el glúteo al subir.'], 'Dejar que las rodillas se cierren hacia adentro.'),
  ex('cajon', 'Subida al banco', 'Glúteos', 'Mancuernas y banco', 2, ['Apoya el pie completo sobre el banco.', 'Sube con la fuerza de la pierna de arriba.', 'Baja despacio y completa un lado antes de cambiar.'], 'Impulsarte con el pie que está en el piso.'),
  ex('sentadilla', 'Sentadilla con barra', 'Cuádriceps', 'Barra', 2.5, ['Barra sobre la espalda alta y abdomen firme.', 'Baja llevando la cadera atrás y las rodillas hacia afuera.', 'Sube empujando con todo el pie.'], 'Levantar los talones o redondear la espalda.'),
  ex('goblet', 'Sentadilla goblet', 'Cuádriceps', 'Pesa rusa o mancuerna', 2, ['Sostén el peso pegado al pecho.', 'Baja entre las piernas con la espalda recta.', 'Sube sin bloquear las rodillas de golpe.'], 'Inclinar el tronco hacia adelante.'),
  ex('prensa', 'Prensa inclinada', 'Cuádriceps', 'Máquina', 5, ['Espalda y cadera pegadas al respaldo.', 'Baja hasta unos 90° en las rodillas.', 'Empuja sin bloquear las rodillas. Pies más altos: más glúteo.'], 'Despegar la cadera del asiento al bajar.'),
  ex('extension-pierna', 'Extensión de piernas', 'Cuádriceps', 'Máquina', 2.5, ['Alinea la rodilla con el eje de la máquina.', 'Extiende hasta arriba y aguanta un segundo.', 'Baja en tres segundos.'], 'Levantar la cadera del asiento.'),
  ex('bulgara', 'Sentadilla búlgara', 'Cuádriceps', 'Mancuernas y banco', 2, ['Apoya el empeine del pie de atrás en un banco.', 'Baja recto hasta acercar la rodilla de atrás al piso.', 'Completa un lado y cambia. Sin banco, con el pie en el piso, es más fácil.'], 'Poner los pies en la misma línea y perder el equilibrio.'),
  ex('zancadas', 'Zancadas con mancuernas', 'Cuádriceps', 'Mancuernas', 2, ['Da un paso largo con el pecho arriba.', 'Baja hasta que ambas rodillas queden cerca de 90°.', 'Empuja con el talón de adelante para volver.'], 'Dar el paso muy corto y cargar la rodilla.'),
  ex('rumano', 'Peso muerto rumano', 'Femorales', 'Barra', 2.5, ['Rodillas apenas flexionadas y barra pegada a las piernas.', 'Lleva la cadera atrás hasta sentir el estiramiento.', 'Sube empujando la cadera hacia adelante.'], 'Redondear la espalda o convertirlo en sentadilla.'),
  ex('curl-femoral', 'Curl femoral', 'Femorales', 'Máquina', 2.5, ['Boca abajo, con el rodillo justo sobre los talones.', 'Lleva los talones hacia el glúteo.', 'Baja lento hasta casi estirar.'], 'Despegar la cadera del banco.'),
  ex('swing', 'Swing con pesa rusa', 'Femorales', 'Pesa rusa', 2, ['Lleva la cadera atrás con la espalda recta.', 'Empuja la cadera adelante con fuerza.', 'La pesa sube sola hasta el pecho. Cambia de brazo a la mitad.'], 'Subir la pesa con los hombros.'),
  ex('pantorrilla', 'Elevación de pantorrillas', 'Pantorrillas', 'Máquina', 2.5, ['Apoya la punta del pie y deja caer el talón.', 'Sube lo más alto posible.', 'Aguanta un segundo arriba.'], 'Rebotar abajo.'),
  ex('jalon-pecho', 'Jalón al pecho', 'Espalda', 'Polea alta', 2.5, ['Agarre más ancho que los hombros y pecho arriba.', 'Lleva los codos hacia las costillas.', 'Sube controlando hasta estirar los brazos.'], 'Balancear el cuerpo para bajar la barra.'),
  ex('remo-sentado', 'Remo sentado', 'Espalda', 'Polea baja', 2.5, ['Espalda recta y rodillas un poco flexionadas.', 'Lleva el agarre al abdomen juntando las escápulas.', 'Estira los brazos sin encorvarte.'], 'Echar el tronco hacia atrás para tirar.'),
  ex('remo-barra', 'Remo con barra', 'Espalda', 'Barra', 2.5, ['Inclina el tronco con la espalda recta.', 'Lleva la barra hacia el ombligo.', 'Baja despacio sin soltar la postura.'], 'Enderezarte en cada repetición.'),
  ex('press-banca', 'Press de banca', 'Pecho', 'Barra y banco', 2.5, ['Pies firmes y escápulas juntas.', 'Baja la barra a la mitad del pecho.', 'Empuja recto. Háganse de apoyo mutuo.'], 'Rebotar la barra en el pecho.'),
  ex('flexiones', 'Flexiones', 'Pecho', 'Peso corporal', 0, ['Manos algo más abiertas que los hombros.', 'Cuerpo en línea recta de la cabeza a los pies.', 'Baja el pecho cerca del piso. Apoya rodillas si hace falta.'], 'Dejar caer la cadera.'),
  ex('press-militar', 'Press militar', 'Hombros', 'Barra', 2.5, ['Barra a la altura de la clavícula, abdomen y glúteo firmes.', 'Empuja hasta estirar los brazos sobre la cabeza.', 'Baja controlando hasta la clavícula.'], 'Arquear la espalda baja.'),
  ex('laterales', 'Elevaciones laterales', 'Hombros', 'Mancuernas', 1, ['Codos apenas flexionados.', 'Sube los brazos hasta la altura del hombro.', 'Baja en tres segundos.'], 'Encoger los hombros o balancearte.'),
  ex('face-pull', 'Face pull', 'Hombros', 'Polea con cuerda', 2.5, ['Polea a la altura de la cara.', 'Tira hacia la frente abriendo los codos.', 'Junta las escápulas un segundo.'], 'Usar demasiado peso y tirar con la espalda baja.'),
  ex('triceps', 'Extensión de tríceps', 'Brazos', 'Polea con cuerda', 2.5, ['Codos pegados al cuerpo.', 'Estira los brazos y separa la cuerda abajo.', 'Sube solo hasta 90°.'], 'Mover los codos hacia adelante.'),
  ex('curl-biceps', 'Curl de bíceps', 'Brazos', 'Mancuernas', 1, ['Codos quietos al lado del cuerpo.', 'Sube girando las palmas hacia arriba.', 'Baja despacio hasta estirar.'], 'Balancear el tronco.'),
  ex('plancha', 'Plancha', 'Abdomen', 'Colchoneta', 0, ['Codos bajo los hombros.', 'Aprieta abdomen y glúteo.', 'Respira normal y mantén la línea recta.'], 'Subir o dejar caer la cadera.', 'seg'),
  ex('crunch-polea', 'Crunch en polea', 'Abdomen', 'Polea alta', 2.5, ['De rodillas, con la cuerda a los lados de la cabeza.', 'Enrolla el tronco llevando los codos a los muslos.', 'Sube despacio.'], 'Bajar con la cadera en lugar del abdomen.'),
  ex('elevacion-piernas', 'Elevación de piernas', 'Abdomen', 'Banco', 0, ['Espalda baja pegada al banco.', 'Sube las piernas casi rectas hasta 90°.', 'Baja sin que se despegue la espalda.'], 'Arquear la espalda al bajar.'),
  ex('crunch-inverso', 'Crunch inverso', 'Abdomen', 'Colchoneta', 0, ['Boca arriba con las rodillas flexionadas.', 'Lleva las rodillas al pecho y despega la cadera.', 'Baja lento.'], 'Tomar impulso con las piernas.'),
  ex('giro-ruso', 'Giro ruso', 'Abdomen', 'Disco', 1, ['Sentado, tronco un poco atrás.', 'Gira los hombros de lado a lado.', 'Cada lado cuenta como una repetición.'], 'Mover solo los brazos.'),
  ex('escaladores', 'Escaladores', 'Cardio', 'Peso corporal', 0, ['Posición de flexión con el abdomen firme.', 'Lleva las rodillas al pecho alternando.', 'Mantén un ritmo que puedas sostener.'], 'Levantar la cadera.', 'seg'),
  ex('cuerda', 'Salto de cuerda', 'Cardio', 'Cuerda', 0, ['Saltos bajos, apenas despegando del piso.', 'Gira la cuerda con las muñecas.', 'Cae suave con la punta del pie.'], 'Saltar muy alto.', 'seg'),
  ex('caminadora', 'Caminata inclinada', 'Cardio', 'Caminadora', 0, ['Inclinación entre 6 y 12 %.', 'Ritmo en el que puedas hablar con frases cortas.', 'Camina con los brazos sueltos.'], 'Colgarte de las barandas.', 'min'),
  ex('bicicleta', 'Bicicleta', 'Cardio', 'Bicicleta estática', 0, ['Ajusta el sillín a la altura de la cadera.', 'Alterna un minuto fuerte y uno suave.', 'Pedalea sin balancear la cadera.'], 'Poner tanta resistencia que duela la rodilla.', 'min'),
  ex('remo-maquina', 'Remo en máquina', 'Cardio', 'Ergómetro', 0, ['Empuja primero con las piernas.', 'Luego inclina el tronco y tira al abdomen.', 'Vuelve en orden inverso.'], 'Tirar solo con los brazos.', 'min'),
  ex('escaladora', 'Escaladora', 'Cardio', 'Máquina', 0, ['Apoya el pie completo en cada escalón.', 'Empuja con el talón para activar el glúteo.', 'Mantén la espalda recta.'], 'Apoyar el peso en las manos.', 'min'),
  ex('eliptica', 'Elíptica', 'Cardio', 'Máquina', 0, ['Espalda recta y mirada al frente.', 'Empuja y tira también con los brazos.', 'Sube la resistencia antes que la velocidad.'], 'Encorvarte sobre la máquina.', 'min')
].map((e): Exercise => ({ ...e, easier: EASIER[e.id] })).concat(STRETCHES);
