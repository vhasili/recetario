# Recetario da Casa

App web para guardar las recetas de la familia. Se instala en el móvil como una app normal (Android e iPhone), funciona sin conexión y puede guardar todo en una carpeta de Dropbox.

## 1. Publicarla gratis en GitHub Pages

1. Entra en https://github.com (crea una cuenta si no tienes).
2. **New repository** → nombre: `recetario` → **Public** → **Create repository**.
3. **uploading an existing file** → arrastra **todos los archivos de esta carpeta** → **Commit changes**.
4. **Settings → Pages** → *Branch*: `main` y `/ (root)` → **Save**.
5. En un par de minutos estará en `https://TU-USUARIO.github.io/recetario/`.

## 2. Guardar las recetas en Dropbox (recomendado)

Así las recetas no dependen del navegador, y toda la familia trabaja sobre el mismo archivo. Solo lo hace una persona, una vez:

1. Entra en https://www.dropbox.com/developers/apps → **Create app**.
   - *Choose an API*: **Scoped access**.
   - *Type of access*: **Full Dropbox** (hace falta para poder usar una carpeta compartida).
   - *Name*: un nombre único, por ejemplo `Recetario-TuApellido`.
2. Pestaña **Permissions**: marca `files.metadata.read`, `files.content.read` y `files.content.write` → **Submit**.
3. Pestaña **Settings**:
   - *Redirect URIs*: añade exactamente la dirección de tu app, por ejemplo `https://TU-USUARIO.github.io/recetario/` → **Add**. Para no equivocarte, cópiala desde la app: ⚙ Ajustes → Guardar en Dropbox → **¿Dropbox dice «Invalid redirect_uri»?** → **Copiar dirección**.
   - Si al conectar Dropbox dice **«Invalid redirect_uri»**, es que esa dirección no coincide letra a letra. Lo más habitual es que falte la barra `/` final, que el repositorio tenga otro nombre (o mayúsculas distintas) o que se haya escrito `http` en vez de `https`. Copia la dirección desde la app y añádela.
   - *Allow public clients (Implicit Grant & PKCE)*: **Allow**.
   - *Development users*: pulsa **Enable additional users** para que la familia pueda conectarse.
   - Copia la **App key**.
4. Pon la App key en la app, de una de estas dos formas:
   - **Para toda la familia (mejor):** en GitHub abre `index.html`, pulsa el lápiz ✏️, busca `window.RECETARIO_DROPBOX_KEY = "";`, pega la clave entre las comillas y guarda (**Commit changes**).
   - **Solo en tu móvil:** pégala en ⚙ Ajustes → Guardar en Dropbox.
5. En la app: ⚙ Ajustes → **Guardar en Dropbox** → carpeta (por ejemplo `/Recetario`) → **Conectar con Dropbox** → acepta los permisos.

La app crea `recetario.json` en esa carpeta (y las fotos en `fotos/`). Sin conexión sigue funcionando y sube los cambios al volver la red.

**Cuándo se sincroniza:**

- **Al guardar algo**, lo sube unos segundos después.
- **Al salir de la app** (cambiar de app, apagar la pantalla o cerrarla), sube en ese momento lo que tenga pendiente. Así, una receta añadida en el móvil llega aunque cierres la app enseguida.
- **Al volver a la app** o a la ventana del navegador, mira si otro dispositivo ha cambiado algo.
- **Con la app abierta**, lo comprueba cada 30 segundos. Solo descarga el archivo si ha cambiado, así que apenas gasta datos.

**Actualizar a mano:** debajo del título «Recetario da Casa» hay un botón **↻ Actualizar** que indica cuándo se actualizó por última vez (por ejemplo «Actualizar · hace 5 min»). Al tocarlo, la app vuelve a leer la carpeta (o Dropbox) en ese momento:
- descarga las recetas y fotos que hayan añadido los demás;
- sube lo que tengas pendiente;
- al terminar avisa de lo que ha llegado, por ejemplo «Actualizado: 1 receta nueva y 1 foto nueva», o «Todo al día» si no había nada.

Con una carpeta del móvil, si la app ha perdido el permiso, al tocarlo lo vuelve a pedir. El mismo botón está en ⚙ Ajustes como **Actualizar ahora**.

Si alguien ve un aviso de error en lugar de «Actualizar», que toque el botón para reintentar o mire el motivo en ⚙ Ajustes.

