import {
  ALTO, BANDAS, NUM_ESTRELLAS,
  FUGAZ_CICLO, FUGAZ_PROBABILIDAD, FUGAZ_DURACION, FUGAZ_ESTELA,
} from '../config'
import { ctx, estado } from '../estado'
import { hexARgb, mezclar, rgbATexto } from '../lib/color'
import { azar, clamp01 } from '../lib/ruido'
import type { Degradado } from '../tipos'

const CIELO = [
  { en: 0.0,  arriba: hexARgb('#05061a'), abajo: hexARgb('#141a3c') }, // noche
  { en: 0.25, arriba: hexARgb('#1c1f4f'), abajo: hexARgb('#6b3f73') }, // crepúsculo
  { en: 0.45, arriba: hexARgb('#c8566a'), abajo: hexARgb('#ffc27a') }, // atardecer
  { en: 1.0,  arriba: hexARgb('#7a3d6a'), abajo: hexARgb('#f08a5a') }, // playa
]

export function cieloEn(p: number): Degradado {
  for (let i = 0; i < CIELO.length - 1; i++) {
    const a = CIELO[i]
    const b = CIELO[i + 1]

    if (p >= a.en && p <= b.en) {
      const t = (p - a.en) / (b.en - a.en)
      return {
        arriba: mezclar(a.arriba, b.arriba, t),
        abajo: mezclar(a.abajo, b.abajo, t),
      }
    }
  }

  const ultima = CIELO[CIELO.length - 1]
  return { arriba: ultima.arriba, abajo: ultima.abajo }
}

export function dibujarCielo() {
  const altoBanda = Math.ceil(ALTO / BANDAS)
  const { arriba, abajo } = estado.cielo

  for (let i = 0; i < BANDAS; i++) {
    ctx.fillStyle = rgbATexto(mezclar(arriba, abajo, i / (BANDAS - 1)))
    ctx.fillRect(0, i * altoBanda, estado.ancho, altoBanda)
  }
}

// ------------------------------------------------------------
// Estrellas
// ------------------------------------------------------------

// 0 en el atardecer … 1 mirando arriba del todo
export function visibilidadEstrellas() {
  return clamp01((0.38 - estado.p) / 0.3)
}

// las estrellas casi no se mueven: están infinitamente lejos
function desplazamientoEstrellas() {
  return Math.round(-estado.camY * 0.05)
}

export function dibujarEstrellas() {
  const visibilidad = visibilidadEstrellas()
  if (visibilidad === 0) return

  const desplazamiento = desplazamientoEstrellas()
  const paso = estado.reducirMovimiento ? 0 : Math.floor(estado.tiempo * 3)

  ctx.globalAlpha = visibilidad
  ctx.fillStyle = '#fff6e0'

  for (let i = 0; i < NUM_ESTRELLAS; i++) {
    const x = Math.round(estado.ancho / 2 + (azar(i, 21) - 0.5) * 900)
    if (x < 0 || x >= estado.ancho) continue

    const y = Math.round(azar(i, 22) * 220) + desplazamiento

    const apagada = azar(i + paso * 1000, 23) < 0.08
    if (apagada) continue

    ctx.fillRect(x, y, 1, 1)

    // unas pocas, grandes y en cruz
    if (azar(i, 24) < 0.06) {
      ctx.fillRect(x - 1, y, 3, 1)
      ctx.fillRect(x, y - 1, 1, 3)
    }
  }

  ctx.globalAlpha = 1
}

// ------------------------------------------------------------
// Estrella fugaz
// ------------------------------------------------------------
// El tiempo se divide en ciclos. En cada ciclo se "tira un dado" (con `azar`,
// usando el número de ciclo) para decidir si pasa una, cuándo, por dónde y hacia
// qué lado. Así no hace falta guardar ningún estado.

export function dibujarEstrellaFugaz() {
  const visibilidad = visibilidadEstrellas()
  if (visibilidad === 0 || estado.reducirMovimiento) return

  const ciclo = Math.floor(estado.tiempo / FUGAZ_CICLO)
  if (azar(ciclo, 61) > FUGAZ_PROBABILIDAD) return

  const inicio = azar(ciclo, 62) * (FUGAZ_CICLO - FUGAZ_DURACION)
  const t = (estado.tiempo - ciclo * FUGAZ_CICLO - inicio) / FUGAZ_DURACION
  if (t < 0 || t > 1) return

  // recorrido: 70 px en horizontal y 30 hacia abajo, a izquierda o derecha
  const sentido = azar(ciclo, 63) < 0.5 ? -1 : 1
  const dx = 70 * sentido
  const dy = 30
  const largo = Math.hypot(dx, dy)
  const ux = dx / largo  // dirección como vector de longitud 1
  const uy = dy / largo

  const x0 = estado.ancho * (0.2 + azar(ciclo, 64) * 0.6) - dx / 2
  const y0 = 15 + azar(ciclo, 65) * 70 + desplazamientoEstrellas()
  const cabezaX = x0 + dx * t
  const cabezaY = y0 + dy * t

  // se apaga en el último 30% del recorrido
  const apagado = t < 0.7 ? 1 : (1 - t) / 0.3

  ctx.fillStyle = '#fffaf0'
  for (let k = 0; k < FUGAZ_ESTELA; k++) {
    ctx.globalAlpha = visibilidad * apagado * (1 - k / FUGAZ_ESTELA)
    ctx.fillRect(Math.round(cabezaX - ux * k), Math.round(cabezaY - uy * k), 1, 1)
  }

  ctx.globalAlpha = 1
}
