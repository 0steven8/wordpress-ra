#!/bin/sh
# Copia al repositorio público lo que se publica. Nunca copia .env.
# Uso: sh sincronizar.sh <carpeta del repositorio>
set -e
cd "$(dirname "$0")/.."
rm -rf "$1/experiencia-ra" "$1/codigo" "$1/eva-wordpress-ra"
mkdir -p "$1/eva-wordpress-ra"
cp -r experiencia-ra codigo "$1/"
# El informe, las guías y la exposición llevan datos del equipo: no se publican.
rm -rf "$1/codigo/guias" "$1/codigo/exposicion" "$1/codigo/informe.py" "$1/codigo/documento.py" "$1/codigo/word_a_pdf.ps1"
cp -r eva-wordpress-ra/compose.yaml eva-wordpress-ra/.env.ejemplo eva-wordpress-ra/plugin eva-wordpress-ra/contenido "$1/eva-wordpress-ra/"
cp "Láminas - WordPress en realidad aumentada.pdf" "$1/laminas-wordpress-ra.pdf"
