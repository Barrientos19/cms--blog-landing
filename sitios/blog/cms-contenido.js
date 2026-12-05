/* Conecta el blog con la API del CMS (GET /exportar: solo contenido publicado).
 * Si la API no responde, se queda el contenido fijo del HTML. */
(() => {
  const local = ['localhost', '127.0.0.1', ''].includes(location.hostname);
  // Publicado (Pages/Vercel) sin API configurada: se queda el contenido fijo.
  const API = window.CMS_API_BLOG || (local ? `http://${location.hostname || 'localhost'}:8001` : null);

  const el = (etiqueta, props = {}, hijos = []) => {
    const nodo = Object.assign(document.createElement(etiqueta), props);
    nodo.append(...hijos);
    return nodo;
  };

  const fechaCorta = (iso) => {
    const f = new Date(`${iso}T00:00:00`);
    if (isNaN(f)) return iso;
    const mes = f.toLocaleDateString('es-MX', { month: 'long' });
    return `${f.getDate()} de ${mes.charAt(0).toUpperCase()}${mes.slice(1)}`;
  };

  function pintarProyectos(proyectos) {
    const grid = document.querySelector('#proyectos .grid-proyectos');
    grid.replaceChildren(...proyectos.map((p) => {
      const titulo = p.enlace ? el('a', { href: p.enlace, textContent: p.titulo }) : p.titulo;
      return el('div', { className: 'tarjeta-proyecto' }, [
        ...(p.imagen ? [el('img', { src: p.imagen, alt: p.titulo })] : []),
        el('h3', {}, [titulo]),
        el('p', { textContent: p.descripcion }),
      ]);
    }));
  }

  function pintarIdeas(ideas) {
    const grid = document.querySelector('#ideas .grid-ideas');
    grid.replaceChildren(...ideas.map((i) => el('div', { className: 'tarjeta-idea' }, [
      el('span', { className: 'fecha', textContent: fechaCorta(i.fecha) }),
      el('h3', { textContent: i.titulo }),
      el('p', { textContent: i.resumen }),
    ])));
  }

  // --- Vista previa (la abre el CMS con ?preview=1) --------------------------------------------
  // Muestra el sitio real con lo que hay ahora en el editor del CMS, sin guardar ni publicar.
  const PREVIA = new URLSearchParams(location.search).get('preview') === '1';
  let base = {};        // contenido publicado que devuelve la API
  let pendiente = null; // lo que el CMS está editando en este momento
  let listo = false;

  function combinar(datos, p) {
    if (!p) return datos;
    const d = { ...datos };
    if (p.unico) { d[p.coleccion] = p.registro; return d; }
    const lista = [...(d[p.coleccion] || [])];
    const i = lista.findIndex((x) => x.id === p.id);
    if (i > -1) lista[i] = { ...lista[i], ...p.registro };
    else lista.unshift({ id: p.id, ...p.registro });
    d[p.coleccion] = lista;
    return d;
  }

  function avisoPrevia() {
    const b = el('div', { role: 'status', textContent: 'Modo Vista Previa — Cambios sin publicar' });
    b.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:2147483647;background:#fbbf24;color:#1a1a1a;'
      + 'font:600 14px system-ui,sans-serif;text-align:center;padding:8px 12px;box-shadow:0 2px 8px rgba(0,0,0,.3)';
    document.body.prepend(b);
    document.body.style.paddingTop = '36px';
    const emisor = window.opener || (window.parent !== window ? window.parent : null);
    window.addEventListener('message', (e) => {
      if (e.source !== emisor || !e.data || e.data.tipo !== 'cms-preview') return;
      pendiente = e.data;
      if (listo) mostrar();
    });
    if (emisor) emisor.postMessage({ tipo: 'cms-preview-listo' }, '*');
  }
  if (PREVIA) avisoPrevia();

  const mostrar = () => {
    const d = combinar(base, PREVIA ? pendiente : null);
    if (d.proyectos) pintarProyectos(d.proyectos);
    if (d.ideas) pintarIdeas(d.ideas);
  };

  const cargar = API
    ? fetch(`${API}/exportar`)
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then((datos) => { base = datos; })
      .catch(() => console.warn('API del blog no disponible: se muestra el contenido fijo.'))
    : Promise.resolve();
  cargar.then(() => { listo = true; mostrar(); });
})();
