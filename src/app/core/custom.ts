import { Exercise } from './models';

export const customExercise = (name: string, muscle = 'Glúteos'): Exercise => ({
  id: `propio-${name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-')}`,
  name, muscle, equipment: 'Agregado por ustedes', unit: 'reps', step: 2.5, cues: [], avoid: '', custom: true
});
