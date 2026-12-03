"""CRUD REST genérico sobre SQLite.

Cada recurso se declara con un esquema Pydantic de entrada; de él se derivan
la tabla, el esquema de salida (con id y marcas de tiempo) y las rutas.

Semántica HTTP aplicada (nivel 2 del modelo de Richardson):
  GET     seguro e idempotente; con ETag para validar caché (304)
  POST    crea; responde 201 con cabecera Location
  PUT     reemplaza el recurso completo; idempotente
  DELETE  idempotente: 200 la primera vez, 404 las siguientes
"""
import hashlib
import json
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Query, Request, Response
from fastapi.encoders import jsonable_encoder
from pydantic import create_model

from .db import conexion


def _ahora():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def _modelo_salida(nombre, modelo_in):
    return create_model(
        f"{nombre}Salida",
        __base__=modelo_in,
        id=(int, ...),
        creado_en=(str, ...),
        actualizado_en=(str, ...),
    )


def _crear_tabla(conn, tabla, campos):
    columnas = ", ".join(campos)
    conn.execute(
        f"CREATE TABLE IF NOT EXISTS {tabla} ("
        f"id INTEGER PRIMARY KEY AUTOINCREMENT, {columnas}, "
        "creado_en TEXT NOT NULL, actualizado_en TEXT NOT NULL)"
    )


def _fila_a_dict(fila, campos_json):
    datos = dict(fila)
    for campo in campos_json:
        datos[campo] = json.loads(datos[campo]) if datos[campo] else []
    return datos


def _datos_a_fila(datos, campos_json):
    fila = datos.model_dump(mode="json")
    for campo in campos_json:
        fila[campo] = json.dumps(fila[campo], ensure_ascii=False)
    return fila


def _validar_etag(request, response, contenido):
    """Calcula el ETag del contenido; devuelve un 304 si el cliente ya lo tiene."""
    cuerpo = json.dumps(jsonable_encoder(contenido), sort_keys=True, ensure_ascii=False)
    etag = '"' + hashlib.sha256(cuerpo.encode()).hexdigest()[:20] + '"'
    cabeceras = {"ETag": etag, "Cache-Control": "no-cache"}
    if request.headers.get("if-none-match") == etag:
        return Response(status_code=304, headers=cabeceras)
    response.headers.update(cabeceras)
    return None


