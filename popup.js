const out = document.getElementById('out');
let D = null, tab = null, current = 'resumen';
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Esto corre adentro de la página
function recolectar() {
  const meta = (sel) => document.querySelector(sel)?.getAttribute('content') || '';
  const metas = {};
  document.querySelectorAll('meta[property^="og:"], meta[name^="twitter:"], meta[name$="-verification"], meta[name="verify-v1"]').forEach(m => {
    metas[m.getAttribute('property') || m.getAttribute('name')] = m.getAttribute('content');
  });
  const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h => ({ n: +h.tagName[1], t: h.innerText.trim().slice(0, 140) }));
  const imgs = [...document.images].map(i => ({ src: i.currentSrc || i.src, alt: i.getAttribute('alt'), title: i.getAttribute('title') || '', loading: i.getAttribute('loading') || 'eager', w: i.naturalWidth, h: i.naturalHeight }));
  const links = [...document.querySelectorAll('a[href]')].map(a => {
    let u; try { u = new URL(a.href); } catch { return null; }
    if (!/^https?:$/.test(u.protocol)) return null;
    return { href: u.href, text: (a.innerText || a.getAttribute('aria-label') || a.querySelector('img')?.alt || '').trim().slice(0, 80), rel: a.rel || '', ext: u.hostname !== location.hostname };
  }).filter(Boolean);
  const jsonld = [...document.querySelectorAll('script[type="application/ld+json"]')].map(s => s.textContent.trim());
  const icons = [...document.querySelectorAll('link[rel*="icon"]')].map(l => ({ rel: l.rel, href: l.href, sizes: l.getAttribute('sizes') || '' }));
  return {
    url: location.href, origin: location.origin, lang: document.documentElement.lang,
    title: document.title, desc: meta('meta[name="description"]'), robots: meta('meta[name="robots"]'),
    canonical: document.querySelector('link[rel="canonical"]')?.href || '',
    viewport: meta('meta[name="viewport"]'), metas, headings, imgs, links, jsonld, icons,
    manifest: document.querySelector('link[rel="manifest"]')?.href || '',
    msTile: meta('meta[name="msapplication-TileImage"]') || meta('meta[name="msapplication-config"]'),
    words: (document.body?.innerText || '').split(/\s+/).filter(Boolean).length
  };
}

function chequeos(d) {
  const c = [];
  const tl = d.title.length, dl = d.desc.length;
  c.push([tl >= 30 && tl <= 65, tl ? `Título de ${tl} caracteres` : 'No tiene título', 'Lo ideal es entre 30 y 65']);
  c.push([dl >= 70 && dl <= 160, dl ? `Descripción de ${dl} caracteres` : 'No tiene meta descripción', 'Lo ideal es entre 70 y 160']);
  const h1 = d.headings.filter(h => h.n === 1).length;
  c.push([h1 === 1, `${h1} H1 en la página`, 'Conviene que haya uno solo']);
  const sinAlt = d.imgs.filter(i => i.alt === null || i.alt === '').length;
  c.push([sinAlt === 0, sinAlt ? `${sinAlt} imágenes sin texto alternativo` : 'Todas las imágenes tienen alt', '']);
  c.push([!!d.canonical, d.canonical ? 'Tiene URL canónica' : 'No tiene URL canónica', '']);
  c.push([!!d.metas['og:title'], d.metas['og:title'] ? 'Tiene Open Graph' : 'Le falta Open Graph', 'Es lo que se ve al compartir en redes']);
  c.push([!!d.viewport, d.viewport ? 'Preparada para celular' : 'Sin meta viewport', '']);
  c.push([!!d.lang, d.lang ? `Idioma: ${d.lang}` : 'No declara el idioma', '']);
  c.push([d.jsonld.length > 0, d.jsonld.length ? `${d.jsonld.length} bloques de datos estructurados` : 'Sin datos estructurados', '']);
  c.push([!/noindex/i.test(d.robots), /noindex/i.test(d.robots) ? 'Está en NOINDEX (Google no la muestra)' : 'Indexable', '']);
  return c;
}

