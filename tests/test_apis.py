"""Pruebas de las dos APIs contra una base SQLite temporal."""
import pytest
from fastapi.testclient import TestClient

from blog_api.main import create_app as app_blog
from landing_api.main import create_app as app_landing


@pytest.fixture
def blog(tmp_path):
    return TestClient(app_blog(tmp_path / "blog.db"))


@pytest.fixture
def landing(tmp_path):
    return TestClient(app_landing(tmp_path / "landing.db"))


NUEVO_PROYECTO_BLOG = {"titulo": "Proyecto nuevo", "descripcion": "Descripción", "estado": "borrador"}
NUEVA_IDEA = {"titulo": "Idea nueva", "fecha": "2026-10-30", "resumen": "Resumen"}


# --- arranque y datos iniciales -------------------------------------------
def test_raiz_de_ambas(blog, landing):
    assert blog.get("/").json()["servicio"] == "blog"
    assert landing.get("/").json()["servicio"] == "landing"


def test_datos_iniciales_del_blog(blog):
    assert len(blog.get("/proyectos").json()) == 3
    ideas = blog.get("/ideas").json()
    assert [i["fecha"] for i in ideas] == ["2026-10-29", "2026-10-12"]  # más reciente primero


def test_datos_iniciales_de_la_landing(landing):
    assert len(landing.get("/lenguajes").json()) == 6
    assert landing.get("/proyectos").json()[0]["tecnologias"] == ["HTML", "CSS", "JavaScript"]
    assert landing.get("/perfil").json()["boton_texto"] == "Ver mis proyectos"


# --- CRUD -------------------------------------------------------------------
def test_crear_devuelve_201_y_location(blog):
    r = blog.post("/proyectos", json=NUEVO_PROYECTO_BLOG)
    assert r.status_code == 201
    cuerpo = r.json()
    assert r.headers["Location"] == f"/proyectos/{cuerpo['id']}"
    assert cuerpo["titulo"] == "Proyecto nuevo" and "creado_en" in cuerpo


def test_obtener_y_404(blog):
    id_ = blog.post("/ideas", json=NUEVA_IDEA).json()["id"]
    assert blog.get(f"/ideas/{id_}").json()["titulo"] == "Idea nueva"
    assert blog.get("/ideas/9999").status_code == 404


def test_put_reemplaza_y_es_idempotente(blog):
    id_ = blog.post("/proyectos", json=NUEVO_PROYECTO_BLOG).json()["id"]
    cambio = {**NUEVO_PROYECTO_BLOG, "titulo": "Renombrado", "estado": "publicado"}
    primera = blog.put(f"/proyectos/{id_}", json=cambio).json()
    segunda = blog.put(f"/proyectos/{id_}", json=cambio).json()
    assert primera["titulo"] == segunda["titulo"] == "Renombrado"
    assert primera["estado"] == segunda["estado"] == "publicado"
    assert blog.put("/proyectos/9999", json=cambio).status_code == 404


def test_delete_es_idempotente_200_y_luego_404(blog):
    id_ = blog.post("/proyectos", json=NUEVO_PROYECTO_BLOG).json()["id"]
    assert blog.delete(f"/proyectos/{id_}").status_code == 200
    assert blog.delete(f"/proyectos/{id_}").status_code == 404
    assert blog.get(f"/proyectos/{id_}").status_code == 404


# --- validación -------------------------------------------------------------
@pytest.mark.parametrize("cuerpo", [
    {"titulo": "", "descripcion": "ok"},                          # publicado con título vacío
    {"titulo": "Válido"},                                         # falta descripción
    {"titulo": "Válido", "descripcion": "ok", "estado": "otro"},  # estado inválido
    {"titulo": "x" * 200, "descripcion": "ok"},                   # título demasiado largo
])
def test_validacion_422(blog, cuerpo):
    assert blog.post("/proyectos", json=cuerpo).status_code == 422


def test_borrador_puede_guardarse_incompleto(blog):
    vacio = {"estado": "borrador", "titulo": "", "descripcion": ""}
    r = blog.post("/proyectos", json=vacio)
    assert r.status_code == 201
    id_ = r.json()["id"]
    # se va completando con PUT (autoguardado)
    parcial = {**vacio, "titulo": "Mi proyecto a medias"}
    assert blog.put(f"/proyectos/{id_}", json=parcial).json()["titulo"] == "Mi proyecto a medias"
    # pero no se puede publicar incompleto, y el error señala el campo
    r = blog.put(f"/proyectos/{id_}", json={**parcial, "estado": "publicado"})
    assert r.status_code == 422
    err = r.json()["detail"][0]
    assert err["type"] == "obligatorio" and err["loc"][-1] == "descripcion"
    # el borrador guardado no se perdió ni salió publicado
    assert blog.get(f"/proyectos/{id_}").json()["estado"] == "borrador"
    assert id_ not in [p["id"] for p in blog.get("/exportar").json()["proyectos"]]
    # completo sí se publica
    ok = blog.put(f"/proyectos/{id_}", json={**parcial, "descripcion": "Listo", "estado": "publicado"})
    assert ok.status_code == 200


