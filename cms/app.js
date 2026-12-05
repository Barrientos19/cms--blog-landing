/* CMS del Blog y la Landing.
 * Panel de administración: habla con las dos APIs REST (no entrega contenido a visitantes).
 * Cada sección se describe en SECCIONES; la interfaz se genera a partir de esa descripción. */
(() => {
  'use strict';

  // --- Configuración ---------------------------------------------------------
  const host = location.hostname || 'localhost';
  const APIS = {
    blog: { nombre: 'Blog', url: `http://${host}:8001` },
    landing: { nombre: 'Landing', url: `http://${host}:8002` },
  };

  const ESTADO = { nombre: 'estado', etiqueta: 'Estado', tipo: 'estado', requerido: true,
    ayuda: 'Los borradores no salen al exportar el contenido.' };

  const SECCIONES = [
    {
      id: 'blog-proyectos', api: 'blog', ruta: '/proyectos', titulo: 'Proyectos', singular: 'proyecto', nuevo: 'Nuevo proyecto',
      columnas: [
        { campo: 'titulo', etiqueta: 'Título' },
        { campo: 'descripcion', etiqueta: 'Descripción', tipo: 'largo' },
        { campo: 'estado', etiqueta: 'Estado', tipo: 'estado' },
      ],
      campos: [
        { nombre: 'titulo', etiqueta: 'Título', tipo: 'text', requerido: true },
        { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'textarea', requerido: true },
        { nombre: 'imagen', etiqueta: 'Imagen', tipo: 'text', ayuda: 'Ruta dentro del sitio, ej. Recursos/Avistock.png' },
        { nombre: 'enlace', etiqueta: 'Enlace', tipo: 'text', ayuda: 'Opcional' },
        ESTADO,
      ],
    },
    {
      id: 'blog-ideas', api: 'blog', ruta: '/ideas', titulo: 'Ideas', singular: 'idea', nuevo: 'Nueva idea',
      columnas: [
        { campo: 'fecha', etiqueta: 'Fecha', tipo: 'fecha' },
        { campo: 'titulo', etiqueta: 'Título' },
        { campo: 'resumen', etiqueta: 'Resumen', tipo: 'largo' },
        { campo: 'estado', etiqueta: 'Estado', tipo: 'estado' },
      ],
      campos: [
        { nombre: 'titulo', etiqueta: 'Título', tipo: 'text', requerido: true },
        { nombre: 'fecha', etiqueta: 'Fecha', tipo: 'date', requerido: true, predeterminado: () => new Date().toISOString().slice(0, 10) },
        { nombre: 'resumen', etiqueta: 'Resumen', tipo: 'textarea', requerido: true },
        ESTADO,
      ],
    },
    {
      id: 'landing-perfil', api: 'landing', ruta: '/perfil', titulo: 'Perfil', unico: true,
      campos: [
        { nombre: 'saludo', etiqueta: 'Saludo', tipo: 'text', requerido: true },
        { nombre: 'titular', etiqueta: 'Titular', tipo: 'text', requerido: true },
        { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'textarea', requerido: true },
        { nombre: 'foto', etiqueta: 'Foto', tipo: 'text', ayuda: 'Ruta dentro del sitio, ej. Presentacion.jpg' },
        { nombre: 'boton_texto', etiqueta: 'Texto del botón', tipo: 'text', requerido: true },
      ],
    },
    {
      id: 'landing-lenguajes', api: 'landing', ruta: '/lenguajes', titulo: 'Lenguajes', singular: 'lenguaje', nuevo: 'Nuevo lenguaje',
      columnas: [
        { campo: 'nombre', etiqueta: 'Nombre' },
        { campo: 'icono', etiqueta: 'Icono' },
        { campo: 'estado', etiqueta: 'Estado', tipo: 'estado' },
      ],
      campos: [
        { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'text', requerido: true },
        { nombre: 'icono', etiqueta: 'Icono', tipo: 'text', ayuda: 'Ruta dentro del sitio, ej. Java.webp' },
        ESTADO,
      ],
    },
    {
      id: 'landing-proyectos', api: 'landing', ruta: '/proyectos', titulo: 'Proyectos', singular: 'proyecto', nuevo: 'Nuevo proyecto',
      columnas: [
        { campo: 'titulo', etiqueta: 'Título' },
        { campo: 'descripcion', etiqueta: 'Descripción', tipo: 'largo' },
        { campo: 'tecnologias', etiqueta: 'Tecnologías', tipo: 'tags' },
        { campo: 'estado', etiqueta: 'Estado', tipo: 'estado' },
      ],
      campos: [
        { nombre: 'titulo', etiqueta: 'Título', tipo: 'text', requerido: true },
        { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'textarea', requerido: true },
        { nombre: 'tecnologias', etiqueta: 'Tecnologías', tipo: 'tags', ayuda: 'Separadas por comas: HTML, CSS, JavaScript' },
        ESTADO,
      ],
    },
    {
      id: 'landing-eventos', api: 'landing', ruta: '/eventos', titulo: 'Eventos', singular: 'evento', nuevo: 'Nuevo evento',
      columnas: [
        { campo: 'etiqueta', etiqueta: 'Etiqueta' },
        { campo: 'titulo', etiqueta: 'Título' },
        { campo: 'descripcion', etiqueta: 'Descripción', tipo: 'largo' },
        { campo: 'estado', etiqueta: 'Estado', tipo: 'estado' },
      ],
      campos: [
        { nombre: 'etiqueta', etiqueta: 'Etiqueta', tipo: 'text', requerido: true, ayuda: 'Ej. Evento académico' },
        { nombre: 'titulo', etiqueta: 'Título', tipo: 'text', requerido: true },
        { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'textarea', requerido: true },
        { nombre: 'imagen', etiqueta: 'Imagen', tipo: 'text', ayuda: 'Ruta dentro del sitio, ej. EventoPlayera.jpg' },
        ESTADO,
      ],
    },
    {
      id: 'landing-certificaciones', api: 'landing', ruta: '/certificaciones', titulo: 'Certificaciones', singular: 'certificación', nuevo: 'Nueva certificación',
      columnas: [
        { campo: 'anio', etiqueta: 'Año' },
        { campo: 'titulo', etiqueta: 'Título' },
        { campo: 'emisor', etiqueta: 'Emisor' },
        { campo: 'estado', etiqueta: 'Estado', tipo: 'estado' },
      ],
      campos: [
        { nombre: 'titulo', etiqueta: 'Título', tipo: 'text', requerido: true },
        { nombre: 'emisor', etiqueta: 'Emisor', tipo: 'text', requerido: true },
        { nombre: 'anio', etiqueta: 'Año', tipo: 'number', requerido: true, predeterminado: () => new Date().getFullYear() },
        ESTADO,
      ],
    },
  ];

  const MENU = [
    { grupo: 'Blog', api: 'blog' },
    { grupo: 'Landing', api: 'landing' },
  ];

  // --- Utilidades ---------------------------------------------------------------
  const $ = (sel) => document.querySelector(sel);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fecha = (iso) => {
    const d = new Date(`${iso}T00:00:00`);
    return isNaN(d) ? iso : d.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  function aviso(texto, malo = false) {
    const t = document.createElement('div');
    t.className = `toast${malo ? ' mal' : ''}`;
    t.textContent = texto;
    $('#toasts').append(t);
    setTimeout(() => t.remove(), 3500);
  }

  async function llamar(api, ruta, { metodo = 'GET', cuerpo } = {}) {
    let r;
    try {
      r = await fetch(APIS[api].url + ruta, {
        method: metodo,
        headers: cuerpo ? { 'Content-Type': 'application/json' } : {},
        body: cuerpo ? JSON.stringify(cuerpo) : undefined,
      });
    } catch {
      throw { sinConexion: true, api };
    }
    const datos = await r.json().catch(() => null);
    if (!r.ok) throw { status: r.status, datos };
    return datos;
  }

  const seccionPorId = (id) => SECCIONES.find((s) => s.id === id);

  // --- Vista previa ---------------------------------------------------------------------------------------
  // Abre el sitio real (?preview=1) en un modal o en otra pestaña y le manda por postMessage lo que hay
  // en el editor en este momento, sin guardar ni publicar. El sitio no envía métricas en ese modo.
  const SITIOS = {
    blog: window.CMS_SITIO_BLOG || `http://${host}:8081`,
    landing: window.CMS_SITIO_LANDING || `http://${host}:8082`,
  };
  let previa = null; // { api, fuente, origen, marco, pestana }

  function enviarPrevia() {
    if (!previa) return;
    const mensaje = { tipo: 'cms-preview', ...previa.fuente() };
    const destinos = [previa.marco?.contentWindow, previa.pestana && !previa.pestana.closed ? previa.pestana : null];
    destinos.forEach((v) => v?.postMessage(mensaje, previa.origen));
  }

  function cerrarPrevia() {
    $('#previa')?.remove();
    previa = null;
  }

  function abrirPrevia(api, fuente) {
    cerrarPrevia();
    const url = `${SITIOS[api]}/?preview=1`;
    const modal = document.createElement('div');
    modal.className = 'previa';
    modal.id = 'previa';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-label', 'Vista previa');
    modal.innerHTML = `
      <div class="previa-barra">
        <strong>Vista previa · ${esc(APIS[api].nombre)}</strong>
        <span class="previa-nota">Sin guardar ni publicar</span>
        <div class="segmento" role="group" aria-label="Dispositivo">
          <button type="button" data-disp="escritorio" aria-pressed="true">Escritorio</button>
          <button type="button" data-disp="movil" aria-pressed="false">Móvil</button>
        </div>
        <button type="button" class="btn btn-sec btn-chico" data-pestana>Abrir en pestaña</button>
        <button type="button" class="btn btn-chico" data-cerrar-previa>Cerrar</button>
      </div>
      <div class="previa-escenario" data-disp-actual="escritorio">
        <iframe class="previa-marco" title="Vista previa del sitio" src="${esc(url)}"></iframe>
      </div>`;
    document.body.append(modal);
    previa = { api, fuente, origen: new URL(url).origin, marco: modal.querySelector('iframe'), pestana: null };
    previa.marco.addEventListener('load', enviarPrevia);
    modal.addEventListener('click', (e) => {
      if (e.target.closest('[data-cerrar-previa]')) return cerrarPrevia();
      const d = e.target.closest('[data-disp]');
      if (d) {
        modal.querySelector('.previa-escenario').dataset.dispActual = d.dataset.disp;
        modal.querySelectorAll('[data-disp]').forEach((b) => b.setAttribute('aria-pressed', String(b === d)));
      }
      if (e.target.closest('[data-pestana]')) {
        previa.pestana = window.open(url, 'cms-vista-previa');
        if (!previa.pestana) aviso('El navegador bloqueó la pestaña nueva.', true);
      }
    });
  }

  // El sitio avisa cuando está listo para recibir el contenido (modal o pestaña).
  window.addEventListener('message', (e) => {
    if (!previa || e.data?.tipo !== 'cms-preview-listo') return;
    if (e.source === previa.marco?.contentWindow || e.source === previa.pestana) enviarPrevia();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrarPrevia(); });

  // --- Errores de validación de la API (422) ------------------------------------------
  function traducir(err) {
    const ctx = err.ctx || {};
    switch (err.type) {
      case 'missing': return 'Campo obligatorio.';
      case 'obligatorio': return 'Obligatorio para publicar. Mientras tanto puedes dejarlo como borrador.';
      case 'string_too_short': return ctx.min_length > 1 ? `Escribe al menos ${ctx.min_length} caracteres.` : 'Campo obligatorio.';
      case 'string_too_long': return `Máximo ${ctx.max_length} caracteres.`;
      case 'greater_than_equal': return `Debe ser ${ctx.ge} o mayor.`;
      case 'less_than_equal': return `Debe ser ${ctx.le} o menor.`;
      case 'too_long': return `Máximo ${ctx.max_length} elementos.`;
      case 'literal_error': return 'Elige una opción válida.';
      default: return 'Valor no válido.';
    }
  }

  function mostrarErrores(contenedor, errorGeneral, e) {
    contenedor.querySelectorAll('.campo').forEach((c) => {
      c.classList.remove('con-error');
      c.querySelector('.msg-error')?.remove();
    });
    errorGeneral.hidden = true;
    if (e.sinConexion) {
      errorGeneral.textContent = `No hay conexión con la API de ${APIS[e.api].nombre}. ¿Está encendida?`;
      errorGeneral.hidden = false;
      return;
    }
    const lista = Array.isArray(e.datos?.detail) ? e.datos.detail : null;
    if (!lista) {
      errorGeneral.textContent = typeof e.datos?.detail === 'string' ? e.datos.detail : `Error ${e.status ?? ''} al guardar.`;
      errorGeneral.hidden = false;
      return;
    }
    let primero = null;
    for (const err of lista) {
      const campo = contenedor.querySelector(`.campo[data-campo="${err.loc[err.loc.length - 1]}"]`);
      if (!campo) { errorGeneral.textContent = traducir(err); errorGeneral.hidden = false; continue; }
      campo.classList.add('con-error');
      if (!campo.querySelector('.msg-error')) {
        const m = document.createElement('span');
        m.className = 'msg-error';
        m.textContent = traducir(err);
        campo.append(m);
      }
      primero ??= campo;
    }
    primero?.querySelector('input, select, textarea')?.focus();
  }

  // --- Formularios generados a partir de los campos ---------------------------------------
  function htmlCampos(campos, valores = {}) {
    return campos.map((c) => {
      let v = valores[c.nombre];
      if (v === undefined || v === null) v = c.predeterminado ? c.predeterminado() : (c.tipo === 'estado' ? 'publicado' : '');
      if (c.tipo === 'tags') v = Array.isArray(v) ? v.join(', ') : v;
      const id = `f-${c.nombre}`;
      let control;
      if (c.tipo === 'textarea') control = `<textarea id="${id}" name="${c.nombre}">${esc(v)}</textarea>`;
      else if (c.tipo === 'estado') control = `<select id="${id}" name="${c.nombre}">
        <option value="publicado"${v === 'publicado' ? ' selected' : ''}>Publicado</option>
        <option value="borrador"${v === 'borrador' ? ' selected' : ''}>Borrador</option></select>`;
      else {
        const tipo = { date: 'date', number: 'number' }[c.tipo] || 'text';
        control = `<input id="${id}" name="${c.nombre}" type="${tipo}" value="${esc(v)}" autocomplete="off">`;
      }
      return `<div class="campo" data-campo="${c.nombre}">
        <label for="${id}">${esc(c.etiqueta)}${c.requerido ? ' <i>*</i>' : ''}</label>
        ${control}${c.ayuda ? `<small>${esc(c.ayuda)}</small>` : ''}</div>`;
    }).join('');
  }

  function leerCampos(form, campos) {
    const salida = {};
    for (const c of campos) {
      const v = form.elements[c.nombre].value.trim();
      if (c.tipo === 'tags') salida[c.nombre] = v ? v.split(',').map((t) => t.trim()).filter(Boolean) : [];
      else if (c.tipo === 'number') salida[c.nombre] = v === '' ? null : Number(v);
      else salida[c.nombre] = v === '' && !c.requerido ? null : v;
    }
    return salida;
  }

  // --- Estado de las APIs y menú ------------------------------------------------------------
  const cuentas = {};

  async function actualizarEstadoApis() {
    const filas = await Promise.all(Object.entries(APIS).map(async ([api, { nombre, url }]) => {
      try { await llamar(api, '/'); return `<span><i class="punto ok"></i>${nombre} · ${esc(url.replace('http://', ''))}</span>`; }
      catch { return `<span><i class="punto mal"></i>${nombre} sin conexión</span>`; }
    }));
    $('#estadoApis').innerHTML = filas.join('');
  }

  async function actualizarCuentas() {
    await Promise.all(SECCIONES.filter((s) => !s.unico).map(async (s) => {
      try { cuentas[s.id] = (await llamar(s.api, `${s.ruta}?limite=500`)).length; }
      catch { cuentas[s.id] = null; }
    }));
    pintarMenu();
  }

  function pintarMenu() {
    const actual = (location.hash.slice(1) || SECCIONES[0].id).split('/')[0];
    let html = '';
    for (const { grupo, api } of MENU) {
      html += `<p class="grupo">${grupo}</p>`;
      for (const s of SECCIONES.filter((x) => x.api === api)) {
        const n = cuentas[s.id];
        html += `<button class="enlace${s.id === actual ? ' activo' : ''}" data-ir="${s.id}">
          <span>${esc(s.titulo)}</span>${n != null ? `<span class="cuenta">${n}</span>` : ''}</button>`;
      }
    }
    html += `<p class="grupo">Herramientas</p>
      <button class="enlace${actual === 'exportar' ? ' activo' : ''}" data-ir="exportar"><span>Exportar contenido</span></button>`;
    $('#menu').innerHTML = html;
  }

  // --- Vistas ----------------------------------------------------------------------------------
  function encabezado(miga, titulo, acciones = '') {
    $('#miga').textContent = miga;
    $('#titulo').textContent = titulo;
    $('#acciones').innerHTML = acciones;
  }

  function sinConexion(api) {
    return `<div class="tabla-caja"><div class="vacio"><strong>Sin conexión con la API de ${APIS[api].nombre}</strong>
      Revisa que esté encendida en ${esc(APIS[api].url)} y vuelve a intentarlo.<br><br>
      <button class="btn btn-sec" data-reintentar>Reintentar</button></div></div>`;
  }

  // Respaldo local: cada cambio se copia aquí al instante, por si se cierra o recarga la página
  // antes de que el autoguardado llegue a la API.
  const PREFIJO = 'cms:';
  const leerRespaldo = (clave) => { try { return JSON.parse(localStorage.getItem(clave)); } catch { return null; } };
  const guardarRespaldo = (clave, valor) => { try { localStorage.setItem(clave, JSON.stringify(valor)); } catch { /* sin almacenamiento */ } };
  const borrarRespaldo = (clave) => { try { localStorage.removeItem(clave); } catch { /* sin almacenamiento */ } };
  const respaldosDe = (prefijo) => {
    try { return Object.keys(localStorage).filter((k) => k.startsWith(`${PREFIJO}${prefijo}/`)); } catch { return []; }
  };

  async function crearBorrador(s) {
    const cuerpo = {};
    for (const c of s.campos) {
      if (c.tipo === 'estado') cuerpo[c.nombre] = 'borrador';
      else if (c.tipo === 'tags') cuerpo[c.nombre] = [];
      else if (c.predeterminado) cuerpo[c.nombre] = c.predeterminado();
      else cuerpo[c.nombre] = c.requerido ? '' : null;
    }
    try {
      const nuevo = await llamar(s.api, s.ruta, { metodo: 'POST', cuerpo });
      location.hash = `${s.id}/${nuevo.id}`; // el borrador ya existe en la API: recargar no pierde nada
    } catch (e) {
      aviso(e.sinConexion ? `Sin conexión con la API de ${APIS[s.api].nombre}.` : 'No se pudo crear.', true);
    }
  }

  async function vistaLista(s) {
    encabezado(APIS[s.api].nombre, s.titulo, `<button class="btn" data-nuevo>${esc(s.nuevo)}</button>`);
    const pendientes = respaldosDe(`${s.api}${s.ruta}`);
    $('#vista').innerHTML = `
      ${pendientes.length ? `<div class="aviso-recuperar"><strong>Hay cambios sin guardar en este equipo.</strong>
        ${pendientes.map((k) => `<button class="btn btn-sec btn-chico" data-recuperar="${esc(k.split('/').pop())}">Recuperar #${esc(k.split('/').pop())}</button>`).join(' ')}</div>` : ''}
      <div class="herramientas">
        <input type="search" id="buscar" placeholder="Buscar en ${esc(s.titulo.toLowerCase())}…" aria-label="Buscar">
        <select id="filtroEstado" aria-label="Filtrar por estado">
          <option value="">Todos los estados</option><option value="publicado">Publicados</option><option value="borrador">Borradores</option>
        </select>
      </div>
      <div class="tabla-caja" id="tabla"></div>`;

    let filas = [];
    const celda = (c, f) => {
      const v = f[c.campo];
      if (c.tipo === 'estado') return `<td><span class="insignia ${esc(v)}">${v === 'publicado' ? 'Publicado' : 'Borrador'}</span></td>`;
      if (c.tipo === 'tags') return `<td>${(v || []).map((t) => `<span class="etiqueta">${esc(t)}</span>`).join('') || '—'}</td>`;
      if (c.tipo === 'fecha') return `<td style="white-space:nowrap">${esc(fecha(v))}</td>`;
      if (c.tipo === 'largo') return `<td class="texto-largo"><div class="recorte">${esc(v)}</div></td>`;
      if (v === '' || v == null) {
        return ['titulo', 'nombre'].includes(c.campo) ? '<td><em class="sin-titulo">(Sin título)</em></td>' : '<td>—</td>';
      }
      return `<td>${esc(v)}</td>`;
    };

    const pintar = async () => {
      const params = new URLSearchParams({ limite: 500 });
      if ($('#buscar').value.trim()) params.set('q', $('#buscar').value.trim());
      if ($('#filtroEstado').value) params.set('estado', $('#filtroEstado').value);
      try {
        filas = await llamar(s.api, `${s.ruta}?${params}`);
      } catch (e) {
        $('#tabla').innerHTML = e.sinConexion ? sinConexion(s.api) : `<div class="vacio"><strong>No se pudo cargar</strong>Error ${e.status}</div>`;
        return;
      }
      if (!filas.length) {
        const filtrando = params.has('q') || params.has('estado');
        $('#tabla').innerHTML = `<div class="vacio"><strong>${filtrando ? 'Sin resultados' : `Aún no hay ${esc(s.titulo.toLowerCase())}`}</strong>
          ${filtrando ? 'Prueba con otra búsqueda o filtro.' : `Crea el primero con «${esc(s.nuevo)}».`}</div>`;
        return;
      }
      $('#tabla').innerHTML = `<table><thead><tr>${s.columnas.map((c) => `<th>${esc(c.etiqueta)}</th>`).join('')}<th></th></tr></thead>
        <tbody>${filas.map((f) => `<tr class="fila-clic" data-editar="${f.id}">${s.columnas.map((c) => celda(c, f)).join('')}
          <td class="fila-acciones"><button class="btn btn-sec btn-chico" data-editar="${f.id}">Editar</button>
          <button class="btn btn-peligro btn-chico" data-eliminar="${f.id}">Eliminar</button></td></tr>`).join('')}</tbody></table>`;
    };

    let temporizador;
    $('#buscar').addEventListener('input', () => { clearTimeout(temporizador); temporizador = setTimeout(pintar, 250); });
    $('#filtroEstado').addEventListener('change', pintar);

    $('#acciones').onclick = (e) => { if (e.target.closest('[data-nuevo]')) crearBorrador(s); };
    $('#vista').onclick = async (e) => {
      const el = e.target.closest('[data-eliminar]');
      const ed = e.target.closest('[data-editar]');
      const rec = e.target.closest('[data-recuperar]');
      if (e.target.closest('[data-reintentar]')) { actualizarEstadoApis(); pintar(); return; }
      if (rec) { location.hash = `${s.id}/${rec.dataset.recuperar}`; return; }
      if (el) {
        const f = filas.find((x) => x.id === Number(el.dataset.eliminar));
        const nombre = f.titulo || f.nombre || '(sin título)';
        if (!confirm(`¿Eliminar ${s.singular} «${nombre}»? Esta acción no se puede deshacer.`)) return;
        try { await llamar(s.api, `${s.ruta}/${f.id}`, { metodo: 'DELETE' }); aviso(`Se eliminó «${nombre}».`); }
        catch (err) {
          // DELETE es idempotente: si ya no existía (404) el resultado final es el mismo.
          if (err.status === 404) aviso('Ese elemento ya no existía.');
          else return aviso('No se pudo eliminar.', true);
        }
        borrarRespaldo(`${PREFIJO}${s.api}${s.ruta}/${f.id}`);
        pintar(); actualizarCuentas();
        return;
      }
      if (ed) location.hash = `${s.id}/${ed.dataset.editar}`;
    };
    actualizarCuentas();
    await pintar();
  }

  // --- Editor con autoguardado ------------------------------------------------------------------
  // No hay botón «Guardar»: cada cambio se copia al instante en este equipo y se envía a la API
  // medio segundo después de dejar de escribir. La dirección (#seccion/id) apunta al registro, así
  // que al recargar vuelves exactamente al mismo lugar.
  let salirDelEditor = null;

  async function vistaEditor(s, id) {
    const ruta = id ? `${s.ruta}/${id}` : s.ruta;
    const clave = `${PREFIJO}${s.api}${ruta}`;
    const tieneEstado = s.campos.some((c) => c.tipo === 'estado');
    const campos = s.campos.filter((c) => c.tipo !== 'estado');
    const volver = () => { location.hash = s.unico ? SECCIONES[0].id : s.id; };

    encabezado(APIS[s.api].nombre, s.unico ? s.titulo : `Editar ${s.singular}`);
    $('#vista').innerHTML = '<div class="panel">Cargando…</div>';

    let registro;
    try {
      registro = await llamar(s.api, ruta);
    } catch (e) {
      if (e.status === 404) borrarRespaldo(clave);
      $('#vista').innerHTML = e.sinConexion ? sinConexion(s.api)
        : `<div class="tabla-caja"><div class="vacio"><strong>Este elemento ya no existe</strong>Pudo haberse eliminado.<br><br>
           <button class="btn btn-sec" data-volver>Volver a ${esc(s.titulo)}</button></div></div>`;
      $('#vista').onclick = (ev) => {
        if (ev.target.closest('[data-reintentar]')) { actualizarEstadoApis(); vistaEditor(s, id); }
        if (ev.target.closest('[data-volver]')) volver();
      };
      return;
    }

    // ¿Quedó algo sin enviar la última vez (página cerrada, recargada o API caída)? Se recupera.
    let datos = Object.fromEntries(s.campos.map((c) => [c.nombre, registro[c.nombre]]));
    const respaldo = leerRespaldo(clave);
    let recuperado = false;
    if (respaldo && respaldo.ts > Date.parse(registro.actualizado_en) && JSON.stringify(respaldo.datos) !== JSON.stringify(datos)) {
      datos = respaldo.datos;
      recuperado = true;
    } else if (respaldo) borrarRespaldo(clave);

    let estado = datos.estado;
    let estadoServidor = registro.estado;

    $('#vista').innerHTML = `<div class="editor">
      <div class="editor-barra">
        ${s.unico ? '' : '<button class="btn btn-sec btn-chico" data-volver>← Volver</button>'}
        <span class="guardado" id="guardado" data-e="ok"><i class="punto"></i><span id="guardadoTexto">Guardado</span></span>
        <div class="editor-acciones">
          ${tieneEstado ? `<div class="segmento" role="group" aria-label="Estado">
            <button type="button" data-estado="borrador">Borrador</button>
            <button type="button" data-estado="publicado">Publicado</button></div>` : ''}
          <button type="button" class="btn btn-sec btn-chico" data-previa>Vista previa</button>
          ${s.unico ? '' : '<button class="btn btn-peligro btn-chico" data-eliminar>Eliminar</button>'}
        </div>
      </div>
      <form class="documento" id="doc" novalidate>${htmlCampos(campos, datos)}
        <p class="error-general" id="errorDoc" hidden></p></form>
    </div>`;

    const form = $('#doc');
    const TEXTOS = {
      ok: 'Guardado',
      guardando: 'Guardando…',
      pendiente: 'Escribiendo…',
      offline: 'Sin conexión con la API. Tu avance está a salvo en este equipo; reintentando…',
      incompleto: 'No guardado en la API: completa los campos marcados. Tu avance está a salvo en este equipo.',
      error: 'No se pudo guardar.',
    };
    const marcar = (e, texto) => { $('#guardado').dataset.e = e; $('#guardadoTexto').textContent = texto || TEXTOS[e]; };
    const pintarEstado = () => {
      $('#vista').querySelectorAll('[data-estado]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.estado === estado)));
    };
    const ajustar = (t) => { t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 2}px`; };
    const limpiarErrores = () => mostrarErrores(form, $('#errorDoc'), { datos: { detail: [] } });
    const leer = () => {
      const valores = leerCampos(form, campos);
      return Object.fromEntries(s.campos.map((c) => [c.nombre, c.tipo === 'estado' ? estado : valores[c.nombre]]));
    };
    const vacio = () => {
      const d = leer();
      return !s.unico && estado === 'borrador' && campos.every((c) => (c.tipo === 'tags' ? !d[c.nombre].length
        : ['date', 'number'].includes(c.tipo) ? true : !d[c.nombre]));
    };

    pintarEstado();
    form.querySelectorAll('textarea').forEach(ajustar);

    let guardando = false; let otraVez = false; let sucio = false; let eliminado = false;
    let temporizador = null; let reintento = null;

    const programar = (espera) => {
      sucio = true;
      clearTimeout(temporizador);
      temporizador = setTimeout(guardar, espera);
    };

    async function guardar() {
      clearTimeout(temporizador); clearTimeout(reintento);
      if (eliminado) return;
      if (guardando) { otraVez = true; return; }
      guardando = true;
      marcar('guardando');
      const cuerpo = leer();
      try {
        await llamar(s.api, ruta, { metodo: 'PUT', cuerpo });
        estadoServidor = cuerpo.estado;
        if (!tieneEstado || cuerpo.estado === 'publicado') limpiarErrores();
        if (JSON.stringify(leer()) === JSON.stringify(cuerpo)) { sucio = false; borrarRespaldo(clave); marcar('ok'); }
        else otraVez = true; // se escribió algo mientras se guardaba
      } catch (e) {
        if (e.sinConexion) { marcar('offline'); reintento = setTimeout(guardar, 5000); }
        else if (e.status === 404) { eliminado = true; borrarRespaldo(clave); marcar('error', 'Este elemento ya no existe: se eliminó desde otro lugar.'); }
        else if (e.status === 422) {
          mostrarErrores(form, $('#errorDoc'), e);
          if (tieneEstado && cuerpo.estado === 'publicado' && estadoServidor !== 'publicado') {
            // No se pudo publicar: vuelve a borrador (se guarda tal cual) y se señala qué falta.
            estado = 'borrador'; pintarEstado();
            aviso('No se pudo publicar: faltan campos obligatorios.', true);
            otraVez = true;
          }
          marcar('incompleto');
        } else marcar('error');
      } finally {
        guardando = false;
        if (otraVez && !eliminado) { otraVez = false; setTimeout(guardar, 0); }
      }
    }

    form.addEventListener('submit', (e) => e.preventDefault());
    form.addEventListener('input', (e) => {
      if (e.target.tagName === 'TEXTAREA') ajustar(e.target);
      const campo = e.target.closest('.campo');
      campo?.classList.remove('con-error');
      campo?.querySelector('.msg-error')?.remove();
      guardarRespaldo(clave, { ts: Date.now(), datos: leer() });
      marcar('pendiente');
      programar(700);
      enviarPrevia();
    });

    $('#vista').onclick = async (e) => {
      if (e.target.closest('[data-reintentar]')) { actualizarEstadoApis(); return; }
      if (e.target.closest('[data-volver]')) return volver();
      if (e.target.closest('[data-previa]')) {
        return abrirPrevia(s.api, () => ({ coleccion: s.ruta.slice(1), unico: !!s.unico, id: registro.id, registro: leer() }));
      }
      const b = e.target.closest('[data-estado]');
      if (b && b.dataset.estado !== estado) {
        estado = b.dataset.estado; pintarEstado();
        guardarRespaldo(clave, { ts: Date.now(), datos: leer() });
        sucio = true; guardar();
      }
      if (e.target.closest('[data-eliminar]')) {
        if (!confirm(`¿Eliminar este ${s.singular}? Esta acción no se puede deshacer.`)) return;
        eliminado = true; clearTimeout(temporizador); clearTimeout(reintento);
        try { await llamar(s.api, ruta, { metodo: 'DELETE' }); aviso(`Se eliminó el ${s.singular}.`); }
        catch (err) { if (err.status !== 404) { eliminado = false; return aviso('No se pudo eliminar.', true); } }
        borrarRespaldo(clave);
        volver();
      }
    };

    // Ctrl+S: guardar ya, sin esperar.
    const atajo = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); guardar(); } };
    // Al cerrar o recargar la pestaña: avisa si algo está en vuelo y manda lo pendiente.
    const antesDeCerrar = (e) => { if (sucio && !eliminado) { e.preventDefault(); e.returnValue = ''; } };
    const alOcultar = () => {
      if (sucio && !eliminado) {
        fetch(APIS[s.api].url + ruta, { method: 'PUT', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(leer()) }).catch(() => {});
      }
    };
    document.addEventListener('keydown', atajo);
    window.addEventListener('beforeunload', antesDeCerrar);
    window.addEventListener('pagehide', alOcultar);

    salirDelEditor = async () => {
      document.removeEventListener('keydown', atajo);
      window.removeEventListener('beforeunload', antesDeCerrar);
      window.removeEventListener('pagehide', alOcultar);
      clearTimeout(temporizador); clearTimeout(reintento);
      salirDelEditor = null;
      if (eliminado) return;
      try {
        if (vacio()) { await llamar(s.api, ruta, { metodo: 'DELETE' }); borrarRespaldo(clave); } // borrador en blanco: no deja basura
        else if (sucio) await llamar(s.api, ruta, { metodo: 'PUT', cuerpo: leer() }).then(() => borrarRespaldo(clave));
      } catch { /* el respaldo local conserva lo escrito */ }
    };

    if (recuperado) {
      marcar('pendiente', 'Recuperamos lo que no se alcanzó a guardar. Guardando…');
      aviso('Recuperamos cambios que no se habían guardado.');
      programar(0);
    }
    if (!recuperado && campos.length && !datos[campos[0].nombre] && !s.unico) form.querySelector('input, textarea')?.focus();
  }

  function vistaExportar() {
    encabezado('Herramientas', 'Exportar contenido');
    $('#vista').innerHTML = `<div class="exportar-grid">${Object.entries(APIS).map(([api, { nombre }]) => `
      <div class="panel"><h3>${nombre}</h3>
        <p>Contenido publicado en formato JSON, listo para que el sitio estático lo lea. Los borradores no se incluyen.</p>
        <div class="modal-botones" style="justify-content:flex-start">
          <button class="btn" data-descargar="${api}">Descargar contenido-${api}.json</button>
          <button class="btn btn-sec" data-ver="${api}">Previsualizar</button></div>
        <pre class="vista-json" id="json-${api}" hidden></pre></div>`).join('')}</div>`;
    $('#vista').onclick = async (e) => {
      const d = e.target.closest('[data-descargar]');
      const v = e.target.closest('[data-ver]');
      const api = d?.dataset.descargar || v?.dataset.ver;
      if (!api) return;
      try {
        const texto = JSON.stringify(await llamar(api, '/exportar'), null, 2);
        if (v) { const pre = $(`#json-${api}`); pre.textContent = texto; pre.hidden = false; return; }
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
        a.download = `contenido-${api}.json`;
        a.click();
        URL.revokeObjectURL(a.href);
        aviso(`Se descargó contenido-${api}.json.`);
      } catch { aviso(`No hay conexión con la API de ${APIS[api].nombre}.`, true); }
    };
  }

  // --- Navegación ------------------------------------------------------------------------------------
  // #seccion  -> lista      #seccion/12 -> editor del registro 12      #landing-perfil -> editor del perfil
  async function mostrar() {
    cerrarPrevia();
    if (salirDelEditor) await salirDelEditor(); // guarda lo pendiente y descarta borradores en blanco
    const [id, registro] = (location.hash.slice(1) || SECCIONES[0].id).split('/');
    $('#lateral').classList.remove('abierto');
    pintarMenu();
    $('#vista').onclick = null;
    $('#acciones').onclick = null;
    if (id === 'exportar') return vistaExportar();
    const s = seccionPorId(id) || SECCIONES[0];
    if (s.unico) return vistaEditor(s, null);
    return registro ? vistaEditor(s, Number(registro)) : vistaLista(s);
  }

  $('#menu').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ir]');
    if (b) location.hash = b.dataset.ir;
  });
  $('#btnMenu').addEventListener('click', () => $('#lateral').classList.toggle('abierto'));
  window.addEventListener('hashchange', mostrar);

  pintarMenu();
  mostrar();
  actualizarEstadoApis();
  actualizarCuentas();
})();
