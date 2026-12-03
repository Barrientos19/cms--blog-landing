"""API del blog: administra los proyectos y las ideas que muestra Mi Blog.

Arranque:  python -m uvicorn blog_api.main:app --port 8001 --reload
Docs:      http://localhost:8001/docs
"""
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from common.crud import Recurso

from .schemas import IdeaIn, ProyectoIn

DB_POR_DEFECTO = Path(__file__).parent / "blog.db"

SEMILLA_PROYECTOS = [
    {
        "titulo": "Avistock",
        "descripcion": "Sistema de gestión avícola desarrollado como proyecto integrador en 3er cuatrimestre "
                       "(Ingeniería en Tecnologías de la Información e Innovación Digital). Permite el control "
                       "de inventario, ventas, mermas y pedidos en tiempo real.",
        "imagen": "Recursos/Avistock.png",
    },
    {
        "titulo": "Tutor de Ajedrez",
        "descripcion": "Proyecto personal de un tutor básico de ajedrez offline. Valida movimientos en un tablero "
                       "real, no olvida el estado de la partida y cuenta con diferentes modos de juego y "
                       "dificultad adaptativa.",
        "imagen": "Recursos/Ajedrez.png",
    },
    {
        "titulo": "Tutor de Inglés",
        "descripcion": "Proyecto personal diseñado para aprender inglés desde cero. Cuenta con diccionario, "
                       "lecciones, simulacros, tarjetas de estudio y control de velocidad de audio para "
                       "practicar la pronunciación.",
        "imagen": "Recursos/Ingles.png",
    },
]

SEMILLA_IDEAS = [
    {
        "titulo": "De Web a Aplicación de Android",
        "fecha": "2026-10-29",
        "resumen": "El siguiente gran paso para mis tutores de ajedrez e inglés es evolucionarlos de páginas web "
                   "locales a aplicaciones móviles completas, explorando herramientas como PWA y Capacitor.",
    },
    {
        "titulo": "Mis herramientas favoritas del año",
        "fecha": "2026-10-12",
        "resumen": "Una recopilación de las extensiones, editores de código y recursos de diseño que más he "
                   "utilizado recientemente.",
    },
]


def create_app(ruta_db=DB_POR_DEFECTO):
    app = FastAPI(
        title="API del Blog",
        version="1.0.0",
        description="Servicio REST (nivel 2 de Richardson) que administra el contenido del blog. "
                    "No sirve páginas a los visitantes: eso lo hace el sitio estático.",
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["ETag", "Location"],
    )

    proyectos = Recurso(ruta_db, "/proyectos", "proyectos", ProyectoIn,
                        buscar=("titulo", "descripcion"), semilla=SEMILLA_PROYECTOS)
    ideas = Recurso(ruta_db, "/ideas", "ideas", IdeaIn,
                    buscar=("titulo", "resumen"), orden="fecha DESC, id DESC", semilla=SEMILLA_IDEAS)
    app.include_router(proyectos.router)
    app.include_router(ideas.router)

    @app.get("/", tags=["sistema"], summary="Estado del servicio")
    def raiz():
        return {"servicio": "blog", "version": "1.0.0", "docs": "/docs"}

    @app.get("/exportar", tags=["sistema"], summary="Contenido publicado, listo para el sitio estático")
    def exportar():
        return {"proyectos": proyectos.leer(solo_publicados=True), "ideas": ideas.leer(solo_publicados=True)}

    return app


app = create_app()
