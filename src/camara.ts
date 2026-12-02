import { INICIO, RECORRIDO, SUAVIDAD } from './config'
import { estado } from './estado'
import { clamp01 } from './lib/ruido'

// Progreso real del scroll, 0..1. En móviles, el "rebote" al pasarse
// del final puede dar valores fuera de rango: por eso el clamp.
function progresoReal() {
  const max = document.documentElement.scrollHeight - window.innerHeight
  return max > 0 ? clamp01(window.scrollY / max) : INICIO
}

export function iniciarCamara() {
  estado.p = progresoReal()
  estado.camY = (estado.p - INICIO) * RECORRIDO
}

// La cámara no salta al scroll: lo persigue, recorriendo cada fotograma
// una fracción de la distancia que le falta (easing exponencial).
export function actualizarCamara() {
  const objetivo = progresoReal()

  if (estado.reducirMovimiento) {
    estado.p = objetivo
  } else {
    // 1 - e^(-dt·k) hace que la suavidad sea igual a 60 Hz que a 144 Hz
    const factor = 1 - Math.exp(-estado.dt * SUAVIDAD)
    estado.p += (objetivo - estado.p) * factor
    if (Math.abs(objetivo - estado.p) < 0.00005) estado.p = objetivo
  }

  estado.camY = (estado.p - INICIO) * RECORRIDO
}
