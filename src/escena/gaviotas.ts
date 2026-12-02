import { GAVIOTAS } from '../config'
import { ctx, estado } from '../estado'
import { clamp01 } from '../lib/ruido'

// Dos fotogramas de aleteo, como lista de píxeles [dx, dy] respecto al cuerpo.
const ALAS_ARRIBA = [[0, 0], [-1, -1], [1, -1], [-2, -2], [2, -2], [-3, -2], [3, -2]]
const ALAS_ABAJO  = [[0, 0], [-1, -1], [1, -1], [-2, -1], [2, -1], [-3, 0], [3, 0]]

export function dibujarGaviotas(desplazamiento: number) {
  // solo con luz: desaparecen al mirar hacia el cielo nocturno
  const visibilidad = clamp01((estado.p - 0.25) / 0.15)
  if (visibilidad === 0 || estado.reducirMovimiento) return

  const t = estado.tiempo
  const recorrido = estado.ancho + 40  // salen y entran 20 px fuera de la pantalla

  ctx.globalAlpha = visibilidad
  ctx.fillStyle = '#3a2438'

  GAVIOTAS.forEach((g, i) => {
    // de derecha a izquierda, y al salir vuelven a entrar por la derecha (%)
    const avance = (t * g.velocidad + g.fase * recorrido) % recorrido
    const x = Math.round(recorrido - avance - 20)
    const y = g.y + desplazamiento + Math.round(Math.sin(t * 0.8 + i) * 3)

    const forma = Math.floor(t * 4 + i) % 2 === 0 ? ALAS_ARRIBA : ALAS_ABAJO
    for (const [dx, dy] of forma) {
      ctx.fillRect(x + dx, y + dy, 1, 1)
    }
  })

  ctx.globalAlpha = 1
}
