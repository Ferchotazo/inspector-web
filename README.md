# inspector-web 🔎

Una extensión para Chrome que te muestra de un vistazo cómo está armada cualquier página para Google: título, descripción, encabezados, imágenes sin texto alternativo, links rotos, datos estructurados, robots.txt y todo eso.

Le puse un puntaje del 0 al 100 con lo que está bien y lo que falta, así no hace falta saber de SEO para darse cuenta qué mejorar.

## Cómo instalarla

Todavía no está en la tienda de Chrome, así que hay que cargarla a mano (es un minuto):

1. Arriba de todo en esta página: botón verde **Code** → **Download ZIP**, y lo descomprimís.
2. En Chrome entrá a `chrome://extensions`
3. Prendé el **Modo de desarrollador** (arriba a la derecha)
4. **Cargar descomprimida** → elegís la carpeta donde está el archivo `manifest.json`. Ojo que al descomprimir Windows suele meter una carpeta adentro de otra, tenés que elegir la de adentro.
5. Tocá el ícono del rompecabezas 🧩 y fijala para tenerla a mano

## Cómo se usa

Entrás a cualquier página y tocás la lupa. Arriba tenés las pestañas:

- **Resumen**: el puntaje, qué está bien y qué no, y lo que se ve al compartirla en redes. Con "Copiar informe" te llevás todo en texto.
- **Encabezados**: los H1, H2, etc. en forma de árbol
- **Imágenes**: podés filtrar las que no tienen alt o las que cargan "lazy"
- **Links**: internos, externos, nofollow, y un botón para buscar los rotos
- **Datos**: el JSON-LD de la página
- **Indexación**: robots, canónica, sitemaps, favicons
- **Herramientas**: accesos directos a PageSpeed, el validador de Google y otras, y botones para ver cómo queda la página en una pantalla más chica

## Cosas que no andan

- En las páginas internas de Chrome (`chrome://...`) y en la tienda de Chrome no funciona, eso lo bloquea Chrome.
- La búsqueda de links rotos en páginas con cientos de links tarda un rato.
