"""Esquemas de entrada de la API de la landing.

Donde hay `estado`, va primero a propósito: los textos obligatorios solo se exigen al
publicar (ver common/tipos.py), de modo que un borrador puede guardarse a medias.
El perfil no tiene borrador: siempre es contenido en vivo, por eso conserva min_length.
"""
from pydantic import Field

from common.tipos import Base, Estado


class PerfilIn(Base):
    saludo: str = Field(min_length=1, max_length=150)
    titular: str = Field(min_length=1, max_length=150)
    descripcion: str = Field(min_length=1, max_length=600)
    foto: str | None = Field(default=None, max_length=300)
    boton_texto: str = Field(min_length=1, max_length=60)


class LenguajeIn(Base):
    estado: Estado = "publicado"
    nombre: str = Field(max_length=60)
    icono: str | None = Field(default=None, max_length=300, description="Ruta del icono, ej. Java.webp")


class ProyectoIn(Base):
    estado: Estado = "publicado"
    titulo: str = Field(max_length=120)
    descripcion: str = Field(max_length=800)
    tecnologias: list[str] = Field(default_factory=list, max_length=12)


class EventoIn(Base):
    estado: Estado = "publicado"
    etiqueta: str = Field(max_length=60)
    titulo: str = Field(max_length=150)
    descripcion: str = Field(max_length=800)
    imagen: str | None = Field(default=None, max_length=300)


class CertificacionIn(Base):
    estado: Estado = "publicado"
    titulo: str = Field(max_length=150)
    emisor: str = Field(max_length=120)
    anio: int = Field(ge=1990, le=2100)