class Recurso:
    """Una colección REST (varios elementos) respaldada por una tabla."""

    def __init__(self, ruta_db, ruta, tabla, modelo_in, *, campos_json=(),
                 buscar=(), orden="id", semilla=()):
        self.ruta_db = ruta_db
        self.tabla = tabla
        self.campos = list(modelo_in.model_fields)
        self.campos_json = tuple(campos_json)
        self.orden = orden
        self.tiene_estado = "estado" in self.campos
        self._buscar = tuple(buscar)

        with conexion(ruta_db) as conn:
            _crear_tabla(conn, tabla, self.campos)
            hay_datos = conn.execute(f"SELECT COUNT(*) FROM {tabla}").fetchone()[0]
        if not hay_datos:
            for elemento in semilla:
                self._insertar(modelo_in(**elemento))

        self.router = self._construir(ruta, modelo_in)

    # --- acceso a datos -------------------------------------------------
    def _insertar(self, datos):
        fila = _datos_a_fila(datos, self.campos_json)
        fila["creado_en"] = fila["actualizado_en"] = _ahora()
        nombres = ", ".join(self.campos + ["creado_en", "actualizado_en"])
        marcas = ", ".join(f":{n}" for n in self.campos + ["creado_en", "actualizado_en"])
        with conexion(self.ruta_db) as conn:
            cur = conn.execute(f"INSERT INTO {self.tabla} ({nombres}) VALUES ({marcas})", fila)
            return cur.lastrowid

    def _obtener(self, id_):
        with conexion(self.ruta_db) as conn:
            fila = conn.execute(f"SELECT * FROM {self.tabla} WHERE id = ?", (id_,)).fetchone()
        return _fila_a_dict(fila, self.campos_json) if fila else None

    def leer(self, solo_publicados=False):
        """Todos los elementos; con solo_publicados omite los borradores."""
        sql = f"SELECT * FROM {self.tabla}"
        if solo_publicados and self.tiene_estado:
            sql += " WHERE estado = 'publicado'"
        sql += f" ORDER BY {self.orden}"
        with conexion(self.ruta_db) as conn:
            filas = conn.execute(sql).fetchall()
        return [_fila_a_dict(f, self.campos_json) for f in filas]

    # --- rutas ------------------------------------------------------------
    def _construir(self, ruta, modelo_in):
        nombre = ruta.strip("/")
        salida = _modelo_salida(nombre.capitalize(), modelo_in)
        router = APIRouter(prefix=ruta, tags=[nombre])
        no_encontrado = HTTPException(404, f"No existe ese elemento en /{nombre}")

        @router.get("", response_model=list[salida], summary=f"Listar {nombre}")
        def listar(
            request: Request,
            response: Response,
            estado: str | None = Query(None, description="borrador o publicado"),
            q: str | None = Query(None, description="Texto a buscar"),
            limite: int = Query(100, ge=1, le=500),
            desplazamiento: int = Query(0, ge=0),
        ):
            condiciones, parametros = [], {}
            if estado and self.tiene_estado:
                condiciones.append("estado = :estado")
                parametros["estado"] = estado
            if q and self._buscar:
                condiciones.append("(" + " OR ".join(f"{c} LIKE :q" for c in self._buscar) + ")")
                parametros["q"] = f"%{q}%"
            sql = f"SELECT * FROM {self.tabla}"
            if condiciones:
                sql += " WHERE " + " AND ".join(condiciones)
            sql += f" ORDER BY {self.orden} LIMIT :limite OFFSET :desplazamiento"
            parametros.update(limite=limite, desplazamiento=desplazamiento)
            with conexion(self.ruta_db) as conn:
                filas = conn.execute(sql, parametros).fetchall()
            elementos = [_fila_a_dict(f, self.campos_json) for f in filas]
            return _validar_etag(request, response, elementos) or elementos

        @router.get("/{id_}", response_model=salida, summary=f"Obtener uno de {nombre}")
        def obtener(id_: int, request: Request, response: Response):
            elemento = self._obtener(id_)
            if elemento is None:
                raise no_encontrado
            return _validar_etag(request, response, elemento) or elemento

        @router.post("", response_model=salida, status_code=201, summary=f"Crear en {nombre}")
        def crear(datos: modelo_in, response: Response):
            id_ = self._insertar(datos)
            response.headers["Location"] = f"{ruta}/{id_}"
            return self._obtener(id_)

        @router.put("/{id_}", response_model=salida, summary=f"Reemplazar uno de {nombre}")
        def reemplazar(id_: int, datos: modelo_in):
            if self._obtener(id_) is None:
                raise no_encontrado
            fila = _datos_a_fila(datos, self.campos_json)
            fila.update(id=id_, actualizado_en=_ahora())
            asignaciones = ", ".join(f"{c} = :{c}" for c in self.campos + ["actualizado_en"])
            with conexion(self.ruta_db) as conn:
                conn.execute(f"UPDATE {self.tabla} SET {asignaciones} WHERE id = :id", fila)
            return self._obtener(id_)

        @router.delete("/{id_}", summary=f"Eliminar uno de {nombre}")
        def eliminar(id_: int):
            with conexion(self.ruta_db) as conn:
                borrados = conn.execute(f"DELETE FROM {self.tabla} WHERE id = ?", (id_,)).rowcount
            if not borrados:
                raise no_encontrado  # idempotente: el estado final es el mismo
            return {"mensaje": "Eliminado", "id": id_}

        return router


class RecursoUnico:
    """Un recurso singleton (por ejemplo el perfil): solo GET y PUT sobre /ruta."""

    def __init__(self, ruta_db, ruta, tabla, modelo_in, *, semilla):
        self.ruta_db = ruta_db
        self.tabla = tabla
        self.campos = list(modelo_in.model_fields)

        with conexion(ruta_db) as conn:
            _crear_tabla(conn, tabla, self.campos)
            if not conn.execute(f"SELECT COUNT(*) FROM {tabla}").fetchone()[0]:
                fila = _datos_a_fila(modelo_in(**semilla), ())
                fila["creado_en"] = fila["actualizado_en"] = _ahora()
                fila["id"] = 1
                nombres = ", ".join(["id"] + self.campos + ["creado_en", "actualizado_en"])
                marcas = ", ".join(f":{n}" for n in ["id"] + self.campos + ["creado_en", "actualizado_en"])
                conn.execute(f"INSERT INTO {tabla} ({nombres}) VALUES ({marcas})", fila)

        nombre = ruta.strip("/")
        salida = _modelo_salida(nombre.capitalize(), modelo_in)
        router = APIRouter(prefix=ruta, tags=[nombre])

        @router.get("", response_model=salida, summary=f"Obtener {nombre}")
        def obtener(request: Request, response: Response):
            elemento = self.leer()
            return _validar_etag(request, response, elemento) or elemento

        @router.put("", response_model=salida, summary=f"Reemplazar {nombre}")
        def reemplazar(datos: modelo_in):
            fila = _datos_a_fila(datos, ())
            fila["actualizado_en"] = _ahora()
            asignaciones = ", ".join(f"{c} = :{c}" for c in self.campos + ["actualizado_en"])
            with conexion(self.ruta_db) as conn:
                conn.execute(f"UPDATE {self.tabla} SET {asignaciones} WHERE id = 1", fila)
            return self.leer()

        self.router = router

    def leer(self):
        with conexion(self.ruta_db) as conn:
            fila = conn.execute(f"SELECT * FROM {self.tabla} WHERE id = 1").fetchone()
        return dict(fila)
