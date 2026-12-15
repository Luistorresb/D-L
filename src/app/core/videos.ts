/** Video de técnica sugerido para cada ejercicio (id de YouTube). Lo que el equipo elija en la app tiene prioridad. */
export const VIDEOS: Record<string, string> = {};

/** Saca el id de un enlace de YouTube: youtu.be/ID, watch?v=ID, shorts/ID, embed/ID o el id solo. */
export function youtubeId(text: string): string | null {
  const t = text.trim();
  if (/^[\w-]{11}$/.test(t)) return t;
  const m = t.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/);
  return m ? m[1] : null;
}
export const thumb = (id: string): string => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
export const embed = (id: string): string => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0&modestbranding=1`;
