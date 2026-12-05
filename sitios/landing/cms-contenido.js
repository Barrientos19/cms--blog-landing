/* Conecta la landing con la API del CMS (GET /exportar: solo contenido publicado).
 * Si la API no responde, se queda el contenido fijo del HTML. */
(() => {
  const local = ['localhost', '127.0.0.1', ''].includes(location.hostname);
  // Publicado (Pages/Vercel) sin API configurada: se queda el contenido fijo.
  const API = window.CMS_API_LANDING || (local ? `http://${location.hostname || 'localhost'}:8002` : null);

  const el = (etiqueta, props = {}, hijos = []) => {
    const nodo = Object.assign(document.createElement(etiqueta), props);
    nodo.append(...hijos);
    return nodo;
  };
  const $ = (sel) => document.querySelector(sel);

  function pintarPerfil(p) {
    $('.hero-sub').textContent = p.saludo;
    // «Carlos Barrientos. Estudiante de la UP.» -> dos líneas, como en el diseño original
    const corte = p.titular.indexOf('. ');
    const titular = $('.hero-titulo');
    if (corte > -1) titular.replaceChildren(p.titular.slice(0, corte + 1), el('br'), p.titular.slice(corte + 2));
    else titular.textContent = p.titular;
    $('.hero-descripcion').textContent = p.descripcion;
    $('.btn-cta').textContent = p.boton_texto;
    if (p.foto) $('.perfil-img').src = p.foto;
  }

  function pintarLista(selector, items, crear) {
    $(selector).replaceChildren(...items.map(crear));
  }

  function pintar(d) {
    if (d.perfil) pintarPerfil(d.perfil);

    if (d.lenguajes) pintarLista('.skills-grid', d.lenguajes, (l) => el('div', { className: 'skill-card' }, [
      ...(l.icono ? [el('img', { src: l.icono, alt: l.nombre, width: 40, height: 40 })] : []),
      el('p', { textContent: l.nombre }),
    ]));

    if (d.proyectos) pintarLista('.proyectos-grid', d.proyectos, (p) => el('div', { className: 'proyecto-card' }, [
      el('div', { className: 'proyecto-info' }, [
        el('h3', { className: 'proyecto-titulo', textContent: p.titulo }),
        el('p', { className: 'proyecto-desc', textContent: p.descripcion }),
        el('ul', { className: 'proyecto-tech' }, p.tecnologias.map((t) => el('li', { textContent: t }))),
      ]),
    ]));

    if (d.eventos) pintarLista('.eventos-grid', d.eventos, (e) => el('div', { className: 'evento-card' }, [
      el('div', { className: 'evento-contenedor-img' },
        e.imagen ? [el('img', { className: 'evento-img', src: e.imagen, alt: e.titulo })] : []),
      el('div', { className: 'evento-info' }, [
        el('span', { className: 'evento-tag', textContent: e.etiqueta }),
        el('h3', { className: 'evento-titulo', textContent: e.titulo }),
        el('p', { className: 'evento-desc', textContent: e.descripcion }),
      ]),
    ]));

    if (d.certificaciones) pintarLista('.cert-lista', d.certificaciones, (c) => el('div', { className: 'cert-item' }, [
      el('div', { className: 'cert-info' }, [
        el('h3', { textContent: c.titulo }),
        el('p', { textContent: c.emisor }),
      ]),
      el('div', { className: 'cert-fecha', textContent: String(c.anio) }),
    ]));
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

  const mostrar = () => pintar(combinar(base, PREVIA ? pendiente : null));

  const cargar = API
    ? fetch(`${API}/exportar`)
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then((datos) => { base = datos; })
      .catch(() => console.warn('API de la landing no disponible: se muestra el contenido fijo.'))
    : Promise.resolve();
  cargar.then(() => { listo = true; mostrar(); });
})();
