# AGENTS.md

## What this repo is

Two independent FastAPI + SQLite REST APIs, a static CMS, and two public static sites:

- `blog_api/` — API del blog, port `8001`.
- `landing_api/` — API de la landing, port `8002`.
- `cms/` — panel de administración, port `8080`; no entrega contenido a visitantes.
- `sitios/blog/` y `sitios/landing/` — sitios públicos, ports `8081`/`8082`; leen
  `GET /exportar` (solo publicado) con `cms-contenido.js` y conservan el HTML fijo si la API falla.
- `metricas/` — guía, plantilla de bootstrap y parche CORS para el colector externo
  `metrics-navigation`. No forma parte del runtime de este repo.

Docs y textos de interfaz están en español; mantén ese idioma en código y comentarios nuevos.

## Commands

Run from the repo root:

```powershell
python -m venv .venv
.\.venv\Scripts\activate
python -m pip install -r requirements.txt
python run.py
python -m pytest -q                                     # full suite (21 tests)
python -m pytest tests/test_apis.py::test_etag_y_304 -q # single test
```

- `run.py` starts five processes: APIs `8001`/`8002`, CMS `8080`, sitios `8081`/`8082`.
  The APIs run without reload; for API work use
  `python -m uvicorn blog_api.main:app --port 8001 --reload` (same for `landing_api`).
- CMS and sites are plain HTML/CSS/JS served by `http.server`; there is no npm, bundler,
  or build step. Serve them with `run.py`, not `file://`.

## Architecture and gotchas

- The CMS screens are generated from the `SECCIONES` array in `cms/app.js` (fields, columns,
  menu, routes). Add/change collections there; `cms/index.html` is only the shell.
- Both APIs share `common/crud.py` (`Recurso`, `RecursoUnico`). Tables use
  `CREATE TABLE IF NOT EXISTS` and there are **no migrations**: after changing a Pydantic
  schema, stop the app and delete `blog_api/blog.db` / `landing_api/landing.db` to recreate
  the table and reseed it. `*.db` is gitignored.
- In schemas, `estado` must be the **first** field. `common/tipos.py` only enforces required
  text when `estado == "publicado"`, so drafts can store empty fields. `GET /exportar`
  omits drafts.
- `cms/app.js` hardcodes API URLs as `http://<current hostname>:8001` and `:8002`. The sites
  accept `window.CMS_API_BLOG` / `window.CMS_API_LANDING` overrides; the CMS does not.
- Tests use temporary SQLite DBs (`tests/test_apis.py`); importing `blog_api.main` /
  `landing_api.main` creates the default `.db` files, so delete them to reset seeds.
- Vista previa: `cms/app.js` (`abrirPrevia`) abre el sitio con `?preview=1` y le envía el registro del
  editor por `postMessage` (`cms-preview`; el sitio avisa con `cms-preview-listo`). `cms-contenido.js` lo
  mezcla con `/exportar` y pinta un banner. En ese modo un script inline en `index.html` bloquea
  `sendBeacon`/`fetch`/XHR hacia el colector; la etiqueta del beacon y sus `data-key` no se tocan.
- Beacon scripts live in `sitios/blog/index.html` and `sitios/landing/index.html`. For local
  metrics they point to `http://localhost:8000`; production requires an HTTPS collector.
  See `metricas/README.md` and `metricas/colector-cors.patch`.
