// RESUMEN: configuración de Vite (el servidor de desarrollo).
// El puerto queda fijo en 5173 porque la API solo acepta pedidos (CORS) desde localhost:5173
// y 127.0.0.1:5173. strictPort: true = si el 5173 está ocupado, Vite avisa con un error
// en vez de abrir la app en otro puerto (donde la API no respondería).
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
  },
})
