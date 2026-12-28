# Decisiones

| Fecha | Decisión | Motivo |
|---|---|---|
| 22/12/2026 | PWA en GitHub Pages | Sin coste. El repositorio tiene que ser público, así que nunca lleva datos reales. |
| 22/12/2026 | Chat con Claude dentro de la app, con la clave de API de Alberto | No quiere copiar y pegar resúmenes. No hace falta servidor: la clave se guarda solo en su dispositivo, nunca en el código. |
| 22/12/2026 | La app recalcula sola el plan mensual | Funciona sin conexión y sin depender de Claude. |
| 22/12/2026 | El CSS compilado (`css/styles.css`) se guarda en el proyecto | GitHub Pages lo sirve tal cual, sin paso de compilación. |
| 22/12/2026 | Cuatro módulos: Cuenta, Meses, Presupuesto y Conceptos | Lo pidió Alberto. Ajustes se abre desde Cuenta. |
| 22/12/2026 | El combustible va aparte del presupuesto del mes | Se reserva dinero para los repostajes previstos, así no descuadra el mes en que toca. |
| 22/12/2026 | Los datos personales se escriben en Ajustes, no en el código | El repositorio será público. |
| 22/12/2026 | Modelo Claude Sonnet 5.6 | Buen equilibrio entre calidad y precio. Se cambia en `js/claude/conversation.js`. |
| 22/12/2026 | La API se reserva aparte, 1,50 € al mes por defecto | Es una estimación. Las compras de saldo se apuntan con el concepto Claude y gastan esa reserva. |
| 22/12/2026 | SDK oficial de Anthropic incluido en el proyecto | Gestiona reintentos, errores y herramientas. Se carga solo al usar el chat. |
| 22/12/2026 | Inicio con un resumen de cada apartado | Lo pidió Alberto. |
| 22/12/2026 | El crédito de la API se calcula en la app | Una clave normal no puede consultar el saldo. Se escribe el de la web y se resta el coste de cada respuesta, según los precios de `js/claude/pricing.js`. |
| 22/12/2026 | La copia de seguridad no lleva la clave ni el crédito | La clave no debe salir del dispositivo. Restaurar sustituye todos los datos, después de confirmarlo. |
| 22/12/2026 | Un solo color, azul, y dorado solo en los botones de acción | Con un color por apartado quedaba demasiado cargado. Alberto eligió esta combinación entre varias. Se cambian al principio de `css/input.css`. |
| 22/12/2026 | La app se sirve desde el dispositivo y se actualiza al cerrarla y volver a abrirla | Funciona sin conexión y nunca mezcla archivos de dos versiones. |
| 22/12/2026 | La lista de archivos sin conexión se genera con `npm run build` | Así no se olvida ningún archivo ni cambiar la versión. Una prueba lo comprueba. |
| 22/12/2026 | La app se llama Hucha | Corto y ligado a la meta de ahorro. Por dentro, la base de datos conserva el nombre `mis-cuentas` para no perder datos. |
| 22/12/2026 | Cada apartado cabe en una pantalla, sin arrastrarla | Lo pidió Alberto. El tamaño se ajusta al alto libre. Las listas iban por páginas hasta la 0.13.1. Solo se desplazan por dentro Presupuesto, si el móvil es pequeño, y la conversación con Claude. |
| 22/12/2026 | El rebote de la pantalla se quita con CSS, sin `preventDefault` | `preventDefault` también bloquearía el chat y Presupuesto, y escondería lo que no cupiera. |
| 22/12/2026 | «Añadir» tiene su propia barra encima del menú | Así no tapa nada. |
| 22/12/2026 | Calendario en Meses | Lo pidió Alberto. Al tocar un día se ven sus movimientos. |
| 22/12/2026 | El crédito de Claude que queda se ve solo en Cuenta | Lo pidió Alberto. El enlace para recargar sigue en la barra de abajo. Sin clave de API no se enseña ninguno de los dos. |
| 22/12/2026 | Tres versiones: completa, manual y sin coche | Lo pidió Alberto para sus amigos. Mismo repositorio y mismo código, así cada mejora llega a todas. Cada una tiene su dirección, sus datos y su caché. |
| 22/12/2026 | Una copia de seguridad sirve en cualquier versión | Al restaurarla, cada versión deja de apartar dinero para lo que no enseña. |
| 22/12/2026 | Más conceptos de serie, pensados para alguien de 19 años | Lo pidió Alberto. Si alguien ya había creado uno con el mismo nombre, se ofrece el suyo y no el de serie. |
| 22/12/2026 | Sueldo opcional, además de la paga | Lo pidió Alberto para quien trabaje. Cuenta en el plan igual que la paga: cada mes se da por cobrado al apuntar un ingreso con el concepto Sueldo (antes, Trabajo). |
| 22/12/2026 | Política de seguridad (CSP) en `index.html` | Lo pidió Alberto. Aunque alguien colara código, el navegador no lo ejecuta ni deja enviar datos fuera, salvo a la API de Claude en la versión completa. Por eso no se pueden usar `style="…"` ni scripts dentro del HTML, y Live Server no recarga la página solo. |
| 22/12/2026 | Las copias de seguridad se comprueban campo a campo | Una copia puede venir de otra persona. Se rechazan las que tengan datos imposibles o que bloquearían la app, y se descarta lo que no se conoce. |
| 22/12/2026 | La app no arranca dentro del marco de otra web | Evita que una página falsa la use por detrás para que se pulsen sus botones. |
| 22/12/2026 | Perfil con nombre, foto y resumen propio | Lo pidió Alberto. Se abre desde la foto de Inicio, donde estaba Ajustes. No hay cuentas ni lista de usuarios: cada persona ve solo lo suyo, en su dispositivo. |
| 22/12/2026 | La foto se guarda reducida a 256 píxeles | Ocupa poco, cabe en la copia de seguridad y pierde los datos ocultos de la original, como el lugar. |
| 22/12/2026 | Aspecto automático, claro u oscuro | Lo pidió Alberto. Los dos valores de cada color están juntos en `css/input.css`, con `light-dark()`. Necesita iOS 17.5 o posterior. |
| 22/12/2026 | Los gastos fijos se apuntan solos al abrir la app | Alberto dejó libre cómo organizarlos. Sin servidor nada puede ejecutarse con la app cerrada, así que al abrirla se apuntan todos los vencidos, cada uno con su fecha. Su dinero se aparta hasta la meta y no cuenta en el límite de gasto. |
| 22/12/2026 | El dinero pendiente no suma al saldo ni al presupuesto | Lo que te deben puede tardar o no llegar. Al pulsar «Ha llegado» se apunta como ingreso. |
| 22/12/2026 | Límite mensual, semanal o diario | Lo pidió Alberto. Los tres salen del presupuesto del mes: lo que queda se reparte entre los días que faltan. La semana va de lunes a domingo y se corta con el mes. |
| 22/12/2026 | Días en rojo solo con el límite diario | Lo decidió Alberto, y es la excepción a usar un solo color. El límite de cada día se recalcula sin los movimientos posteriores, con los ajustes actuales. |
| 22/12/2026 | En Meses se ven el mes actual y los 3 anteriores | Lo pidió Alberto. Los datos más antiguos no se borran, porque el saldo sale de sumar todos los movimientos. |
| 22/12/2026 | Aviso para guardar copia cada 15 días | Los datos solo están en el dispositivo. La fecha de la última copia no va dentro de la copia. |
| 22/12/2026 | Icono: tres pilas de monedas que crecen, con la última dorada | Lo eligió Alberto entre seis opciones. Usa los colores de la app y es el mismo en las tres versiones. |
| 22/12/2026 | Versión de demostración con datos inventados | La pidió Alberto para probar funciones y colores sin tocar datos reales. Tiene su propia base de datos y su propio aspecto. El chat es de ejemplo: no se conecta ni gasta crédito, y solo deja mandar unos mensajes ya escritos (lo pidió Alberto). |
| 22/12/2026 | Las listas de Meses y Conceptos salen enteras y se bajan con el dedo | Al probarla en el iPhone, Alberto prefirió bajar antes que pasar de página. El menú y «Añadir» siguen fijos abajo. |
| 22/12/2026 | La letra y los elementos se adaptan siempre al tamaño de la pantalla | Lo pidió Alberto. El tamaño base se calcula en `html` (`css/input.css`) y el resto va en rem, así que no se usan medidas en px. Los campos no bajan de 16px, porque el iPhone haría zoom al escribir. |
| 22/12/2026 | Importes y saldo de 10.000 € como máximo, y meta a 5 años como máximo | Lo pidió Alberto para evitar datos irreales. También se rechaza una meta inalcanzable aunque no se gaste nada. Los límites están en `js/logic/limits.js` y no afectan a las copias, para no perder las antiguas. |
| 22/12/2026 | Diseño nuevo: azul pizarra en todos los apartados y dorado para lo que debe resaltar | A Alberto la app le parecía poco cuidada y quería que recordara a un banco. Tarjetas sin bordes, un icono por concepto, el saldo como una tarjeta de banco y la meta dibujada con las monedas del logo. Sustituye a usar el dorado solo en los botones y a que Inicio quepa en una pantalla. |
| 22/12/2026 | El icono pasa a azul pizarra, con el mismo dibujo | Para que vaya a juego con el diseño nuevo antes de que nadie instale la app. |
| 27/12/2026 | Flecha para volver en Cuenta, Perfil y Ajustes, y «Ver cuenta» en el saldo de Inicio | Lo pidió Alberto al usar la app: no se notaba que el saldo abre Cuenta. Las demás tarjetas de Inicio que abren un apartado llevan una flechita. |
| 27/12/2026 | Icono y color a elegir en los gastos fijos, la paga y el sueldo | Lo pidió Alberto. Los colores solo cambian el icono, el resto de la app no gana colores. Los iconos son dibujos genéricos, sin logotipos de marcas. Lo guardado antes sigue con el icono de su concepto. |
| 28/12/2026 | En Meses se puede retroceder 12 meses, en lugar de 3 | Lo pidió Alberto, para comparar un año entero. Solo cambia lo que se enseña: ya se guardaban todos los movimientos. |
| 28/12/2026 | Un aviso ofrece la versión nueva con el botón «Actualizar» | Lo pidió Alberto. La versión nueva se descarga entera antes de avisar y solo entra al pulsar el botón o al cerrar la app, para no recargarla a mitad de un formulario. |
| 28/12/2026 | Los avisos se quitan deslizándolos hacia arriba | Lo pidió Alberto. El de versión nueva se queda hasta quitarlo o actualizar; los demás se van solos a los 5 segundos. |
| 28/12/2026 | La primera pantalla empieza por «¿Ya usabas Hucha?», para restaurar la copia | Lo aprobó Alberto. Antes estaba debajo del formulario y era fácil rellenarlo sin verlo. |
| 28/12/2026 | Se rechazan las copias con identificadores repetidos y una restauración que falla se cancela entera | Lo aprobó Alberto tras una auditoría de seguridad. Con un movimiento repetido, el saldo cambiaba al reabrir la app. |
| 28/12/2026 | Consejos para proteger la clave de API antes de pegarla | Lo aprobó Alberto. Sin servidor, la clave tiene que estar en el dispositivo: lo que se puede hacer es limitar el daño si alguien la consigue. |
| 28/12/2026 | Letra secundaria mayor y más clara, y textos del Presupuesto más cortos | Lo aprobó Alberto tras una auditoría de diseño. La letra del menú no crece, porque «Presupuesto» y «Conceptos» se juntarían. |
| 28/12/2026 | Meses explica qué significa el rojo | Lo aprobó Alberto. Solo sale si hay algún día por encima del límite. |
| 28/12/2026 | El chat empieza con sugerencias que rellenan el cuadro, sin enviarlas | Lo aprobó Alberto. Así se pueden cambiar antes y no gastan crédito por error. |
| 28/12/2026 | El número de versión se ve al final de Ajustes | Lo pidió Alberto, para saber si la app ya se ha actualizado. Sale de `package.json`, así que no hay que escribirlo dos veces. |
| 28/12/2026 | Si iOS corta la conexión con los datos, la app abre otra y repite el guardado | Lo aprobó Alberto tras la auditoría de ChatGPT. Es un fallo conocido de Safari: sin esto no se podía guardar nada hasta cerrar la app. |
| 28/12/2026 | Si el chat falla sin haber guardado nada, el mensaje vuelve al cuadro | Lo aprobó Alberto. Si ya había apuntado algo, no vuelve, para no repetirlo. |
| 28/12/2026 | El chat enseña la lista de datos que se envían a Anthropic y la copia avisa de que no va cifrada | Lo aprobó Alberto. No se cifra con contraseña porque, al olvidarla, se perdería la copia. |
| 28/12/2026 | Sin servidor propio ni cabeceras de seguridad HTTP | GitHub Pages no deja configurarlas y un servidor añade mantenimiento y posible coste. La política de contenido va en el HTML. |
| 28/12/2026 | Una sola app con opciones, en lugar de tres versiones | Lo pidió Alberto: quien empezó sin coche no podía añadirlo después. Se eligen al empezar y se cambian desde Perfil. |
| 28/12/2026 | `manual/` y `sin-coche/` siguen publicadas, con la misma app y sin redirigir | Los datos de cada app instalada van unidos a su dirección. Redirigir la abriría vacía. Quien ya la tenía conserva las opciones de su versión. |
| 28/12/2026 | Quitar una opción la oculta y deja de contarla, sin borrar nada | Así se puede volver a añadir. Los gastos fijos siguen desde el día en que se añaden: los meses de en medio no se apuntan. |
| 28/12/2026 | Sin Claude, la app corta ella misma la conexión con la API | Antes lo hacía la política de cada versión. Ahora se añade una segunda política al abrir la app y, para quitarla, hay que recargar. |
| 28/12/2026 | Los pagos con Apple Pay entran con un atajo del iPhone y «Importar» en Cuenta | Lo pidió Alberto. Apple no deja a una web leer Cartera, y un enlace desde Atajos se abriría en Safari, que guarda sus datos aparte. El atajo escribe cada pago en un archivo de texto y Hucha lo lee. Nada se guarda sin elegir concepto, y lo ya revisado no vuelve a salir. Los pagos en otra moneda no se importan. |
| 28/12/2026 | Un engranaje en Inicio y en Cuenta abre Ajustes | Lo pidió Alberto: hay que encontrarlo sin haber visto el manual. En Perfil sigue la fila «Ajustes y copia de seguridad», y la flecha vuelve a la pantalla desde la que se entró. |
| 28/12/2026 | Cuentas y tarjetas con su propio saldo, como una opción más | Lo pidió Alberto, para quien tiene varias cuentas o una prepago. Empieza quitada: quien no la añade ve la app igual. Las tarjetas de crédito que se cobran a fin de mes no entran. |
| 28/12/2026 | La meta y el presupuesto cuentan el total, y pasar dinero entre cuentas no es un gasto | Recargar una tarjeta solo mueve el dinero. El gasto cuenta una vez, al pagar con ella. |
| 28/12/2026 | La cuenta principal es lo que queda del total | Los datos guardados no se convierten: `startBalance` sigue siendo el total y los movimientos sin cuenta son de la principal. Al quitar una cuenta, su dinero vuelve a la principal y el total no cambia. |
| 28/12/2026 | Las copias con cuentas o tarjetas llevan la versión 2 | Una app sin actualizar las rechaza, en lugar de restaurarlas sin la tarjeta. Las copias anteriores siguen sirviendo. |
| 28/12/2026 | El vídeo de presentación acaba solo con el QR del entorno de pruebas | Lo pidió Alberto. Los pasos para instalar la app y su QR están en el vídeo de instalación. |
