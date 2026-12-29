# RESUMEN: receta para empaquetar la app en una imagen de Docker con el servidor web Nginx.
# Antes de construir la imagen hay que correr "npm run build" (crea la carpeta dist/).
# Construir:  docker build -t la-sobremesa .
# Ejecutar:   docker run --rm -p 5173:80 la-sobremesa   (y abrir http://localhost:5173)
# Se usa el puerto 5173 porque la API solo acepta pedidos (CORS) desde localhost:5173.

# Parte de la imagen oficial de Nginx (ya viene instalado y escucha en el puerto 80).
FROM nginx

# Reemplaza la configuración de Nginx por la nuestra (para las rutas de React Router).
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copia la app ya construida a la carpeta donde Nginx busca las páginas.
COPY dist/ /usr/share/nginx/html
