# Hucha

PWA personal para llevar mis gastos desde el iPhone. Los datos se guardan solo en el dispositivo.
Incluye un chat con Claude que apunta gastos y ajusta el plan: necesita internet y una clave de API propia.
Los datos se pueden guardar en una copia de seguridad y restaurar desde Ajustes. La copia no lleva la clave.

## Pruébala

[![Ver el vídeo de presentación de Hucha](presentacion/hucha-portada.jpg)](https://albertopsg05-ux.github.io/Hucha/presentacion/hucha-presentacion.mp4)

- **[Vídeo de presentación](https://albertopsg05-ux.github.io/Hucha/presentacion/hucha-presentacion.mp4)**: todas las funciones, la versión sin Claude y cómo instalarla, en dos minutos y medio.
- **[Cómo se instala](https://albertopsg05-ux.github.io/Hucha/presentacion/hucha-instalacion.mp4)**: los pasos en iPhone y en Android, en minuto y medio.
- **[Entorno de pruebas](https://albertopsg05-ux.github.io/Hucha/demo/)**: la app con datos inventados, sin instalar nada.

## Versiones

Todas salen del mismo código y se publican juntas. Cada una guarda sus propios datos.

| Versión | Dirección | Diferencias |
|---|---|---|
| Completa | https://albertopsg05-ux.github.io/Hucha/ | Chat con Claude y combustible |
| Manual | https://albertopsg05-ux.github.io/Hucha/manual/ | Sin Claude |
| Sin coche | https://albertopsg05-ux.github.io/Hucha/sin-coche/ | Sin Claude ni repostajes |
| Demo | https://albertopsg05-ux.github.io/Hucha/demo/ | Datos inventados para probarlo todo. El chat solo tiene mensajes de ejemplo; en la versión completa se escribe libremente |

En `index.html`, lo que va entre `<!-- solo-claude -->` o `<!-- solo-coche -->` se quita en las versiones que no lo usan.
En JavaScript se pregunta a `js/edition.js`. `manual/`, `sin-coche/` y `demo/` se generan: no se tocan a mano.

## Tecnologías

HTML, Tailwind CSS (compilado con su CLI) y JavaScript sin frameworks.

## Puesta en marcha

1. Abre la carpeta en VS Code y sirve `index.html` con la extensión Live Server.
   Abrirlo con doble clic no funciona: los módulos de JavaScript necesitan un servidor.
   Después de cada cambio, recarga la página a mano (F5): la política de seguridad bloquea la recarga automática de Live Server.
2. Solo si vas a cambiar estilos: `npm install` y después `npm run css:watch`.
3. Para comprobar los cálculos: `npm test`.
4. Para actualizar el SDK de Anthropic: `npm update @anthropic-ai/sdk` y después `npm run vendor`.

## Publicar cambios

La app está en GitHub Pages, que publica la rama `main`.

1. Subir el número en `package.json` (`npm version X.Y.Z --no-git-tag-version`). Se ve al final de Ajustes.
2. `npm install` la primera vez y `npm run build` siempre: compila los estilos, copia el número de versión de `package.json` a `js/version.js`, genera `manual/`, `sin-coche/` y `demo/` y actualiza los `precache.js`.
3. `npm test`: avisa si falta el paso anterior.
4. Commit y push. Al abrir la app con internet, sale un aviso con el botón «Actualizar».

Nunca se suben copias de seguridad ni la clave de API.

## Estructura

- `index.html`: pantallas de la app.
- `css/input.css`: estilos que se editan. `css/styles.css` se genera, no se toca a mano.
- `js/data/`: guardar y leer los datos (IndexedDB), copia de seguridad y conceptos de serie.
- `js/logic/`: cálculos, sin tocar la pantalla. Son los que tienen pruebas.
- `js/claude/`: conversación con Claude, sus instrucciones, lo que puede hacer en la app y lo que cuesta cada respuesta.
- `js/vendor/`: SDK oficial de Anthropic (licencia Apache 2.0) en un solo archivo. Se genera desde `build/anthropic.js`, no se toca a mano.
- `js/views/`: un archivo por pantalla, más los formularios y las piezas comunes, como el calendario (`calendar.js`).
- `js/app.js` arranca la app, `js/router.js` cambia de pantalla y `js/format.js` da formato a los textos.
- `manifest.webmanifest`: nombre e iconos al instalarla. `sw.js`: uso sin conexión, con la lista de `precache.js` (se genera).
- `js/edition.js`: qué versión se está usando. `build/editions.js`: en qué se diferencian.
- `js/offline.js`: activa `sw.js`, solo en la web publicada (https), no con Live Server.
- `assets/icons/`: iconos de la app. El dibujo original está en `build/icon.svg`. El «maskable» lleva más margen, para los móviles que lo recortan en círculo.
- `assets/fonts/`: tipografía Archivo, con su licencia (OFL 1.1).
- `tests/`: pruebas de los cálculos, con cifras inventadas.
- `docs/`: decisiones e ideas.
