# D&L – Entrena en equipo · Avance hasta el 16 de diciembre de 2026

- **App publicada:** https://luistorresb.github.io/D-L/
- **Repositorio:** github.com/luistorresb/D-L (rama `main`)
- **Último commit:** `b57df17`: la app se llama GymApp; contexto de equipo, no de pareja
- **Proyecto local:** `C:\Users\consusalud\Desktop\gymapp` (Angular 18)
- **Datos:** Supabase, tabla `gymduo_state`. Una cuenta compartida; cada celular elige "¿Quién eres?".

## ✅ Versión guardada: 16 de diciembre de 2026

Esta es la versión publicada hoy, guardada tal cual.

- **Commit:** `90aa858`
- **Marca en el historial:** `version-2026-12-16`. Solo está en este computador; no se ha subido a GitHub.
- **Copia del código:** `C:\Users\consusalud\Desktop\gymapp-version-2026-12-16.zip`
- **Archivo publicado:** `main-CU4MUZVY.js`

**Qué incluye:**
- Rutina unificada, estiramientos guiados, descanso con Alanita y combos.
- Mensajes en vivo, cocos y premios, logros, mapa del viaje (13 de enero de 2027), duelo y resumen semanal.
- Diseño futurista con modo claro y oscuro.
- Videos de técnica dentro de la app.
- Llama del equipo y Alanita interactivas.

**Cómo volver a esta versión si algo se daña:**

```
git checkout version-2026-12-16
npx ng deploy --base-href=/D-L/
```

Otra opción es descomprimir el .zip del Escritorio, ejecutar `npm install` y publicar desde ahí.

## Cambio a GymApp (commit b57df17, 16 de diciembre de 2026)
- La app ahora se llama **GymApp**.
- Todo el tono pasó de pareja a equipo. Salieron los mensajes románticos, besos, piropos, la carta de amor y "mi amor".
- Ahora los mensajes, retos, premios, castigos y logros son de equipo y amigos. Alanita es la mascota del equipo.
- Los corazones se cambiaron por estrellas. En la configuración del equipo dice "Integrante 1" e "Integrante 2".
- Para volver a la versión anterior, la de pareja, usar la marca `version-2026-12-16`.

## Cómo publicar

```
git add .
git commit -m "Describe aquí tu cambio"
git push
npx ng deploy --base-href=/D-L/
```
> Ejecutar el `deploy` en PowerShell. Git Bash cambia la ruta `/D-L/`.
> Después de publicar, cerrar y volver a abrir la app en los dos celulares.

---

## Lo que tiene la app

### Rutina
- **Los dos hacen los mismos ejercicios cada día**, cada uno con su carga según su meta:
  - **Daniela:** definir, con foco en glúteo y pierna.
  - **Luis:** bajar de peso.
- Se conservan las rutinas originales. Al final de cada día hay un **refuerzo**: más glúteo y abdomen para ella, más cardio para él.
- **Estiramiento guiado paso a paso** al inicio y al final de cada día. Son 8 pasos, cada uno con cuenta regresiva, muñequito animado y frase graciosa.
- Calentamiento en elíptica de 5 minutos para los dos.
- Para cada ejercicio hay una alternativa más llevadera, por si uno incomoda.

### Durante el entreno
- Cualquier ejercicio se puede marcar como hecho, con o sin cronómetro.
- Cada ejercicio se califica con **estrellas**.
- **Celebraciones** al terminar cada ejercicio, con mensajes que usan sus nombres. A la mitad y en la última hay mensajes especiales.
- **Alanita en el descanso:**
  - duerme con la cuenta regresiva y dice ocurrencias, y se despierta con un "¡Miau!" en los últimos 5 segundos;
  - en los últimos ejercicios aparecen mensajes como "Alanita te espera en casa".
- **Palabras animadas y combos** en cada serie ("¡Pum!", "¡Zas!", Combo ×3…).
- Botón "+30 s" de descanso.

