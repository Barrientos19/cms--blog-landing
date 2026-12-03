/* Conecta la landing con la API del CMS (GET /exportar: solo contenido publicado).
 * Si la API no responde, se queda el contenido fijo del HTML. */
(() => {
  const API = window.CMS_API_LANDING || `http://${location.hostname || 'localhost'}:8002`;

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
    pintarPerfil(d.perfil);

    pintarLista('.skills-grid', d.lenguajes, (l) => el('div', { className: 'skill-card' }, [
      ...(l.icono ? [el('img', { src: l.icono, alt: l.nombre, width: 40, height: 40 })] : []),
      el('p', { textContent: l.nombre }),
    ]));

    pintarLista('.proyectos-grid', d.proyectos, (p) => el('div', { className: 'proyecto-card' }, [
      el('div', { className: 'proyecto-info' }, [
        el('h3', { className: 'proyecto-titulo', textContent: p.titulo }),
        el('p', { className: 'proyecto-desc', textContent: p.descripcion }),
        el('ul', { className: 'proyecto-tech' }, p.tecnologias.map((t) => el('li', { textContent: t }))),
      ]),
    ]));

    pintarLista('.eventos-grid', d.eventos, (e) => el('div', { className: 'evento-card' }, [
      el('div', { className: 'evento-contenedor-img' },
        e.imagen ? [el('img', { className: 'evento-img', src: e.imagen, alt: e.titulo })] : []),
      el('div', { className: 'evento-info' }, [
        el('span', { className: 'evento-tag', textContent: e.etiqueta }),
        el('h3', { className: 'evento-titulo', textContent: e.titulo }),
        el('p', { className: 'evento-desc', textContent: e.descripcion }),
      ]),
    ]));

    pintarLista('.cert-lista', d.certificaciones, (c) => el('div', { className: 'cert-item' }, [
      el('div', { className: 'cert-info' }, [
        el('h3', { textContent: c.titulo }),
        el('p', { textContent: c.emisor }),
      ]),
      el('div', { className: 'cert-fecha', textContent: String(c.anio) }),
    ]));
  }

  fetch(`${API}/exportar`)
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(pintar)
    .catch(() => console.warn('API de la landing no disponible: se muestra el contenido fijo.'));
})();
