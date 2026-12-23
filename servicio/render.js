/* Servicio para Recetario, versión para Render (https://render.com) o cualquier ordenador con Node.js 18+.
   Hace lo mismo que worker.js: lee una publicación PÚBLICA de Instagram y devuelve su texto, el vídeo
   o las fotos y los primeros comentarios, y pasa el vídeo y las fotos a la app. No guarda nada ni usa
   ninguna cuenta. Se arranca con «node render.js». Variable opcional ORIGEN: la dirección de tu app
   (por ejemplo https://tu-usuario.github.io) para que solo ella pueda usarlo.
   Además puede guardar el recetario en Infomaniak kDrive, si se añaden estas variables:
     KDRIVE_TOKEN  token de API de Infomaniak con permiso «drive». Es secreto: solo aquí, nunca en la app.
     KDRIVE_ID     el número del kDrive, o la dirección entera que se ve al abrirlo.
     FAMILIA       contraseña de la familia (10 letras o más); la pide el Recetario en cada móvil.
   La app solo puede leer y guardar recetario.json y las fotos, dentro de la carpeta «Recetario».
   Con FAMILIA puesta también funciona el buzón: cuando Instagram bloquea a los servidores, es el móvil
   quien lee la publicación (Atajos en iPhone, HTTP Shortcuts en Android) y la manda a /leida. Aquí solo
   se saca el texto, el vídeo y los comentarios, y se guardan en memoria dos horas hasta que la app los recoge. */
const http = require("http");
const {Readable} = require("stream");
const crypto = require("crypto");
const NAVEGADOR = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36",
  "Accept": "text/html,application/xhtml+xml", "Accept-Language": "es-ES,es;q=0.9",
  "Sec-Fetch-Mode": "navigate", "Sec-Fetch-Dest": "document", "Sec-Fetch-Site": "none"
};
const codigo = u => (u.pathname.match(/\/(?:p|reels?|tv)\/([\w-]{5,40})/) || [])[1];
const esInstagram = u => u.protocol === "https:" && /^(www\.|m\.)?instagram\.com$/.test(u.hostname);

function buscar(o, code, r){
  if (!o || typeof o !== "object") return;
  if (o.code === code && ("caption" in o || o.video_versions || o.image_versions2)) r.posts.push(o);
  if (o.comments_connection && Array.isArray(o.comments_connection.edges)) r.com = o.comments_connection.edges;
  for (const k in o) buscar(o[k], code, r);
}
const esArchivo = u => u.protocol === "https:" && /\.(fbcdn\.net|cdninstagram\.com)$/.test(u.hostname);
const mejorImagen = m => { const c = (m.image_versions2 && m.image_versions2.candidates) || []; return c.length ? c.reduce((a, b) => (b.width || 0) > (a.width || 0) ? b : a).url : null; };

function extraer(html, code){
  const r = {posts: [], com: []};
  for (const m of html.matchAll(/<script type="application\/json"[^>]*>([\s\S]*?)<\/script>/g)){
    if (!m[1].includes(code)) continue;
    try { buscar(JSON.parse(m[1]), code, r); } catch(e){}
  }
  const p = r.posts.sort((a, b) => Object.keys(b).length - Object.keys(a).length)[0];
  if (!p) return null;
  const partes = Array.isArray(p.carousel_media) && p.carousel_media.length ? p.carousel_media : [p];
  const conVideo = partes.find(m => m.video_versions && m.video_versions.length);
  return {
    url: `https://www.instagram.com/p/${code}/`,
    autor: (p.user && p.user.username) || null,
    descripcion: (p.caption && p.caption.text) || "",
    video: conVideo ? conVideo.video_versions[0].url : null,
    imagenes: partes.filter(m => !(m.video_versions && m.video_versions.length)).map(mejorImagen).filter(Boolean).slice(0, 12),
    total_comentarios: p.comment_count || 0,
    comentarios: r.com.map(e => e.node).filter(n => n && n.text).map(n => ({autor: (n.user && n.user.username) || "", texto: n.text}))
  };
}