def test_borrador_de_cada_recurso_de_landing(landing):
    assert landing.post("/eventos", json={"estado": "borrador", "etiqueta": "", "titulo": "", "descripcion": ""}).status_code == 201
    assert landing.post("/lenguajes", json={"estado": "borrador", "nombre": ""}).status_code == 201
    assert landing.post("/proyectos", json={"estado": "borrador", "titulo": "", "descripcion": ""}).status_code == 201
    assert landing.post("/certificaciones", json={"estado": "borrador", "titulo": "", "emisor": "", "anio": 2026}).status_code == 201
    assert landing.post("/eventos", json={"etiqueta": "", "titulo": "t", "descripcion": "d"}).status_code == 422


def test_fecha_invalida(blog):
    assert blog.post("/ideas", json={**NUEVA_IDEA, "fecha": "ayer"}).status_code == 422


def test_anio_fuera_de_rango(landing):
    cert = {"titulo": "Curso", "emisor": "Alguien", "anio": 1800}
    assert landing.post("/certificaciones", json=cert).status_code == 422


# --- filtros, paginación y caché ----------------------------------------------
def test_filtros_busqueda_y_paginacion(blog):
    blog.post("/proyectos", json=NUEVO_PROYECTO_BLOG)  # borrador
    assert len(blog.get("/proyectos", params={"estado": "borrador"}).json()) == 1
    assert len(blog.get("/proyectos", params={"estado": "publicado"}).json()) == 3
    assert [p["titulo"] for p in blog.get("/proyectos", params={"q": "ajedrez"}).json()] == ["Tutor de Ajedrez"]
    assert len(blog.get("/proyectos", params={"limite": 2}).json()) == 2
    assert blog.get("/proyectos", params={"limite": 0}).status_code == 422


def test_etag_y_304(blog):
    primera = blog.get("/proyectos")
    etag = primera.headers["ETag"]
    assert primera.headers["Cache-Control"] == "no-cache"
    assert blog.get("/proyectos", headers={"If-None-Match": etag}).status_code == 304
    blog.post("/proyectos", json=NUEVO_PROYECTO_BLOG)
    cambiada = blog.get("/proyectos", headers={"If-None-Match": etag})
    assert cambiada.status_code == 200 and cambiada.headers["ETag"] != etag


# --- landing: recurso único y listas -------------------------------------------
def test_perfil_put_y_get(landing):
    perfil = landing.get("/perfil").json()
    cambio = {k: perfil[k] for k in ("saludo", "titular", "descripcion", "foto", "boton_texto")}
    cambio["titular"] = "Nuevo titular"
    assert landing.put("/perfil", json=cambio).json()["titular"] == "Nuevo titular"
    assert landing.get("/perfil").json()["titular"] == "Nuevo titular"
    assert landing.put("/perfil", json={"saludo": ""}).status_code == 422


def test_proyecto_landing_guarda_tecnologias_como_lista(landing):
    nuevo = {"titulo": "Portafolio", "descripcion": "Sitio", "tecnologias": ["Python", "FastAPI"]}
    creado = landing.post("/proyectos", json=nuevo).json()
    assert creado["tecnologias"] == ["Python", "FastAPI"]
    assert landing.get(f"/proyectos/{creado['id']}").json()["tecnologias"] == ["Python", "FastAPI"]


# --- exportación ------------------------------------------------------------------
def test_exportar_omite_borradores(blog, landing):
    blog.post("/proyectos", json=NUEVO_PROYECTO_BLOG)  # borrador
    exportado = blog.get("/exportar").json()
    assert len(exportado["proyectos"]) == 3 and len(exportado["ideas"]) == 2

    landing.post("/eventos", json={"etiqueta": "x", "titulo": "Borrador", "descripcion": "d", "estado": "borrador"})
    exp = landing.get("/exportar").json()
    assert set(exp) == {"perfil", "lenguajes", "proyectos", "eventos", "certificaciones"}
    assert len(exp["eventos"]) == 2


def test_cors_permite_al_cms(blog):
    r = blog.get("/proyectos", headers={"Origin": "http://localhost:8080"})
    assert r.headers["access-control-allow-origin"] == "*"