const vistas = {
  resumen(d) {
    const c = chequeos(d), ok = c.filter(x => x[0]).length, pct = Math.round(ok / c.length * 100);
    const color = pct >= 80 ? 'ok' : pct >= 50 ? 'warn' : 'bad';
    return `
      <div class="card row"><div><div class="score ${color}">${pct}/100</div><div class="muted small">${ok} de ${c.length} chequeos bien</div></div>
      <button id="copiar">Copiar informe</button></div>
      <div class="card">${c.map(([b, t, h]) => `<div class="check"><span class="${b ? 'ok' : 'warn'}">${b ? '✔' : '⚠'}</span><div>${esc(t)}${h && !b ? `<div class="muted small">${h}</div>` : ''}</div></div>`).join('')}</div>
      <h2>Básico</h2>
      <div class="card kv">
        <div>Título</div><div>${esc(d.title) || '<span class="bad">—</span>'}</div>
        <div>Descripción</div><div>${esc(d.desc) || '<span class="bad">—</span>'}</div>
        <div>Canónica</div><div>${esc(d.canonical) || '—'}</div>
        <div>Palabras</div><div>${d.words}</div>
      </div>
      <h2>Redes y verificaciones</h2>
      <div class="card kv">${Object.entries(d.metas).map(([k, v]) => `<div>${esc(k)}</div><div>${k.endsWith('image') ? `<a href="${esc(v)}" target="_blank">${esc(v)}</a>` : esc(v)}</div>`).join('') || '<div>—</div><div class="muted">No hay metas de Open Graph ni Twitter</div>'}</div>`;
  },
  encabezados(d) {
    const cnt = [1, 2, 3, 4, 5, 6].map(n => `<span class="pill">H${n}: ${d.headings.filter(h => h.n === n).length}</span>`).join(' ');
    return `<div class="card">${cnt}</div><div class="card">${d.headings.map(h => `<div class="h" style="padding-left:${(h.n - 1) * 14}px"><b>H${h.n}</b>${esc(h.t) || '<span class="muted">(vacío)</span>'}</div>`).join('') || '<span class="muted">No hay encabezados</span>'}</div>`;
  },
  imagenes(d, f = 'todas') {
    const fl = { todas: () => true, 'sin alt': i => !i.alt, lazy: i => i.loading === 'lazy', 'con título': i => i.title };
    const list = d.imgs.filter(fl[f]);
    return `<div class="filters">${Object.keys(fl).map(k => `<button data-f="${k}" class="${k === f ? 'on' : ''}">${k} (${d.imgs.filter(fl[k]).length})</button>`).join('')}</div>
      <div class="card"><ul class="list">${list.map(i => `<li class="imgrow"><img class="thumb" src="${esc(i.src)}"><div><div>${i.alt ? esc(i.alt) : '<span class="warn">sin alt</span>'}</div><div class="muted small">${i.w}×${i.h} · ${i.loading}${i.title ? ' · ' + esc(i.title) : ''}</div></div></li>`).join('') || '<li class="muted">Nada por acá</li>'}</ul></div>`;
  },
  links(d, f = 'todos') {
    const fl = { todos: () => true, internos: l => !l.ext, externos: l => l.ext, nofollow: l => /nofollow/.test(l.rel), 'sin texto': l => !l.text };
    const list = d.links.filter(fl[f]);
    return `<div class="filters">${Object.keys(fl).map(k => `<button data-f="${k}" class="${k === f ? 'on' : ''}">${k} (${d.links.filter(fl[k]).length})</button>`).join('')}</div>
      <div class="row" style="margin-bottom:8px"><span class="muted small" id="rotosEstado">¿Querés buscar links rotos?</span><button id="rotos">Buscar rotos</button></div>
      <div class="card"><ul class="list" id="linklist">${list.slice(0, 400).map(l => `<li data-h="${esc(l.href)}"><span class="st"></span> ${esc(l.text) || '<span class="muted">(sin texto)</span>'}<div class="muted small">${esc(l.href)}${l.rel ? ' · ' + esc(l.rel) : ''}</div></li>`).join('') || '<li class="muted">Nada por acá</li>'}</ul></div>`;
  },
  datos(d) {
    if (!d.jsonld.length) return '<div class="card muted">Esta página no tiene datos estructurados (JSON-LD).</div>';
    return d.jsonld.map(j => { let t = j, tipo = '?'; try { const o = JSON.parse(j); tipo = [].concat(o['@type'] || (o['@graph'] || []).map(g => g['@type'])).join(', '); t = JSON.stringify(o, null, 2); } catch { tipo = 'JSON con errores'; } return `<h2>${esc(tipo)}</h2><pre>${esc(t)}</pre>`; }).join('');
  },
  indexacion(d) {
    return `<div class="card kv">
      <div>Meta robots</div><div>${esc(d.robots) || 'no tiene (= index, follow)'}</div>
      <div>Canónica</div><div>${esc(d.canonical) || '—'}${d.canonical && d.canonical !== d.url ? ' <span class="warn small">(distinta a la URL actual)</span>' : ''}</div>
      <div>X-Robots-Tag</div><div id="xrobots" class="muted">cargando…</div>
      <div>Estado HTTP</div><div id="http" class="muted">cargando…</div>
      <div>Manifest</div><div>${d.manifest ? `<a href="${esc(d.manifest)}" target="_blank">ver</a>` : '—'}</div>
      <div>Ícono Windows</div><div>${esc(d.msTile) || '—'}</div>
    </div>
    <h2>Favicons</h2><div class="card"><ul class="list">${d.icons.map(i => `<li class="imgrow"><img class="thumb" style="width:24px;height:24px" src="${esc(i.href)}"><div>${esc(i.rel)} ${esc(i.sizes)}<div class="muted small">${esc(i.href)}</div></div></li>`).join('') || '<li class="warn">No declara favicon</li>'}</ul></div>
    <h2>robots.txt</h2><pre id="robotstxt">cargando…</pre>
    <h2>Sitemaps</h2><div class="card" id="sitemaps">cargando…</div>`;
  },
  herramientas(d) {
    const u = encodeURIComponent(d.url), h = new URL(d.url).hostname;
    const tools = [
      ['PageSpeed Insights', `https://pagespeed.web.dev/analysis?url=${u}`],
      ['Validador de datos estructurados', `https://validator.schema.org/#url=${u}`],
      ['Prueba de resultados enriquecidos', `https://search.google.com/test/rich-results?url=${u}`],
      ['Ver en Google (site:)', `https://www.google.com/search?q=site:${h}`],
      ['Historial en Wayback Machine', `https://web.archive.org/web/*/${h}`],
      ['Validador HTML (W3C)', `https://validator.w3.org/nu/?doc=${u}`],
      ['Ahrefs: backlinks', `https://ahrefs.com/backlink-checker/?input=${h}`],
      ['Debugger de Facebook', `https://developers.facebook.com/tools/debug/?q=${u}`]
    ];
    return `<div class="card"><ul class="list">${tools.map(([n, l]) => `<li><a href="${l}" target="_blank">${n} ↗</a></li>`).join('')}</ul></div>
      <h2>Probar en otras pantallas (zoom)</h2>
      <div class="card"><div class="zooms">${[['📱 Celular', 0.33], ['📲 Tablet', 0.5], ['💻 Notebook', 0.75], ['🖥 Normal', 1]].map(([n, z]) => `<button data-z="${z}">${n}</button>`).join('')}</div>
      <div class="muted small" style="margin-top:6px">Achica la página para ver cómo se acomoda en pantallas más chicas.</div></div>`;
  }
};

