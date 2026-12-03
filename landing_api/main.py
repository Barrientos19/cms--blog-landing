"""API de la landing profesional: perfil, lenguajes, proyectos, eventos y certificaciones.

Arranque:  python -m uvicorn landing_api.main:app --port 8002 --reload
Docs:      http://localhost:8002/docs
"""
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from common.crud import Recurso, RecursoUnico

from .schemas import CertificacionIn, EventoIn, LenguajeIn, PerfilIn, ProyectoIn

DB_POR_DEFECTO = Path(__file__).parent / "landing.db"

SEMILLA_PERFIL = {
    "saludo": "Hola, soy Carlos David Barrientos Marina",
    "titular": "Carlos Barrientos. Estudiante de la UP.",
    "descripcion": "Soy un estudiante de Ingeniería en Software.",
    "foto": "Presentacion.jpg",
    "boton_texto": "Ver mis proyectos",
}

SEMILLA_LENGUAJES = [
    {"nombre": "Java", "icono": "Java.webp"},
    {"nombre": "C++", "icono": "C++.webp"},
    {"nombre": "CSS", "icono": "CSS.webp"},
    {"nombre": "AWS", "icono": "AWS.webp"},
    {"nombre": "Python", "icono": "Python.webp"},
    {"nombre": "HTML", "icono": "HTML.webp"},
]

SEMILLA_PROYECTOS = [
    {
        "titulo": "Merca UP",
        "descripcion": "Desarrollar una página de tienda en línea enfocada en artículos electrónicos.",
        "tecnologias": ["HTML", "CSS", "JavaScript"],
    },
    {
        "titulo": "Bot de recordatorio",
        "descripcion": "Diseñar un bot en AWS conectado con Telegram para administrar un sistema y que te "
                       "notifique cuando el sistema sobrepase cierto límite específico.",
        "tecnologias": ["Amazon EC2", "Ubuntu Server", "Telegram API"],
    },
]

SEMILLA_EVENTOS = [
    {
        "etiqueta": "Evento de fútbol",
        "titulo": "La playera más grande de fútbol",
        "descripcion": "Creamos la playera de fútbol más grande de todas del 2026 en el estadio Víctor Manuel Reyna.",
        "imagen": "EventoPlayera.jpg",
    },
    {
        "etiqueta": "Evento académico",
        "titulo": "Presentación de Proyectos",
        "descripcion": "Vimos la presentación de los proyectos integradores de los alumnos de 5to cuatrimestre "
                       "probando sus trabajos.",
        "imagen": "ProyectoINT.jpg",
    },
]

SEMILLA_CERTIFICACIONES = [
    {"titulo": "AWS Certified OperatingSystemsBasics", "emisor": "Amazon Web Services (AWS)", "anio": 2025},
    {"titulo": "Cisco Packet Tracer", "emisor": "Scrum.org", "anio": 2024},
]


def create_app(ruta_db=DB_POR_DEFECTO):
    app = FastAPI(
        title="API de la Landing",
        version="1.0.0",
        description="Servicio REST (nivel 2 de Richardson) que administra el contenido de la landing profesional. "
                    "No sirve páginas a los visitantes: eso lo hace el sitio estático.",
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["ETag", "Location"],
    )

    perfil = RecursoUnico(ruta_db, "/perfil", "perfil", PerfilIn, semilla=SEMILLA_PERFIL)
    lenguajes = Recurso(ruta_db, "/lenguajes", "lenguajes", LenguajeIn,
                        buscar=("nombre",), semilla=SEMILLA_LENGUAJES)
    proyectos = Recurso(ruta_db, "/proyectos", "proyectos", ProyectoIn, campos_json=("tecnologias",),
                        buscar=("titulo", "descripcion"), semilla=SEMILLA_PROYECTOS)
    eventos = Recurso(ruta_db, "/eventos", "eventos", EventoIn,
                      buscar=("titulo", "descripcion", "etiqueta"), semilla=SEMILLA_EVENTOS)
    certificaciones = Recurso(ruta_db, "/certificaciones", "certificaciones", CertificacionIn,
                              buscar=("titulo", "emisor"), orden="anio DESC, id DESC",
                              semilla=SEMILLA_CERTIFICACIONES)
    for recurso in (perfil, lenguajes, proyectos, eventos, certificaciones):
        app.include_router(recurso.router)

    @app.get("/", tags=["sistema"], summary="Estado del servicio")
    def raiz():
        return {"servicio": "landing", "version": "1.0.0", "docs": "/docs"}

    @app.get("/exportar", tags=["sistema"], summary="Contenido publicado, listo para el sitio estático")
    def exportar():
        return {
            "perfil": perfil.leer(),
            "lenguajes": lenguajes.leer(solo_publicados=True),
            "proyectos": proyectos.leer(solo_publicados=True),
            "eventos": eventos.leer(solo_publicados=True),
            "certificaciones": certificaciones.leer(solo_publicados=True),
        }

    return app


app = create_app()
