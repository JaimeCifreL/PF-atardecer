import { PLAYA_Y, PLAYA_ALTO, NUM_GRANOS } from '../config'
import { ctx, estado } from '../estado'
import { rgbATexto } from '../lib/color'
import { azar, ruido } from '../lib/ruido'
import { coloresMar } from './mar'

// La forma de la orilla no cambia: se calcula una vez por ancho de pantalla.
let orilla = new Int8Array(0)
let anchoCalculado = -1

function calcularOrilla() {
  orilla = new Int8Array(estado.ancho)
  for (let x = 0; x < estado.ancho; x++) {
    const xm = x - estado.ancho / 2
    orilla[x] = Math.round((ruido(xm * 0.04, 7) * 2 - 1) * 6)
  }
  anchoCalculado = estado.ancho
}

export function dibujarPlaya(desplazamiento: number) {
  if (anchoCalculado !== estado.ancho) calcularOrilla()

  const ancho = estado.ancho
  const base = PLAYA_Y + desplazamiento
  const fondo = base + PLAYA_ALTO
  const t = estado.reducirMovimiento ? 0 : estado.tiempo

  // 1. arena seca
  ctx.fillStyle = '#d2ad82'
  for (let x = 0; x < ancho; x++) {
    const borde = base + orilla[x]
    ctx.fillRect(x, borde, 1, fondo - borde)
  }

  // 2. franja de arena mojada
  ctx.fillStyle = '#a88660'
  for (let x = 0; x < ancho; x++) {
    ctx.fillRect(x, base + orilla[x], 1, 8)
  }

  // 3. el agua que sube y baja sobre la arena
  const subidas = new Int8Array(ancho)
  ctx.fillStyle = rgbATexto(coloresMar().abajo)
  for (let x = 0; x < ancho; x++) {
    const xm = x - ancho / 2
    subidas[x] = Math.round((Math.sin(t * 1.2 + xm * 0.03) + 1) * 2.5)  // 0..5 px
    ctx.fillRect(x, base + orilla[x], 1, subidas[x])
  }

  // 4. espuma
  ctx.fillStyle = '#f0e0cc'
  for (let x = 0; x < ancho; x++) {
    ctx.fillRect(x, base + orilla[x] + subidas[x], 1, 1)
  }

  // 5. granitos de arena
  ctx.fillStyle = '#b8946c'
  for (let i = 0; i < NUM_GRANOS; i++) {
    const x = Math.round(ancho / 2 + (azar(i, 41) - 0.5) * 900)
    if (x < 0 || x >= ancho) continue
    const y = Math.round(PLAYA_Y + 15 + azar(i, 42) * (PLAYA_ALTO - 15)) + desplazamiento
    ctx.fillRect(x, y, 2, 1)
  }
}
