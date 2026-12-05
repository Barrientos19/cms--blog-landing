# CMS del Blog y la Landing

Dos APIs REST independientes (FastAPI + SQLite) y un CMS web que administra ambas.
El CMS **no entrega contenido a los visitantes**: solo administra. Los sitios (`sitios/blog` y
`sitios/landing`) leen de las APIs al cargar (`GET /exportar`, solo contenido publicado) con el
script `cms-contenido.js`. Si la API no responde, muestran el contenido fijo de su HTML.

| Servicio | Puerto | Docs interactivas |
|---|---|---|
| API del Blog | 8001 | http://localhost:8001/docs |
| API de la Landing | 8002 | http://localhost:8002/docs |
| CMS | 8080 | http://localhost:8080 |
| Sitio del Blog | 8081 | http://localhost:8081 |
| Sitio de la Landing | 8082 | http://localhost:8082 |
| Colector de métricas (repo del profe, aparte) | 8000 | http://localhost:8000/v1/query |

## Ejecutar

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
python -m pip install -r requirements.txt
python run.py                    # enciende las dos APIs y el CMS
```

Abre http://localhost:8080 (CMS). Edita algo y recarga los sitios en los puertos 8081 y 8082 para verlo reflejado. Las bases `blog.db` y `landing.db` se crean solas con el
contenido actual de tus dos sitios. Para borrar los cambios, apaga todo y elimina los `.db`.

Pruebas: `python -m pytest -q` (21 pruebas, usan bases temporales).

## Guardado automático (no se pierde nada)

El CMS no usa un formulario con botón «Guardar». Al pulsar **Nuevo** el borrador se crea en la
API de inmediato y se abre un editor cuya dirección apunta al registro (`#blog-proyectos/12`):

- **Autoguardado:** medio segundo después de dejar de escribir se envía a la API (también con `Ctrl+S`).
  El indicador de arriba muestra *Escribiendo… / Guardando… / Guardado*.
- **Respaldo local:** cada tecla se copia en el navegador. Si se cierra la pestaña, se recarga o la API
  está caída, al volver a abrir el registro se recupera lo escrito y se envía solo; la lista avisa si queda algo pendiente.
- **Sin conexión:** el editor avisa y reintenta cada 5 segundos hasta que la API responda.
- **Borradores incompletos:** un borrador puede guardarse a medias. Los campos obligatorios solo se exigen
  al **publicar**; si falta alguno, vuelve a borrador y se marca qué falta.
- Un borrador que se abre y se deja en blanco se elimina solo al salir.
- Los cambios sobre un elemento ya *publicado* se guardan en vivo.

## Vista previa

En el editor, **Vista previa** abre el sitio real (blog o landing) en un modal con lo que hay escrito en ese
momento, **sin guardar ni publicar**, y se actualiza al teclear. Incluye selector *Escritorio / Móvil* y
*Abrir en pestaña*. El sitio se abre con `?preview=1`: muestra el banner «Modo Vista Previa — Cambios sin
publicar» y **no envía métricas** al colector. Los sitios se buscan en los puertos 8081/8082; para otros
destinos define `window.CMS_SITIO_BLOG` / `window.CMS_SITIO_LANDING`.

## Endpoints

**API del Blog:** `/proyectos`, `/ideas`
**API de la Landing:** `/lenguajes`, `/proyectos`, `/eventos`, `/certificaciones`, y `/perfil` (recurso único: solo GET y PUT)

Cada colección admite:

| Método | Ruta | Respuesta |
|---|---|---|
| GET | `/recurso?q=&estado=&limite=&desplazamiento=` | 200 lista (con `ETag`; 304 si no cambió) |
| GET | `/recurso/{id}` | 200 · 404 |
| POST | `/recurso` | 201 + cabecera `Location` · 422 |
| PUT | `/recurso/{id}` | 200 reemplaza completo · 404 · 422 |
| DELETE | `/recurso/{id}` | 200 la primera vez · 404 después |

Además, cada API tiene `GET /` (estado) y `GET /exportar` (solo contenido con estado `publicado`).

## Decisiones de diseño (según el material de REST)

- **Nivel 2 de Richardson:** un URI por recurso y varios verbos HTTP con su semántica.
- **Idempotencia:** `PUT` repetido deja el mismo estado; `DELETE` responde 200 y luego 404 sin alterar nada más.
- **Seguridad:** los `GET` no modifican el servidor.
- **Caché:** `ETag` + `Cache-Control: no-cache`; el cliente revalida con `If-None-Match`.
- **Sin estado:** cada petición lleva todo lo necesario; no hay sesiones.
- **Pydantic:** esquema de entrada (`*In`) y de salida con `id` y marcas de tiempo; validación automática (422).
- **Sin autenticación en la versión 1** (el CMS corre en local). Siguiente paso natural: login con token.

## Estructura

```
common/        CRUD genérico y acceso a SQLite (lo comparten las dos APIs)
blog_api/      esquemas + datos iniciales + app del blog
landing_api/   esquemas + datos iniciales + app de la landing
cms/           panel web (HTML, CSS y JS sin dependencias)
sitios/        tu blog y tu landing, conectados a las APIs (cms-contenido.js)
metricas/      bootstrap del colector de métricas del profe + guía (ver metricas/README.md)
tests/         pruebas de ambas APIs
run.py         enciende todo
```