/* Vale con carpeta, barra final, comillas o mayúsculas */
function normal(o){
  o = (o || "").trim().replace(/^["']+|["']+$/g, "").trim();
  if (o) try { o = new URL(/^https?:\/\//i.test(o) ? o : "https://" + o).origin; } catch(e){}
  return o;
}

const servicio = {
  async fetch(req, env){
    const origen = normal(env && env.ORIGEN);
    const salida = (o, status = 200) => new Response(JSON.stringify(o), {status, headers: {
      "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": origen || "*", "Vary": "Origin"}});
    if (req.method !== "GET") return salida({error: "metodo"}, 405);
    if (origen && req.headers.get("Origin") !== origen){
      const no = salida({error: "origen"}, 403); no.headers.set("Access-Control-Allow-Origin", "*"); return no; // que la app pueda leer el motivo
    }
    const q = new URL(req.url).searchParams;
    if (q.has("archivo")){
      let a; try { a = new URL(q.get("archivo")); } catch(e){ return salida({error: "enlace"}, 400); }
      if (!esArchivo(a)) return salida({error: "enlace"}, 400);
      try {
        let r;
        for (let i = 0; i < 4; i++){ // sigue redirecciones solo entre servidores de Instagram
          r = await fetch(a, {headers: {"User-Agent": "Recetario"}, redirect: "manual"});
          if (r.status < 300 || r.status >= 400) break;
          a = new URL(r.headers.get("Location") || "", a);
          if (!esArchivo(a)) return salida({error: "bloqueado"}, 502);
        }
        const tipo = r.headers.get("Content-Type") || "";
        if (!r.ok || !/^(video|image)\//.test(tipo)) return salida({error: "bloqueado"}, 502);
        return new Response(r.body, {headers: {"Content-Type": tipo, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Access-Control-Allow-Origin": origen || "*", "Vary": "Origin"}});
      } catch(e){ return salida({error: "bloqueado"}, 502); }
    }
    let u;
    try { u = new URL(q.get("url")); } catch(e){ return salida({error: "enlace"}, 400); }
    if (!esInstagram(u)) return salida({error: "enlace"}, 400);
    try {
      let code = codigo(u);
      if (!code && u.pathname.startsWith("/share/")){
        const r = await fetch(u.origin + u.pathname, {headers: NAVEGADOR, redirect: "manual"});
        const d = new URL(r.headers.get("Location") || "", u);
        if (esInstagram(d)) code = codigo(d);
      }
      if (!code) return salida({error: "enlace"}, 400);
      const leida = env && env.leida && env.leida(code); if (leida) return salida(leida);
      const r = await fetch(`https://www.instagram.com/p/${code}/`, {headers: NAVEGADOR});
      const pub = r.ok ? extraer(await r.text(), code) : null;
      return pub ? salida(pub) : salida({error: "bloqueado", estado: r.status}, 502);
    } catch(e){ return salida({error: "bloqueado"}, 502); }
  }
};

/* ---- Infomaniak kDrive ---- */
const KD = {
  api: process.env.KDRIVE_API || "https://api.infomaniak.com", token: (process.env.KDRIVE_TOKEN || "").trim(),
  id: ((process.env.KDRIVE_ID || "").match(/\/drive\/(\d+)/) || (process.env.KDRIVE_ID || "").match(/^\s*(\d+)\s*$/) || [])[1],
  clave: (process.env.FAMILIA || "").trim(), carpeta: "Recetario", dirs: {}, ids: new Map(), rev: null, cola: Promise.resolve()
};
const MAXIMO = 25e6, ARCHIVO = /^(recetario\.json|fotos\/[A-Za-z0-9]{8,64}\.jpg)$/;
const fallo = (estado, error, detalle) => Object.assign(new Error(error), {estado, error, detalle});
const dormir = ms => new Promise(r => setTimeout(r, ms));
async function kd(ruta, {q, ...o} = {}){
  const u = new URL(`${KD.api}/${ruta.replace("{d}", "drive/" + KD.id)}`);
  for (const k in q || {}) u.searchParams.set(k, q[k]);
  for (let n = 0; ; n++){
    const r = await fetch(u, {...o, headers: {"Authorization": "Bearer " + KD.token, ...(o.headers || {})}});
    if (r.status === 429 && n < 8){ await r.arrayBuffer(); await dormir(Math.min(Number(r.headers.get("Retry-After")) || 8, 30) * 1000); continue; } // Infomaniak pide ir más despacio
    return r;
  }
}
async function kdJSON(ruta, o){
  const r = await kd(ruta, o), j = await r.json().catch(() => ({}));
  if (r.ok && j.result !== "error") return j;
  const c = (j.error && j.error.code) || "";
  if (r.status === 404 || /not_found/.test(c)) return {data: null};
  if (r.status === 409 || r.status === 412) throw fallo(409, "conflicto");
  if (r.status === 401) throw fallo(502, "token");
  if (r.status === 403) throw fallo(502, "permiso", c);
  if (r.status === 429) throw fallo(429, "espera");
  throw fallo(502, /quota/.test(c) ? "lleno" : "kdrive", `${r.status} ${c}`.trim());
}
const version = f => f.etag || f.hash || `${f.revised_at || f.last_modified_at}-${f.size}`;
const CON = "etag,hash";
async function listar(dir){
  let t = [], cursor;
  do {
    const j = await kdJSON(`3/{d}/files/${dir}/files`, {q: {limit: 1000, with: CON, ...(cursor ? {cursor} : {})}});
    t = t.concat(j.data || []); cursor = j.has_more ? j.cursor : null;
  } while (cursor);
  return t;
}
async function carpeta(padre, nombre){
  const hay = async () => (await listar(padre)).find(f => f.type === "dir" && f.name === nombre);
  let d = await hay();
  if (!d) try { d = (await kdJSON(`3/{d}/files/${padre}/directory`, {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({name: nombre})})).data; } catch(e){ d = await hay(); if (!d) throw e; }
  if (!d) throw fallo(502, "kdrive", "no se pudo crear la carpeta");
  return d.id;
}
/* Carpeta «Recetario» dentro de la parte privada del kDrive (en la raíz no deja guardar) */
function raiz(){
  return KD.dirs.raiz = KD.dirs.raiz || (async () => {
    const t = (await listar(1)).filter(f => f.type === "dir");
    const privada = t.find(f => f.visibility === "is_private_space") || t.find(f => /^(private|privad|priv)/i.test(f.name)) || t[0];
    if (!privada) throw fallo(502, "drive", "no se ve ninguna carpeta");
    return carpeta(privada.id, KD.carpeta);
  })().catch(e => { KD.dirs.raiz = null; throw e; });
}
function fotos(){
  return KD.dirs.fotos = KD.dirs.fotos || (async () => {
    const d = await carpeta(await raiz(), "fotos");
    for (const f of await listar(d)) KD.ids.set("fotos/" + f.name, f.id);
    return d;
  })().catch(e => { KD.dirs.fotos = null; throw e; });
}
const olvidar = () => { KD.dirs = {}; KD.ids.clear(); KD.rev = null; };
const buscar1 = async (dir, nombre) => { const f = (await kdJSON(`3/{d}/files/${dir}/name`, {q: {name: nombre, with: CON}})).data; return f && f.id ? f : null; };
async function bajarId(id){ const r = await kd(`2/{d}/files/${id}/download`); if (!r.ok){ if (r.status === 404) return null; throw fallo(502, r.status === 401 ? "token" : "kdrive", String(r.status)); } return Buffer.from(await r.arrayBuffer()); }
const subir = (datos, q, etag) => kdJSON("3/{d}/upload", {method: "POST", body: datos, q: {...q, total_size: datos.length, with: CON}, headers: {"Content-Type": "application/octet-stream", ...(/^[a-f0-9]{16,32}$/i.test(etag || "") ? {"If-Match": etag} : {})}});
const JSONREC = "recetario.json";

async function leerRev(){
  if (KD.rev && Date.now() - KD.rev.t < 45000) return KD.rev.v;
  const f = await buscar1(await raiz(), JSONREC);
  KD.rev = {v: f ? version(f) : null, t: Date.now()};
  return KD.rev.v;
}
async function leer(ruta){
  if (ruta === JSONREC){
    const f = await buscar1(await raiz(), ruta); if (!f) return null;
    const datos = await bajarId(f.id); return datos && {datos, rev: version(f)}; // versión leída antes: si cambia entre medias, al guardar saldrá conflicto
  }
  await fotos();
  const id = KD.ids.get(ruta); if (!id) return null;
  const datos = await bajarId(id); if (!datos){ KD.ids.delete(ruta); return null; }
  return {datos, rev: null};
}
/* Las escrituras de recetario.json van de una en una y solo si nadie lo ha cambiado desde que se leyó */
function guardar(ruta, datos, rev){
  if (ruta !== JSONREC) return (async () => {
    const dir = await fotos(); if (KD.ids.has(ruta)) throw fallo(409, "conflicto");
    const f = (await subir(datos, {directory_id: dir, file_name: ruta.slice(6), conflict: "error"})).data;
    if (!f || !f.id){ olvidar(); throw fallo(502, "kdrive", "no se pudo guardar la foto"); }
    KD.ids.set(ruta, f.id); return null;
  })();
  const p = KD.cola.then(async () => {
    const dir = await raiz(), hay = await buscar1(dir, ruta);
    KD.rev = null;
    if ((hay ? version(hay) : null) !== (rev || null)) throw fallo(409, "conflicto");
    const f = (hay ? await subir(datos, {file_id: hay.id}, hay.etag) : await subir(datos, {directory_id: dir, file_name: ruta, conflict: "error"})).data;
    if (!f || !f.id){ olvidar(); throw fallo(502, "kdrive", "no se pudo guardar"); }
    const nuevo = await buscar1(dir, ruta), v = version(nuevo || f); KD.rev = {v, t: Date.now()}; return v;
  });
  KD.cola = p.catch(() => {}); return p;
}
const hash = t => crypto.createHash("sha256").update(t).digest();
async function cuerpo(q){
  const t = []; let n = 0;
  for await (const c of q){ n += c.length; if (n > MAXIMO) throw fallo(413, "grande"); t.push(c); }
  return Buffer.concat(t);
}
async function atenderKDrive(q, s, u){
  const origen = normal(process.env.ORIGEN);
  const cab = {"Access-Control-Allow-Origin": origen || "*", "Vary": "Origin", "Cache-Control": "no-store", "Access-Control-Expose-Headers": "X-Rev"};
  const di = (estado, o) => { s.writeHead(estado, {...cab, "Content-Type": "application/json; charset=utf-8"}); s.end(JSON.stringify(o)); };
  try {
    if (origen && q.headers.origin !== origen){ cab["Access-Control-Allow-Origin"] = "*"; throw fallo(403, "origen"); }
    if (q.method === "OPTIONS"){ s.writeHead(204, {...cab, "Access-Control-Allow-Methods": "GET, PUT", "Access-Control-Allow-Headers": "Authorization, Content-Type, X-Rev", "Access-Control-Max-Age": "86400"}); return s.end(); }
    if (!KD.token || !KD.id || KD.clave.length < 10) throw fallo(503, "config", [!KD.token && "KDRIVE_TOKEN", !KD.id && "KDRIVE_ID", KD.clave.length < 10 && "FAMILIA"].filter(Boolean).join(", "));
    let dada = ""; try { dada = decodeURIComponent((q.headers.authorization || "").replace(/^Bearer /, "")); } catch(e){}
    if (!crypto.timingSafeEqual(hash(dada), hash(KD.clave))){ await dormir(1500); throw fallo(401, "clave"); }
    const ruta = u.searchParams.get("archivo") || "";
    if (!ARCHIVO.test(ruta)) throw fallo(400, "archivo");
    if (q.method === "GET" && u.searchParams.has("rev")) return di(200, {rev: ruta === JSONREC ? await leerRev() : null});
    if (q.method === "GET"){
      const f = await leer(ruta); if (!f) throw fallo(404, "no_existe");
      s.writeHead(200, {...cab, "Content-Type": ruta === JSONREC ? "application/json; charset=utf-8" : "image/jpeg", "X-Content-Type-Options": "nosniff", ...(f.rev ? {"X-Rev": f.rev} : {})}); return s.end(f.datos);
    }
    if (q.method === "PUT"){ const datos = await cuerpo(q); if (!datos.length) throw fallo(400, "vacio"); return di(200, {rev: await guardar(ruta, datos, q.headers["x-rev"])}); }
    throw fallo(405, "metodo");
  } catch(e){
    if (!e.estado) console.error("kdrive:", e.message); else if (e.estado >= 500) console.error("kdrive:", e.error, e.detalle || "");
    if (!s.headersSent) di(e.estado || 502, {error: e.error || "kdrive", ...(e.detalle ? {detalle: e.detalle} : {})}); else s.destroy();
  }
}

/* ---- Buzón: publicaciones que ha leído un móvil ---- */
const BUZON = new Map(), DURA = 2 * 3600e3;
const vigentes = () => { for (const [c, x] of BUZON) if (Date.now() - x.t > DURA) BUZON.delete(c); return BUZON; };
/* Las cabeceras pueden llegar escritas tal cual (con ñ o acentos) o codificadas con % */
function lecturas(h){
  const t = String(h || "").trim(), v = [t, Buffer.from(t, "latin1").toString("utf8")];
  for (const x of [...v]) try { v.push(decodeURIComponent(x)); } catch(e){}
  return [...new Set(v)];
}
const claveBuena = q => lecturas((q.headers.authorization || "").replace(/^\s*Bearer\s+/i, "")).some(x => crypto.timingSafeEqual(hash(x), hash(KD.clave)));
/* La llama el móvil, no la app: contesta una frase para enseñarla tal cual */
async function atenderLeida(q, s){
  const di = t => { s.writeHead(200, {"Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store"}); s.end(t); };
  try {
    if (q.method !== "POST") return di("⚠️ El servicio está en marcha. Esta dirección es para el atajo del móvil.");
    if (KD.clave.length < 10) return di("⚠️ En Render falta la variable FAMILIA.");
    if (!claveBuena(q)){ await dormir(1500); return di("⚠️ La contraseña de la familia no es correcta."); }
    const html = (await cuerpo(q)).toString("utf8");
    const code = (html.match(/(?:rel="canonical" href|property="og:url" content|property="al:android:url" content)="https:\/\/www\.instagram\.com\/(?:[\w.]+\/)?(?:p|reels?|tv)\/([\w-]{5,40})/) || [])[1];
    if (!html.trim()) return di("⚠️ No ha llegado la página de Instagram.");
    const pub = code && extraer(html, code);
    console.log("leida:", html.length, "letras", code ? "con código" : "sin código", pub ? "ok" : "sin publicación");
    if (!pub) return di(code ? "⚠️ Instagram ha contestado sin la receta. Puede ser privada o faltar una cabecera del atajo." : "⚠️ Eso no parece una publicación de Instagram.");
    vigentes(); BUZON.delete(code); if (BUZON.size >= 50) BUZON.delete(BUZON.keys().next().value);
    const l = lecturas(q.headers["x-persona"]);
    BUZON.set(code, {t: Date.now(), de: l[l.length - 1].slice(0, 60), pub});
    return di("✅ Leída. Abre el Recetario y la receta se creará sola.");
  } catch(e){ console.error("leida:", e.message); if (!s.headersSent) di(e.error === "grande" ? "⚠️ La página es demasiado grande." : "⚠️ El servicio no ha podido leerla. Prueba otra vez."); }
}
async function atenderBuzon(q, s, u){
  const origen = normal(process.env.ORIGEN), cab = {"Access-Control-Allow-Origin": origen || "*", "Vary": "Origin", "Cache-Control": "no-store"};
  const di = (estado, o) => { s.writeHead(estado, {...cab, "Content-Type": "application/json; charset=utf-8"}); s.end(JSON.stringify(o)); };
  if (origen && q.headers.origin !== origen) return di(403, {error: "origen"});
  if (q.method === "OPTIONS"){ s.writeHead(204, {...cab, "Access-Control-Allow-Methods": "GET, DELETE", "Access-Control-Allow-Headers": "Authorization", "Access-Control-Max-Age": "86400"}); return s.end(); }
  if (KD.clave.length < 10) return di(503, {error: "config", detalle: "FAMILIA"});
  if (!claveBuena(q)){ await dormir(1500); return di(401, {error: "clave"}); }
  const code = u.searchParams.get("code"), b = vigentes();
  if (q.method === "DELETE"){ b.delete(code); return di(200, {ok: true}); }
  if (q.method !== "GET") return di(405, {error: "metodo"});
  if (code) return b.has(code) ? di(200, b.get(code).pub) : di(404, {error: "no_existe"});
  return di(200, {leidas: [...b].map(([c, x]) => ({code: c, de: x.de, t: x.t}))});
}

http.createServer(async (q, s) => {
  try {
    const u = new URL(q.url, "http://localhost");
    if (u.pathname === "/kdrive") return await atenderKDrive(q, s, u);
    if (u.pathname === "/leida") return await atenderLeida(q, s);
    if (u.pathname === "/buzon") return await atenderBuzon(q, s, u);
    const req = new Request(u, {method: q.method, headers: q.headers.origin ? {Origin: q.headers.origin} : {}});
    const r = await servicio.fetch(req, {ORIGEN: process.env.ORIGEN || "", leida: c => { const x = vigentes().get(c); return x && x.pub; }});
    s.writeHead(r.status, Object.fromEntries(r.headers));
    if (r.body && q.method !== "HEAD") Readable.fromWeb(r.body).on("error", () => s.destroy()).pipe(s); else s.end();
  } catch(e){ s.writeHead(500, {"Content-Type": "application/json"}); s.end('{"error":"servicio"}'); }
}).listen(process.env.PORT || 10000, () => console.log("Servicio de Recetario en marcha"));
