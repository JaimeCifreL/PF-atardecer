import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // rutas relativas en el build: así funciona aunque se publique en una subcarpeta
  // (por ejemplo https://jaimecifrel.github.io/PF-atardecer/)
  base: './',
  server: {
    port: 5174,
  },
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
})
