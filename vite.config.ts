// RESUMEN: configuración de Vite (el servidor de desarrollo y el build).
// El puerto queda fijo en 5173 porque la API solo acepta pedidos (CORS) desde localhost:5173
// y 127.0.0.1:5173. strictPort: true = si el 5173 está ocupado, Vite avisa con un error
// en vez de abrir la app en otro puerto (donde la API no respondería).
// build: al hacer "npm run build", las librerías (React, React Router, Zod) van en un archivo
// .js aparte del código de la app. Así ningún archivo pasa de 500 kB y el build no muestra
// la advertencia "Some chunks are larger than 500 kB" (la pauta pide build sin advertencias).
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          // Un "grupo" junta archivos en un mismo .js.
          // test: /node_modules/ = todo lo que viene de la carpeta node_modules (las librerías)
          // va al archivo "librerias-xxxx.js". El resto (nuestro código) queda en "index-xxxx.js".
          groups: [{ name: 'librerias', test: /node_modules/ }],
        },
      },
    },
  },
})
