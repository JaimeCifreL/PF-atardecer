import { SOL_DX, SOL_Y, SOL_RADIO, LUNA_DX, LUNA_Y, LUNA_RADIO } from '../config'
import { ctx, estado, xDesdeCentro } from '../estado'
import { elipse } from '../lib/formas'
import { clamp01 } from '../lib/ruido'
import { visibilidadEstrellas } from './cielo'

// ------------------------------------------------------------
// Sol (es una capa del paisaje: se esconde tras las montañas)
// ------------------------------------------------------------

export function solX() {
  return xDesdeCentro(SOL_DX)
}

export function dibujarSol(desplazamiento: number) {
  // se desvanece a la vez que aparecen las estrellas: el cielo nocturno es de la luna
  const visibilidad = 1 - visibilidadEstrellas()
  if (visibilidad === 0) return

  ctx.globalAlpha = visibilidad
  ctx.fillStyle = '#fff1b8'
  elipse(ctx, solX(), SOL_Y + desplazamiento, SOL_RADIO, SOL_RADIO)
  ctx.globalAlpha = 1
}

// ------------------------------------------------------------
// Luna (parte del cielo nocturno, como las estrellas)
// ------------------------------------------------------------

export function lunaX() {
  return xDesdeCentro(LUNA_DX)
}

export function dibujarLuna() {
  const visibilidad = clamp01((0.42 - estado.p) / 0.3)
  if (visibilidad === 0) return

  const cx = lunaX()
  const cy = LUNA_Y + Math.round(-estado.camY * 0.05)
  const r = LUNA_RADIO

  // halo
  ctx.globalAlpha = visibilidad * 0.08
  ctx.fillStyle = '#cfd6f0'
  elipse(ctx, cx, cy, r + 7, r + 7)
  ctx.globalAlpha = visibilidad * 0.08
  elipse(ctx, cx, cy, r + 3, r + 3)

  // disco
  ctx.globalAlpha = visibilidad
  ctx.fillStyle = '#f4f1e0'
  elipse(ctx, cx, cy, r, r)

  // cráteres
  ctx.fillStyle = '#d6d2c2'
  ctx.fillRect(cx - 4, cy - 2, 3, 2)
  ctx.fillRect(cx + 2, cy + 3, 2, 2)
  ctx.fillRect(cx - 1, cy + 4, 2, 1)
  ctx.fillRect(cx + 3, cy - 5, 2, 1)

  ctx.globalAlpha = 1
}