let filtro = {};
function render() {
  out.innerHTML = vistas[current](D, filtro[current]);
  out.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { filtro[current] = b.dataset.f; render(); });
  out.querySelectorAll('[data-z]').forEach(b => b.onclick = () => chrome.tabs.setZoom(tab.id, +b.dataset.z));
  const cp = document.getElementById('copiar');
  if (cp) cp.onclick = () => {
    const txt = [`Informe SEO de ${D.url}`, '', ...chequeos(D).map(([b, t]) => `${b ? '✔' : '⚠'} ${t}`), '', `Título: ${D.title}`, `Descripción: ${D.desc}`].join('\n');
    navigator.clipboard.writeText(txt); cp.textContent = '¡Copiado!';
  };
  const rb = document.getElementById('rotos');
  if (rb) rb.onclick = buscarRotos;
  if (current === 'indexacion') cargarIndexacion();
}

async function buscarRotos() {
  const items = [...document.querySelectorAll('#linklist li[data-h]')];
  const st = document.getElementById('rotosEstado');
  const urls = [...new Set(items.map(li => li.dataset.h.split('#')[0]))];
  const res = {}; let hechos = 0, rotos = 0;
  const cola = [...urls];
  async function worker() {
    while (cola.length) {
      const u = cola.shift();
      try {
        let r = await fetch(u, { method: 'HEAD', redirect: 'follow' });
        if (r.status === 405 || r.status === 403) r = await fetch(u, { redirect: 'follow' });
        res[u] = r.status;
      } catch { res[u] = 0; }
      hechos++; if (!(res[u] && res[u] < 400)) rotos++;
      st.textContent = `Revisando ${hechos}/${urls.length}… ${rotos} rotos`;
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  items.forEach(li => {
    const s = res[li.dataset.h.split('#')[0]];
    li.querySelector('.st').innerHTML = s && s < 400 ? `<span class="ok">${s}</span>` : `<span class="bad">${s || 'error'}</span>`;
  });
  st.innerHTML = rotos ? `<span class="bad">${rotos} links rotos</span>` : '<span class="ok">No hay links rotos 🎉</span>';
}

async function cargarIndexacion() {
  try {
    const r = await fetch(D.url, { method: 'HEAD' });
    document.getElementById('http').textContent = r.status;
    document.getElementById('xrobots').textContent = r.headers.get('x-robots-tag') || 'no tiene';
  } catch { document.getElementById('http').textContent = 'no se pudo consultar'; document.getElementById('xrobots').textContent = '—'; }
  let robots = '';
  try { const r = await fetch(D.origin + '/robots.txt'); robots = r.ok ? await r.text() : ''; } catch {}
  document.getElementById('robotstxt').textContent = robots ? robots.slice(0, 5000) : 'No tiene robots.txt';
  const sm = [...robots.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map(m => m[1]);
  if (!sm.length) sm.push(D.origin + '/sitemap.xml');
  const el = document.getElementById('sitemaps');
  el.innerHTML = '';
  for (const s of sm) {
    let estado = '';
    try { const r = await fetch(s, { method: 'HEAD' }); estado = r.ok ? '<span class="ok">ok</span>' : `<span class="bad">${r.status}</span>`; } catch { estado = '<span class="bad">error</span>'; }
    el.innerHTML += `<div>${estado} <a href="${esc(s)}" target="_blank">${esc(s)}</a></div>`;
  }
}

document.getElementById('tabs').onclick = (e) => {
  const b = e.target.closest('button'); if (!b || !D) return;
  document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x === b));
  current = b.dataset.t; render();
};

(async () => {
  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  try {
    const [r] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: recolectar });
    D = r.result;
    document.getElementById('host').textContent = new URL(D.url).hostname;
    render();
  } catch {
    out.innerHTML = '<div class="card muted">No se puede analizar esta página (las páginas internas de Chrome están bloqueadas). Probá en cualquier sitio web.</div>';
  }
})();