**Compartir con la familia:** en Dropbox, comparte la carpeta `Recetario` con su correo. Cada uno la acepta, instala la app, entra en Ajustes y conecta su propio Dropbox con la misma carpeta. **Todos tienen que escribir exactamente el mismo nombre de carpeta.** Si en el Dropbox de alguien la carpeta compartida aparece con otro nombre, por ejemplo `/Recetario (1)`, tiene que escribir ese nombre, porque si no cada uno usará un archivo distinto y no verá las recetas de los demás. Si dos personas cambian cosas a la vez, se juntan: gana el cambio más reciente de cada receta y se suman las notas de todos. Lo que se borra en un móvil se borra en los demás.

**iPhone:** haz la conexión desde la app ya instalada en la pantalla de inicio, no desde Safari (en iPhone tienen almacenamientos separados).

## 2 bis. O guardar en una carpeta del móvil (solo Android con Chrome)

Sin Dropbox: en ⚙ Ajustes → **Elegir carpeta**, elige o crea una carpeta (por ejemplo `Documentos/Recetario`). La app guarda ahí `recetario.json` y las fotos en `fotos/`.

- Si esa carpeta la sincroniza otra app (por ejemplo Autosync para Google Drive, FolderSync o la app de OneDrive), las recetas quedan también en la nube y otros móviles pueden usar la misma carpeta. Ten en cuenta que esa otra app puede tardar un rato en subir y bajar el archivo, y eso la app del recetario no lo puede acelerar.
- Android a veces pide confirmar de nuevo el permiso al abrir la app: en ⚙ Ajustes aparecerá **Dar acceso a la carpeta**.
- En iPhone no es posible: Safari no deja a ninguna web usar carpetas del móvil. En iPhone, usa Dropbox.

## 2 ter. O guardar en Infomaniak kDrive (Suiza)

En vez de Dropbox. La app habla con tu servicio de Render (`servicio/render.js`, ver `INSTALAR-EXTRACTOR.md`) y este guarda `recetario.json` y las fotos en la carpeta **Recetario** de la parte privada de tu kDrive. Cada móvil solo necesita la dirección del servicio y una contraseña de la familia.

