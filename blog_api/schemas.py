"""Esquemas de entrada de la API del blog.

`estado` va primero a propósito: los textos obligatorios solo se exigen al publicar
(ver common/tipos.py), de modo que un borrador puede guardarse a medias.
"""
from datetime import date

from pydantic import Field

from common.tipos import Base, Estado


class ProyectoIn(Base):
    estado: Estado = "publicado"
    titulo: str = Field(max_length=120)
    descripcion: str = Field(max_length=1000)
    imagen: str | None = Field(default=None, max_length=300, description="Ruta de la imagen, ej. Recursos/Avistock.png")
    enlace: str | None = Field(default=None, max_length=300)


class IdeaIn(Base):
    estado: Estado = "publicado"
    titulo: str = Field(max_length=150)
    fecha: date
    resumen: str = Field(max_length=1000)
