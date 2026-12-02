import { ctx, estado } from '../estado'
import { ruidoFractal } from '../lib/ruido'

// Fábrica de cordilleras. La forma (la altura de cada columna) nunca cambia
// para un mismo ancho de pantalla, así que se calcula una sola vez y se guarda
// en `alturas` (una caché). Solo se recalcula si cambia el ancho.
export function montana(
  color: string,
  linea: number,       // altura media de la cresta
  alto: number,        // relleno sólido por debajo de la línea
  amplitud: number,
  frecuencia: number,
  semilla: number,
  octavas: number,
) {
  let alturas = new Int16Array(0)
  let anchoCalculado = -1

  function calcularAlturas() {
    alturas = new Int16Array(estado.ancho)
    for (let x = 0; x < estado.ancho; x++) {
      const xm = x - estado.ancho / 2
      alturas[x] = Math.round(amplitud * (ruidoFractal(xm * frecuencia, semilla, octavas) * 2 - 1))
    }
    anchoCalculado = estado.ancho
  }

  return (desplazamiento: number) => {
    if (anchoCalculado !== estado.ancho) calcularAlturas()

    ctx.fillStyle = color
    const base = linea + desplazamiento

    for (let x = 0; x < estado.ancho; x++) {
      const cima = base - alturas[x]
      ctx.fillRect(x, cima, 1, base + alto - cima)
    }
  }
}
