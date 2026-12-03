# Métricas: blog y landing con el colector del profe

El colector es el repo `metrics-navigation` de la organización de la clase. Tus dos sitios ya
llevan la **baliza** (`<script ... beacon.js>`) en su `<head>`:

| Sitio | Slug | Va a | Archivo |
|---|---|---|---|
| Blog | `blog` | GitHub Pages | `sitios/blog/index.html` |
| Landing | `landing` | Vercel | `sitios/landing/index.html` |

La baliza no usa cookies, anonimiza la IP y respeta «No rastrear». Cada sitio tiene su **clave
pública** (`pk_live_...`): solo sirve para escribir eventos, y el colector solo la acepta desde
los orígenes que declaras en `bootstrap.yaml`.

---

## ⚠️ Antes de nada: un parche de una línea en el colector

El `beacon.js` del profe envía con `navigator.sendBeacon`. Chrome exige entonces que el servidor
responda `Access-Control-Allow-Credentials: true`, y el colector no lo hace. Resultado: **desde
otro dominio (Pages, Vercel, `localhost:8081`) el navegador bloquea el envío** y no llega nada.
En su `/v1/demo` sí funciona porque es el mismo origen.

Arreglo en el repo del colector, `app/main.py`, dentro de `add_middleware(CORSMiddleware, ...)`:

```python
allow_credentials=True,
```

Ya está como parche: `metricas/colector-cors.patch` (`git apply colector-cors.patch` dentro del
repo del colector). Conviene avisarle al profe. Sin este cambio no hay datos.

---

## Probar en tu computadora

1. Clona el colector y prepáralo (Python 3.12+):

   ```powershell
   git clone https://github.com/C1-2026-UPCHIAPAS-Aplicaciones-Web/metrics-navigation
   cd metrics-navigation
   python -m venv .venv
   .\.venv\Scripts\activate
   pip install -e ".[dev]"
   git apply ..\cms_blog_landing\metricas\colector-cors.patch   # ajusta la ruta
   Copy-Item .env.example .env
   ```

2. Copia `metricas/bootstrap.yaml` a `config/mis-sitios.yaml` del colector y en su `.env` pon:

   ```dotenv
   BOOTSTRAP_FILE=config/mis-sitios.yaml
   CORS_ORIGINS=http://localhost:8080,http://localhost:8081,http://localhost:8082
   ```

3. Arranca el colector: `uvicorn app.main:app --port 8000` (queda en http://localhost:8000).
4. En otra terminal, en este proyecto: `python run.py`.
5. Abre http://localhost:8081 (blog) y http://localhost:8082 (landing), navega un poco y cierra la pestaña.
6. Mira los datos en http://localhost:8000/v1/query (GraphiQL):

   ```graphql
   {
     trafico(sitioSlug: "blog", desde: "2026-11-01T00:00:00Z", hasta: "2026-12-31T00:00:00Z") {
       pageviews sesiones visitantesUnicosEstimados
       porRuta { clave valor }
       porReferrer { clave valor }
     }
   }
   ```

Con `data-debug="true"` en el `<script>` la baliza imprime cada evento en la consola del navegador.

---

## Publicar (Pages + Vercel)

Las páginas publicadas son HTTPS, así que el colector también debe estar en **HTTPS** y encendido
24/7 (EC2 con nginx, o cualquier hosting que dé HTTPS). Un `http://localhost:8000` no sirve.

1. **Despliega el colector** (con el parche) y define en su entorno:
   - `APP_ENV=production`
   - `STORAGE=mongo` y `MONGO_URI=...` (con `memory` se borran los datos en cada reinicio)
   - `ADMIN_API_KEY` y `IP_HASH_SALT` **propios** (los valores por defecto son públicos)
   - `CORS_ORIGINS=https://TU-USUARIO.github.io,https://TU-PROYECTO.vercel.app`
2. **Edita `bootstrap.yaml`**: cambia `TU-USUARIO` / `TU-PROYECTO` y quita el comentario de las
   líneas marcadas «PRODUCCIÓN» (dominio y origen). Si el blog es un *project page*
   (`usuario.github.io/repo/`), activa también `path_prefix: /repo/`.
3. **Cambia el `src` de la baliza** en los dos HTML: de `http://localhost:8000` a la URL HTTPS del colector.
4. Sube el blog a Pages y la landing a Vercel.
5. Opcional, para pasar de `PROVISIONAL` a `VERIFICADO`: en Pages, una etiqueta
   `<meta name="metrics-site" content="TOKEN">`; en Vercel, `public/.well-known/metrics-verify.txt`.

## Lo que no mide la baliza

- **Bots y agentes de IA:** no ejecutan JavaScript. Eso necesita el canal *edge* (middleware de
  Vercel o logs de servidor); GitHub Pages no lo permite.
- El endpoint `GET /api/v1/documents/{id}/metrics` del colector devuelve **números fijos de
  ejemplo** (14520 vistas…) para cualquier documento. Para mostrar métricas reales en el CMS hay
  que usar la consulta `trafico` de GraphQL.
