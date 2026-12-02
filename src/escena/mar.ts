import { MAR_Y, MAR_ALTO, BANDAS_MAR, BARCO_DX } from '../config'
import { ctx, estado, xDesdeCentro } from '../estado'
import { mezclar, rgbATexto } from '../lib/color'
import { azar, clamp01 } from '../lib/ruido'
import type { Degradado, RGB } from '../tipos'
import { lunaX, solX } from './astros'
import { factorNoche } from './noche'
import { MAR_CERCA, MAR_HORIZONTE, REFLEJO_LUNA, REFLEJO_SOL } from './paleta'

// azul propio, con solo un toque del color del horizonte
export function coloresMar(): Degradado {
  return {
    arriba: mezclar(MAR_HORIZONTE, estado.cielo.abajo, 0.25),
    abajo: MAR_CERCA,
  }
}

// Un camino de luz sobre el agua: líneas cada `separacion` filas,
// más anchas cuanto más cerca, que centellean a 4 pasos por segundo.
function reflejo(cx: number, y0: number, color: RGB, separacion: number, anchura: number, semilla: number) {
  const paso = estado.reducirMovimiento ? 0 : Math.floor(estado.tiempo * 4)
  ctx.fillStyle = rgbATexto(color)

  for (let fila = 2; fila < MAR_ALTO; fila += separacion) {
    const w = Math.round((anchura + fila * anchura * 0.03) * (0.5 + azar(fila + paso * 1000, semilla)))
    ctx.fillRect(cx - Math.floor(w / 2), y0 + fila, w, 1)
  }
}

export function dibujarMar(desplazamiento: number) {
  const y0 = MAR_Y + desplazamiento
  const mar = coloresMar()
  const altoBanda = Math.ceil(MAR_ALTO / BANDAS_MAR)

  for (let i = 0; i < BANDAS_MAR; i++) {
    ctx.fillStyle = rgbATexto(mezclar(mar.arriba, mar.abajo, i / (BANDAS_MAR - 1)))
    ctx.fillRect(0, y0 + i * altoBanda, estado.ancho, altoBanda)
  }

  // al caer la noche, el reflejo del sol se apaga y aparece el de la luna
  const noche = factorNoche()

  ctx.globalAlpha = 1 - noche
  reflejo(solX(), y0, mezclar(REFLEJO_SOL, mar.arriba, 0.15), 3, 4, 9)

  ctx.globalAlpha = noche * 0.8
  reflejo(lunaX(), y0, REFLEJO_LUNA, 4, 2, 10)

  ctx.globalAlpha = 1
}

// ------------------------------------------------------------
// Barquito en el horizonte
// ------------------------------------------------------------

function posicionBarco(desplazamiento: number) {
  const t = estado.reducirMovimiento ? 0 : estado.tiempo
  return {
    x: xDesdeCentro(BARCO_DX) + Math.round(Math.sin(t * 0.05) * 15),  // deriva muy lenta
    y: MAR_Y + desplazamiento + 7 + Math.round(Math.sin(t * 1.3)),     // cabeceo
  }
}

export function dibujarBarco(desplazamiento: number) {
  const { x, y } = posicionBarco(desplazamiento)

  ctx.fillStyle = '#1c1426'
  ctx.fillRect(x - 7, y, 14, 2)      // casco
  ctx.fillRect(x - 5, y + 2, 10, 1)
  ctx.fillRect(x, y - 11, 1, 11)     // mástil
  for (let i = 0; i < 9; i++) {      // vela triangular
    ctx.fillRect(x + 1, y - 10 + i, Math.floor(i * 0.6) + 1, 1)
  }
}

// El farol se dibuja después de la noche: es una luz, no se oscurece.
export function dibujarFarolBarco(desplazamiento: number) {
  const visibilidad = clamp01((estado.p - 0.5) / 0.15)
  if (visibilidad === 0) return

  const { x, y } = posicionBarco(desplazamiento)

  ctx.globalAlpha = visibilidad * 0.25
  ctx.fillStyle = '#ffd27a'
  ctx.fillRect(x - 1, y - 13, 3, 3)  // resplandor

  ctx.globalAlpha = visibilidad
  ctx.fillRect(x, y - 12, 1, 1)      // farol

  ctx.globalAlpha = visibilidad * 0.5
  ctx.fillRect(x, y + 4, 1, 1)       // su reflejo en el agua
  ctx.fillRect(x, y + 6, 1, 1)

  ctx.globalAlpha = 1
}
