import { ALTO, ANILLOS_LUZ, FUEGO_SUELO, OSCURIDAD_MAX } from '../config'
import { ctx, estado } from '../estado'
import { rgbATexto } from '../lib/color'
import { elipse } from '../lib/formas'
import { clamp01 } from '../lib/ruido'
import { fuegoX, pulsoFuego, vigor } from './hoguera'
import { NOCHE } from './paleta'

// canvas invisible donde preparamos la oscuridad con su agujero de luz
const sombra = document.createElement('canvas')
const sctx = sombra.getContext('2d')!

export function redimensionarNoche() {
  sombra.width = estado.ancho
  sombra.height = ALTO
}

// 0 en el atardecer … 1 abajo del todo, en la hoguera
export function factorNoche() {
  return clamp01((estado.p - 0.6) / 0.35)
}

export function dibujarNoche(desplazamiento: number) {
  const nivel = factorNoche() * OSCURIDAD_MAX
  if (nivel === 0) return

  const cx = fuegoX()
  const cy = FUEGO_SUELO + desplazamiento - 6
  const fuerza = vigor()
  // la luz palpita con la llama y se encoge cuando el fuego muere (queda el brillo de las brasas)
  const escala = (1 + (pulsoFuego() - 0.5) * 0.12) * (0.3 + 0.7 * fuerza)

  // 1. capa de noche
  sctx.globalCompositeOperation = 'source-over'
  sctx.clearRect(0, 0, estado.ancho, ALTO)
  sctx.fillStyle = rgbATexto(NOCHE)
  sctx.fillRect(0, 0, estado.ancho, ALTO)

  // 2. agujero de luz en anillos
  sctx.globalCompositeOperation = 'destination-out'
  for (const [rx, ry, fuerza] of ANILLOS_LUZ) {
    sctx.globalAlpha = fuerza
    elipse(sctx, cx, cy, rx * escala, ry * escala)
  }
  sctx.globalAlpha = 1

  // 3. encima de la escena
  ctx.globalAlpha = nivel
  ctx.drawImage(sombra, 0, 0)

  // 4. tinte cálido
  ctx.globalAlpha = 0.18 * (nivel / OSCURIDAD_MAX) * fuerza
  ctx.fillStyle = '#ff7a2a'
  elipse(ctx, cx, cy, 90 * escala, 45 * escala)

  ctx.globalAlpha = 1
}
