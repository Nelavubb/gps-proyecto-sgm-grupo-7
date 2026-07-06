import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    // En Windows + Docker los eventos del sistema de archivos del host no
    // llegan al contenedor Linux, por lo que el HMR no detecta los cambios.
    // El polling fuerza a Vite a revisar los archivos periódicamente.
    watch: {
      usePolling: true,
      interval: 300,
    },
  },
})