1. **En Infomaniak** (https://manager.infomaniak.com → Desarrollador → Tokens API) crea un **token** con el permiso **drive**. Es una clave secreta: no la subas a GitHub ni la mandes a nadie.
2. Abre tu kDrive en el navegador y copia la dirección de la página: dentro va su número (`…/drive/123456/…`).
3. **En Render**, en tu servicio → **Environment**, añade:
   - `KDRIVE_TOKEN`: el token.
   - `KDRIVE_ID`: el número, o la dirección entera que has copiado.
   - `FAMILIA`: una contraseña inventada, de 10 letras o más.
4. **En cada móvil**: ⚙ Ajustes → **Guardar en Infomaniak kDrive** → dirección del servicio y contraseña → **Conectar con kDrive**.

Las recetas que ya tiene el móvil se copian a kDrive al conectar. Toda la familia tiene que cambiar: quien siga en Dropbox no verá lo nuevo. Los archivos de Dropbox no se borran.

## 3. Instalarla en el móvil

- **Android (Chrome):** abre en Chrome la dirección `https://TU-USUARIO.github.io/recetario/` → menú ⋮ → **Añadir a pantalla de inicio** → elige **Instalar** (no «Crear acceso directo»). En algunas versiones aparece directamente **Instalar aplicación**, o un aviso abajo para instalarla. Una vez instalada, desde Instagram, TikTok o Chrome podrás pulsar **Compartir → Recetario**.
- **No aparece la opción de instalar** si abres el `index.html` desde el móvil (archivos, WhatsApp, Drive), desde la página del repositorio en github.com o desde el navegador integrado de otra app. Tiene que ser la dirección `github.io` abierta en Chrome.
- **iPhone (Safari):** botón **Compartir** → **Añadir a pantalla de inicio**.

## 4. La IA (opcional)

Sin IA, «Añadir receta» copia el texto con un prompt preparado: lo pegas en ChatGPT o Gemini y traes el JSON con **Importar JSON**.

Con IA, en ⚙ Ajustes elige **Gemini** (uso gratuito; clave en https://aistudio.google.com/apikey con tu Gmail), **ChatGPT** o **Claude** (de pago, aparte de las suscripciones). La clave se guarda solo en ese móvil.

## 4 bis. Recetas desde Instagram con solo el enlace

Con la IA puesta y el servicio que lee Instagram instalado, la receta se crea sola: ingredientes, pasos, una foto de cada paso, la portada y los primeros comentarios. Se guarda en **Por probar**, en el repositorio común, y desde ahí cada persona puede hacer su versión.

- **Android:** en Instagram, **Compartir → Recetario**.
- **iPhone:** en Instagram, **Compartir → Copiar enlace**; en Recetario, **+**, pega el enlace y pulsa **Ordenar con IA**.
- **Cualquier otro vídeo** (TikTok, WhatsApp, grabado por ti): **+** → **O un vídeo del móvil**. No necesita el servicio.
- **Atajo del móvil (recomendado):** Instagram bloquea a los servidores, pero no a los móviles. Con el atajo, tu móvil lee la publicación, la app la recoge al abrirse y crea la receta sola. Los pasos para iPhone y Android están en `https://TU-USUARIO.github.io/recetario/atajo.html` (también en **Ajustes**). Necesita kDrive conectado y el `render.js` actual. Lo leído espera dos horas en la memoria del servicio; si Render se duerme antes, compártelo otra vez.
- **Si Instagram bloquea el servicio** o la publicación es privada, la app te dice cuál de las dos cosas pasa y abre **Sube el vídeo**, con el enlace ya puesto.

El servicio se instala una sola vez para toda la familia. Los pasos están en `INSTALAR-EXTRACTOR.md`.

## 5. Cómo se usa

- **Cada persona, lo suyo:** las **recetas son comunes** para toda la familia, pero cada persona tiene su **carpeta** y su **menú**.
  - **Al abrir la app por primera vez** pregunta **¿Quién eres?**. Si es la primera vez, escribe tu nombre y pulsa **Crear mi carpeta y mi menú**. Si ya usas el recetario en otro móvil, toca tu nombre en la lista (conecta antes Dropbox en ⚙ Ajustes para que salgan los nombres).
  - En un móvil compartido, en ⚙ Ajustes → **Cambiar de persona**.
  - **Favoritas:** el corazón de una receta la marca como favorita **tuya**. La pestaña «Favoritas» de la lista muestra las tuyas.
  - **Mis etiquetas:** en cada receta, en «Mis etiquetas», puedes ponerle etiquetas tuyas (por ejemplo «cena rápida» o «para el táper»). Solo salen en tu carpeta.
  - **Versiones:** si a alguien le gusta una receta de otra manera, en la receta pulsa **Crear mi versión** y cambia raciones, tiempos, ingredientes y pasos. La original no cambia.
    - Arriba salen los botones **Original**, **La mía**, **De Pablo**… para elegir qué versión ver. El modo cocina y las raciones usan la versión elegida.
    - Cada persona puede tener una versión de cada receta, y se edita o borra desde la propia receta.
  - **Quién subió cada receta:** sale en la lista y dentro de la receta («Subida por Pablo»). Toca el nombre para ver todas las suyas. En la lista, los botones **Subidas por mí**, **Subidas por Pablo**… dejan solo las de esa persona.
    - Las recetas de antes que no dicen quién las subió: pulsa **Subidas por mí** → **¿Son tuyas?** → **Son mías**. Hazlo solo en el móvil de quien las metió.
    - Para corregir una suelta: Editar → **Subida por**.
  - **Carpetas** (botón de la barra de abajo): la carpeta de cada persona, con sus **favoritas**, las que ha **subido**, sus **versiones** y una subcarpeta por cada **etiqueta** suya. Desde la carpeta de alguien puedes ver también su **menú**.
  - **Ver las versiones de los demás**, de tres formas:
    - en **Carpetas → Versiones de todos** salen las últimas versiones de cualquiera; al tocar una se abre la receta con esa versión;
    - en **Carpetas → carpeta de alguien → Versiones**;
    - en la propia receta, con los botones **De Pablo**, **De Javi**…
  - **Menú:** cada persona tiene su propio menú semanal. En la pantalla del menú, los botones **El mío**, **Javi**, **Pablo**… cambian de menú. «Familia (el de antes)» es el menú común que hubiera antes de este cambio.
    - En el menú de cada persona, la **lista de la compra** usa **sus versiones** de las recetas. Al abrir una receta desde su menú, sale su versión.
  - Si ya tenías tu nombre puesto en Ajustes, la app crea tu carpeta sola. Las favoritas que había antes pasan a la primera persona que crea su carpeta.
- **Barra de abajo:** **Recetas** (todas), **Menú** (tu menú semanal), **Compra** (la lista de la compra del menú) y **Carpetas**. Arriba están el buscador, los filtros y ⚙ Ajustes.
- **Lista de recetas:** se ven en cuadrícula con su foto. La más reciente sale en grande. Las que no tienen foto muestran su inicial.
- **Ficha de una receta:**
  - **foto del plato:** si la receta no tiene foto, arriba sale **Añadir foto del plato**. Tócalo para hacer una foto o elegirla de la galería y será la portada. También se pueden añadir más fotos en Editar → «Fotos del plato»;
  - la foto ocupa todo el ancho y los botones de volver y favorita van encima;
  - en los recuadros de arriba están los tiempos y las **raciones** (− / +), y las cantidades se recalculan solas;
  - si cambias las raciones, sale un aviso de que **los tiempos son para las raciones originales** y probablemente tengas que ajustarlos;
  - los ingredientes y los pasos están en dos **pestañas**.
- **Modo cocina** («Cocinar paso a paso»): pantalla oscura con letra grande. En los pasos con tiempo hay un **temporizador** que puedes iniciar, **pausar**, seguir o quitar. Al terminar suena y vibra.
- **Editar una receta:**
  - **Guardar** y Cancelar están arriba, siempre visibles;
  - en **Fotos del plato**, cada foto tiene las flechas **‹ ›** para moverla a la izquierda o a la derecha. La primera es la **portada**: para cambiarla, lleva la foto que quieras al principio. La **×** quita la foto. El orden se guarda al pulsar Guardar;
  - cada ingrediente, subtítulo y paso tiene sus botones **↑ ↓** para cambiarlo de sitio, **+** para añadir otro justo debajo y **×** para quitarlo;
  - un ingrediente se pasa de un grupo a otro moviéndolo por encima o por debajo de su subtítulo.
- **Recuperar recetas borradas o cambiadas sin querer:**
  - **Papelera** (menú ⋯ de la lista de recetas): salen las recetas y versiones borradas, con la fecha y quién las borró. **Ver** las enseña y **Recuperar** las devuelve, con sus notas, sus fotos y las versiones de cada persona;
  - **Versiones anteriores** (menú ⋯ de una receta): cómo era antes de cada cambio y qué cambió. Al recuperar una, la actual también se guarda, así que se puede volver atrás;
  - se guardan **6 meses** y luego se eliminan solas. En la Papelera se puede elegir 3 meses, 6 meses o 1 año, y vale para toda la familia. Como mucho se guardan 30 versiones anteriores de cada receta;
  - las copias van dentro del mismo `recetario.json` (kDrive, Dropbox o carpeta). Solo se guarda lo que pase **desde que se instala esta versión** de la app. Si se borrara el propio archivo, se irían con él: para eso, haz de vez en cuando **Compartir el recetario completo**;
  - al caducar una copia, sus fotos se quitan del móvil, pero los archivos de la carpeta `fotos` de la nube no se borran.

## Actualizar la app

Sube a GitHub los archivos que hayan cambiado encima de los anteriores (**Add file → Upload files → Commit changes**). Normalmente son `index.html`, `sw.js`, `extractor.js` y, a veces, `manifest.webmanifest`. `extractor.js` tiene que estar siempre: sin él la app no funciona. Las recetas no se tocan.

- Si tenías la App key de Dropbox puesta en `index.html`, vuelve a ponerla después de subirlo (lápiz ✏️, pégala entre las comillas de `window.RECETARIO_DROPBOX_KEY = "";` y guarda).
- Haz lo mismo con la dirección del servicio de Instagram (`window.RECETARIO_SERVICIO = "";`), si la tenías puesta.
- `sw.js` lleva un número de versión (`const CACHE = "recetario-v…"`). Cada vez que cambia `index.html` hay que subir ese número, para que los móviles descarguen la versión nueva.
- Después, abre la app en cada móvil y ordenador y recárgala una o dos veces.
