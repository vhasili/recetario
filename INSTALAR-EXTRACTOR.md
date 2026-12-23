# Recetas desde Instagram en el móvil

Comparte un enlace con Recetario y la receta se crea sola: ingredientes, pasos, una foto de cómo
queda cada paso y los primeros comentarios. Se guarda en **Por probar** y se sube a tu Dropbox, si
lo tienes conectado. No hace falta el ordenador.

## Instalación (una persona, una vez)

### 1. Copia de seguridad
En Recetario: ⚙ Ajustes → **Compartir el recetario completo**. Guarda ese archivo.

### 2. El servicio que lee Instagram
Instagram no deja que una web lea sus publicaciones, así que hace falta este pequeño intermediario.
1. Crea una cuenta gratuita en https://dash.cloudflare.com y confirma el correo.
2. Entra en **Workers** (Compute / Workers & Pages) y crea un Worker nuevo con la plantilla básica
   («Hello World»). Nómbralo `recetario-instagram` y publícalo (**Deploy**).
3. Pulsa **Edit code**, borra todo lo que haya, pega el contenido de `servicio/worker.js` y vuelve a
   pulsar **Deploy**.
4. En **Settings → Variables** añade `ORIGEN` con la dirección de tu app **sin la carpeta final**,
   por ejemplo `https://tu-usuario.github.io`. Así solo tu app puede usarlo.
5. Copia la dirección del Worker: `https://recetario-instagram.ALGO.workers.dev`.

### 2 bis. O en Render, si Cloudflare falla
Instagram a veces responde «demasiadas peticiones» a Cloudflare, y en España LaLiga bloquea sus
direcciones durante los partidos. Render hace lo mismo desde otras direcciones:
1. En GitHub crea un repositorio nuevo, por ejemplo `recetario-servicio`, y sube `servicio/render.js`
   y `servicio/package.json`.
2. Entra en https://render.com con tu cuenta de GitHub → **New → Web Service** → elige ese repositorio.
3. **Start command:** `node render.js`. **Instance type:** Free. En **Environment** añade `ORIGEN`.
4. Copia su dirección (acaba en `.onrender.com`) y ponla en Recetario en lugar de la de Cloudflare.

Este mismo servicio puede guardar también las recetas en Infomaniak kDrive: ver `LEEME.md`, apartado 2 ter.

En el plan gratuito se duerme si no se usa en un rato: la primera receta tarda un minuto más.

### 3. Actualizar Recetario en GitHub
1. En `index.html` de esta carpeta busca `window.RECETARIO_SERVICIO = "";` y pega entre las comillas
   la dirección del Worker. Así queda puesta para toda la familia.
2. **Importante:** si en GitHub tenías rellena `window.RECETARIO_DROPBOX_KEY`, copia esa clave
   también en este `index.html`; aquí está vacía.
3. Sube a tu repositorio estos archivos: `index.html`, `sw.js`, `extractor.js`, `atajo.html` y `atajo-android.json`.
4. Espera un par de minutos y abre y cierra la app en cada móvil.

Las recetas no se tocan. Para volver atrás, en GitHub → **History** recuperas los archivos de antes.

### 4. En cada móvil
⚙ Ajustes → elige la IA y pega tu clave. **Gemini** es la mejor opción: escucha la voz del vídeo y
tiene uso gratuito. ChatGPT también usa la voz. Claude solo usa el texto y las imágenes.

## Uso
- **Android:** en Instagram, **Compartir → Recetario**.
- **iPhone:** en Instagram, **Compartir → Copiar enlace**. En Recetario, **+**, pega el enlace y
  pulsa **Ordenar con IA**. Apple no permite que las apps web salgan en el menú Compartir.
- **Cualquier otro vídeo** (TikTok, WhatsApp, grabado por ti): **+** → **O un vídeo del móvil**.

Deja la app abierta mientras trabaja. Si faltan raciones o cantidades, te las pregunta al final.

## Conviene saber
- Solo funciona con publicaciones públicas.
- Para evitar los bloqueos, cada persona puede preparar una vez el **atajo de su móvil**: los pasos están en la
  página `atajo.html` de tu Recetario. Los archivos `atajo.html` y `atajo-android.json` van junto a `index.html`.
- Instagram bloquea a ratos (o durante días) a los servidores de internet, también a Render y a
  Cloudflare. La app lo dice y abre **Sube el vídeo** con el enlace ya puesto: descarga el vídeo y
  elígelo ahí. Esa vía no depende del servicio.
- En vídeos de más de 10 minutos no se usa la voz.
- A la IA se envían la descripción, la voz (Gemini y ChatGPT) y hasta 60 imágenes pequeñas. Los
  comentarios no se envían. La clave se guarda solo en el móvil.
- Para sacar **todos** los comentarios sigue haciendo falta el programa del ordenador.
