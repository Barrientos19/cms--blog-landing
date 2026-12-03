"""Enciende las dos APIs y el CMS con un solo comando:  python run.py

  API del Blog     http://localhost:8001  (docs en /docs)
  API de Landing   http://localhost:8002  (docs en /docs)
  CMS              http://localhost:8080
  Sitio del Blog   http://localhost:8081  (lee de la API del Blog)
  Sitio Landing    http://localhost:8082  (lee de la API de la Landing)
"""
import subprocess
import sys
import time

SERVICIOS = [
    ("API Blog", [sys.executable, "-m", "uvicorn", "blog_api.main:app", "--port", "8001"]),
    ("API Landing", [sys.executable, "-m", "uvicorn", "landing_api.main:app", "--port", "8002"]),
    ("CMS", [sys.executable, "-m", "http.server", "8080", "--directory", "cms"]),
    ("Sitio Blog", [sys.executable, "-m", "http.server", "8081", "--directory", "sitios/blog"]),
    ("Sitio Landing", [sys.executable, "-m", "http.server", "8082", "--directory", "sitios/landing"]),
]

procesos = [subprocess.Popen(cmd) for _, cmd in SERVICIOS]
print("\nListo. Abre el CMS en http://localhost:8080  (Ctrl+C para apagar todo)\n")
try:
    while all(p.poll() is None for p in procesos):
        time.sleep(1)
    print("Un servicio se detuvo (¿puerto ocupado?). Apagando el resto...")
except KeyboardInterrupt:
    pass
finally:
    for p in procesos:
        p.terminate()
    for p in procesos:
        p.wait()
