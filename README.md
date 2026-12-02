# Atardecer

Escena en pixel art procedural con parallax vertical: cielo estrellado, atardecer, costa y una hoguera en la playa vista en primera persona. Todo se dibuja por código en un `<canvas>`, sin imágenes.

![Vista previa](preview.png)

## Ejecutar

```bash
npm install
npm run dev      # http://localhost:5174
npm run build    # genera dist/
```

## Cómo se usa

- **Scroll** para subir al cielo estrellado o bajar a la hoguera.
- **Clic en la llama** para avivarla. La hoguera dura 25 minutos y en los últimos 5 se va apagando. Para probarlo rápido: `?duracion=60`.
- **Frases**: aparecen al detenerse en el atardecer o en las estrellas. Se editan en `src/frases/atardecer.json` y `src/frases/estrellas.json` (lista de textos; `\n` separa los versos).

## Estructura

```
src/
  main.ts         capas, orden de dibujo y bucle
  config.ts       todas las constantes de diseño
  estado.ts       estado compartido (tiempo, scroll, ancho…)
  camara.ts       cámara suave según el scroll
  poema.ts        frases verso a verso
  frases/         los dos JSON de frases
  lib/            ruido, color y formas básicas
  escena/         cielo, astros, montañas, mar, playa, hoguera, noche, piernas
```

## Tecnologías

TypeScript · Canvas 2D · Vite · HTML · CSS
