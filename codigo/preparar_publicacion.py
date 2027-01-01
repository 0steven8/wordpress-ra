"""Deja lista la carpeta experiencia-ra para publicarla en GitHub Pages.

1. Copia el contenido de las láminas desde WordPress a contenido.json.
2. Comprime laminas.mind en laminas.bin, para que cada teléfono descargue menos.
3. Cambia la versión de sw.js, para que los teléfonos reciban lo nuevo.

Uso: python preparar_publicacion.py   (con WordPress encendido)
"""
import gzip
import hashlib
import json
import re
import urllib.request
from pathlib import Path

ORIGEN = "http://localhost:8086/wp-json/experiencia-ra/v1/laminas"
WEB = Path(__file__).resolve().parent.parent / "experiencia-ra"

with urllib.request.urlopen(ORIGEN, timeout=30) as respuesta:
    datos = json.load(respuesta)
for lamina in datos["laminas"]:
    correctas = [o for o in lamina["pregunta"]["opciones"] if o["correcta"]]
    if len(lamina["partes"]) != 4 or len(correctas) != 1:
        raise SystemExit(f"Revisa la lámina {lamina['numero']}: necesita 4 partes y 1 respuesta correcta.")
copia = WEB / "contenido.json"
anterior = json.loads(copia.read_text(encoding="utf-8"))["laminas"] if copia.exists() else []
cambiadas = [n["titulo"] for n in datos["laminas"] if n not in anterior]
copia.write_text(json.dumps(datos, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")

mind = (WEB / "laminas.mind").read_bytes()
(WEB / "laminas.bin").write_bytes(gzip.compress(mind, 9, mtime=0))

sw = WEB / "sw.js"
codigo = sw.read_text(encoding="utf-8")
huella = hashlib.sha256()
for archivo in sorted(p for p in WEB.rglob("*") if p.is_file() and p != sw):
    huella.update(archivo.read_bytes())
sw.write_text(re.sub(r"wordpress-ra-\w+'", f"wordpress-ra-{huella.hexdigest()[:8]}'", codigo, count=1), encoding="utf-8", newline="\n")

print(f"{len(datos['laminas'])} láminas exportadas, versión {huella.hexdigest()[:8]}")
print("Láminas con texto nuevo: " + (", ".join(cambiadas) or "ninguna"))