### Juntos en vivo
- Todo se sincroniza entre los dos celulares a los pocos segundos.
- **Aviso** cuando el otro termina un ejercicio.
- **Mensajes en vivo** (botón 💌):
  - rosas, "Estás preciosa", "Eres lo más bello", "Te ves genial", hamburguesitas, besos, "Te amo"… y también mensajes propios;
  - al otro le aparecen a pantalla completa, con lluvia de emojis, sonido y vibración;
  - se responden con un toque y muestran "Visto ✓✓".
- **Reto en pareja** diferente cada día.

### Juego y motivación
- **Llama del equipo 🔥:**
  - crece con cada día de entreno en que cumplen los dos: Chispita → Fogata → Hoguera → Volcán;
  - se apaga si alguno no entrena un día que tocaba; los descansos no la apagan.
- **Cocos 🥥:**
  - se ganan 1 por serie, 10 por día completo, 5 por reto y 3 por día juntos;
  - se canjean por premios (película, helado, masaje, desayuno, hamburguesitas, cita sorpresa), y pueden agregar los suyos.
- **Alanita crece** con la llama: triste, contenta, con moño, con gafas y con corona.
- **Mapa del viaje ✈️:** el avión avanza de casa a San Andrés con cada día de entreno.
- **16 logros 🏅** con medalla y confeti al desbloquearlos.
- **Duelo de hoy** y **duelo semanal ⚔️**, con un castigo divertido para quien pierda.
- **Resumen de la semana 📊:** días, series, kilos y mejor marca de cada uno.
- **Sonidos** que se pueden apagar.

### Diseño (Neural Fluid UI)
- **Tema claro y oscuro**, cada uno con su propia identidad. Sigue el modo del celular y se cambia con el botón ☀️/🌙.
- Campo de luz rosa y azul animado de fondo. Las tarjetas tienen profundidad y lo que flota es de cristal.
- **Celular:** barra inferior flotante que se esconde al bajar, con el botón 💌 al lado.
- **Tableta:** barra centrada.
- **Computador:** riel lateral.
- Transiciones entre pantallas, botones con efecto de resorte, campos con halo y esqueleto de carga.

### Viaje a San Andrés
- **Fecha:** 13 de enero de 2027. Se puede cambiar.
- Postal animada con cuenta regresiva y mensajes coquetos. Aparece una vez al día.

### Videos de técnica (commit 90aa858)
- El botón de videos ya funciona.
- El video se ve dentro de la app: se pega un enlace de YouTube en el ejercicio y queda guardado para los dos.

### Llama y Alanita rediseñadas (commit 90aa858)
- La llama tiene anillos, un anillo de progreso, chispas y un camino de 5 niveles. Al tocarla salta, suelta chispas y hace combos.
- El color de la tarjeta cambia según el nivel.
- Avatares de los dos unidos por una línea de energía.
- Al tocar a Alanita maúlla, salta, suelta corazones y dice frases. Tiene medidor de ánimo y cuenta los mimos.
- Duelo cara a cara con VS y corona para quien va ganando.

---

## Estado de las pruebas
- 17 pruebas automáticas pasan.
- Simulación con dos celulares: misma rutina en ambos, mensajes en menos de 1 segundo, retos, premios, logros y pantallas pequeñas, todo sin errores.
- **Pendiente:** probar el guardado con la cuenta real de Supabase en sus celulares.

## Ideas para después
- Notificaciones aunque la app esté cerrada.
- Fotos de progreso antes y después del viaje.
- Calendario de la llama, con los días cumplidos.

## Plan de hipertrofia 6 días + descanso elegible (2026-12-17)
- Commit dfd6fc1, publicado (main-R3QW57HQ.js).
- 6 sesiones PPL×2: Empuje A · Pecho, Tracción A · Espalda ancha, Pierna A · Cuádriceps, Empuje B · Hombros, Tracción B · Espalda gruesa, Pierna B · Femoral y glúteo.
- En Semana se elige el día de descanso (Lun–Dom); las sesiones se reacomodan en el mismo orden.
- Caminata extra de Luis (20 min) tras Empuje A, Tracción A y Empuje B.
- 22 ejercicios nuevos; 20 sin foto (muestran inicial + músculo). Pesos iniciales estimados.
- El plan anterior se reemplaza automáticamente; el historial se conserva.
- Punto de restauración anterior sigue disponible: tag version-2026-12-16.
