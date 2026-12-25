"""Simula a varias personas que abren la experiencia al mismo tiempo.

Cada persona descarga todos los archivos que necesita su teléfono, sin usar copias guardadas.
Mide la respuesta del servidor y de esta conexión, no la del wifi del aula.

Uso: python prueba_de_carga.py [personas]
"""
import http.client
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor

SERVIDOR, CARPETA = "0steven8.github.io", "/wordpress-ra/"
ARCHIVOS = [
    "", "estilos.css", "app.js", "escenas.js", "iconos.js", "contenido.json", "icono.svg", "laminas.bin",
    "fuentes/montserrat.woff2", "lib/aframe-1.8.0.min.js", "lib/mindar-image-aframe-1.2.5.js",
    *[f"laminas/lamina-{n}.jpg" for n in range(1, 6)],
]
personas = int(sys.argv[1]) if len(sys.argv) > 1 else 50
salida = threading.Barrier(personas)


def abrir(_):
    salida.wait()
    inicio, octetos, errores = time.perf_counter(), 0, 0
    conexion = http.client.HTTPSConnection(SERVIDOR, timeout=120)
    for archivo in ARCHIVOS:
        try:
            conexion.request("GET", CARPETA + archivo, headers={"Accept-Encoding": "gzip"})
            respuesta = conexion.getresponse()
            octetos += len(respuesta.read())
            errores += respuesta.status != 200
        except OSError:
            errores += 1
            conexion.close()
    conexion.close()
    return time.perf_counter() - inicio, octetos, errores


with ThreadPoolExecutor(personas) as grupo:
    resultados = list(grupo.map(abrir, range(personas)))
tiempos = sorted(r[0] for r in resultados)
print(f"Personas a la vez:      {personas}")
print(f"Archivos pedidos:       {personas * len(ARCHIVOS)}")
print(f"Archivos con error:     {sum(r[2] for r in resultados)}")
print(f"Descarga por persona:   {resultados[0][1] / 1048576:.2f} MB")
print(f"Descarga total:         {sum(r[1] for r in resultados) / 1048576:.0f} MB")
print(f"Tiempo más corto:       {tiempos[0]:.1f} s")
print(f"Tiempo medio:           {sum(tiempos) / personas:.1f} s")
print(f"Tiempo más largo:       {tiempos[-1]:.1f} s")
