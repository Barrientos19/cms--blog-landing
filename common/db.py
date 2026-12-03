"""Acceso mínimo a SQLite (librería estándar, sin ORM)."""
import sqlite3
from contextlib import contextmanager


@contextmanager
def conexion(ruta_db):
    """Abre una conexión, confirma al salir y siempre la cierra."""
    conn = sqlite3.connect(ruta_db)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()
