/* Servicio para Recetario: lee una publicación PÚBLICA de Instagram y devuelve su texto, la
   dirección del vídeo o las fotos y los primeros comentarios. También pasa el vídeo y las fotos a la
   app, porque Instagram no deja que otra web los descargue. No guarda nada ni usa ninguna cuenta.
   Se pega tal cual en un Worker de Cloudflare. Variable opcional ORIGEN: la dirección de tu app
   (por ejemplo https://tu-usuario.github.io) para que solo ella pueda usarlo. */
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

export default {
  async fetch(req, env){
    let origen = ((env && env.ORIGEN) || "").trim().replace(/^["']+|["']+$/g, "").trim(); // vale con carpeta, barra final o mayúsculas
    if (origen) try { origen = new URL(/^https?:\/\//i.test(origen) ? origen : "https://" + origen).origin; } catch(e){}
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
      const r = await fetch(`https://www.instagram.com/p/${code}/`, {headers: NAVEGADOR});
      const pub = r.ok ? extraer(await r.text(), code) : null;
      return pub ? salida(pub) : salida({error: "bloqueado", estado: r.status}, 502);
    } catch(e){ return salida({error: "bloqueado"}, 502); }
  }
};
