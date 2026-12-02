import {
  ALTO, RODILLA_Y, RODILLA_DX, RODILLA_ANCHO, MUSLO_DX, MUSLO_ANCHO, MUSLO_LARGO, PIERNAS_ANCHO_REF,
} from '../config'
import { ctx, estado } from '../estado'
import { hexARgb, mezclar, rgbATexto } from '../lib/color'
import { fuegoX, pulsoFuego, vigor } from './hoguera'
import { LUZ_FUEGO } from './paleta'

const PIERNA_COLOR = '#120e16'
const PIERNA_RGB = hexARgb(PIERNA_COLOR)

// Piernas a contraluz, delante de todo. Cada fila se pinta primero como
// silueta oscura y después se le añade luz solo donde la recibiría.
export function dibujarPiernas(desplazamiento: number) {
  const rodilla = RODILLA_Y + desplazamiento
  if (rodilla >= ALTO) return

  // en pantallas estrechas (móvil) se juntan y adelgazan para dejar ver el fuego
  const escala = Math.min(1, Math.max(0.55, estado.ancho / PIERNAS_ANCHO_REF))
  const rodillaDx = RODILLA_DX * escala
  const musloDx = MUSLO_DX * escala
  const musloAncho = MUSLO_ANCHO * escala
  const r = (RODILLA_ANCHO * escala) / 2

  const cx = fuegoX()
  const brillo = (0.75 + pulsoFuego() * 0.25) * (0.15 + 0.85 * vigor())

  for (const lado of [-1, 1]) {
    for (let f = 0; f < MUSLO_LARGO; f++) {
      const y = rodilla + f
      if (y < 0) continue
      if (y >= ALTO) break

      // --- forma: rótula redonda arriba, muslo que se ensancha hacia ti ---
      let mitad: number
      let centro: number

      if (f < r) {
        mitad = Math.sqrt(r * r - (r - f) ** 2)  // semicírculo de la rodilla
        centro = cx + lado * rodillaDx
      } else {
        const t = (f - r) / (MUSLO_LARGO - r)
        const estrechamiento = t < 0.2 ? Math.sin((t / 0.2) * Math.PI) * 2 : 0
        mitad = r + (musloAncho / 2 - r) * t ** 0.7 - estrechamiento
        centro = cx + lado * (rodillaDx + (musloDx - rodillaDx) * t)
      }

      const izq = Math.round(centro - mitad)
      const w = Math.max(1, Math.round(mitad * 2))

      // --- silueta ---
      ctx.fillStyle = PIERNA_COLOR
      ctx.fillRect(izq, y, w, 1)

      // --- luz del fuego en el contorno ---
      const intensidad = brillo * (1 - 0.8 * (f / MUSLO_LARGO))
      const colorBorde = rgbATexto(mezclar(PIERNA_RGB, LUZ_FUEGO, intensidad))
      const colorMedio = rgbATexto(mezclar(PIERNA_RGB, LUZ_FUEGO, intensidad * 0.35))
      const grosor = f < 40 ? 2 : 1
      const interior = lado === -1 ? izq + w - grosor : izq  // el lado que mira al fuego

      if (f < 2) {
        // lo alto de la rodilla recibe la luz de lleno
        ctx.fillStyle = colorBorde
        ctx.fillRect(izq, y, w, 1)
        continue
      }

      // medio tono junto al borde
      ctx.fillStyle = colorMedio
      ctx.fillRect(lado === -1 ? interior - 2 : interior + grosor, y, 2, 1)

      // borde iluminado
      ctx.fillStyle = colorBorde
      ctx.fillRect(interior, y, grosor, 1)

      // en la parte alta de la rótula, algo de luz también en el lado exterior
      if (f < r / 2) {
        ctx.fillStyle = colorMedio
        ctx.fillRect(lado === -1 ? izq : izq + w - 1, y, 1, 1)
      }
    }
  }
}
