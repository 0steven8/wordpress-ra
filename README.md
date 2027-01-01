# WordPress en realidad aumentada

Cinco láminas que explican el CMS WordPress. Se apunta la cámara del teléfono a una lámina y aparece una escena 3D con partes que se tocan y una pregunta que suma puntos. Un solo enlace sirve para las cinco: la escena depende de la lámina a la que se apunta. No hay que instalar nada.

**Abrir la experiencia:** https://0steven8.github.io/wordpress-ra/

1. Proyecta las láminas, ábrelas en otra pantalla o imprímelas: [láminas en PDF](laminas-wordpress-ra.pdf).
2. Abre el enlace en Chrome (Android) o Safari (iPhone) y pulsa "Abrir la cámara".
3. Apunta a una lámina. Sin cámara también se puede: pulsa "Ver sin cámara".

## Carpetas

| Carpeta | Contenido |
|---|---|
| `experiencia-ra/` | Página web de la experiencia y compilador de láminas |
| `eva-wordpress-ra/` | WordPress local con Docker, plugin propio y textos de las láminas |
| `codigo/` | Diseño de las láminas y preparación de cada publicación |

## WordPress local

Requiere Docker Desktop. En la carpeta `eva-wordpress-ra`, copia `.env.ejemplo` como `.env`, cambia las dos claves y ejecuta:

```
docker compose up -d
```

El sitio queda en http://localhost:8086. Al instalar, elige el idioma Español. Después activa el plugin "Experiencia de realidad aumentada" y carga los textos:

```
docker compose run --rm wp eval-file /contenido/cargar.php
```

## Créditos

Grupo Gamers. Entornos Virtuales de Aprendizaje, Ingeniería de Software, ESPOCH.

Usa [A-Frame](https://aframe.io) 1.8.0 y [MindAR](https://github.com/hiukim/mind-ar-js) 1.2.5 (licencia MIT), iconos de [Lucide](https://lucide.dev) (ISC) y la tipografía Montserrat (OFL). WordPress es una marca de la WordPress Foundation; este es un trabajo académico sin relación con ella.
