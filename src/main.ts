import './style.css'
import { ALTO, INICIO, FUEGO_V, PIERNAS_V } from './config'
import { canvas, estado } from './estado'
import { actualizarCamara, iniciarCamara } from './camara'
import type { Capa } from './tipos'
import { cieloEn, dibujarCielo, dibujarEstrellas, dibujarEstrellaFugaz } from './escena/cielo'
import { dibujarLuna, dibujarSol } from './escena/astros'
import { dibujarGaviotas } from './escena/gaviotas'
import { montana } from './escena/montanas'
import { dibujarBarco, dibujarFarolBarco, dibujarMar } from './escena/mar'
import { dibujarPlaya } from './escena/playa'
import {
  actualizarChispas, actualizarFuego, dibujarChispas, dibujarHoguera, dibujarLlamas,
} from './escena/hoguera'
import { dibujarNoche, redimensionarNoche } from './escena/noche'
import { dibujarPiernas } from './escena/piernas'

// ============================================================
// LAS CAPAS DEL PAISAJE (de lejos a cerca)
// ============================================================

const cordilleraFrontal = montana('#2b1d3a', 205, 60, 12, 0.06, 3, 4)

function capaFrontal(desplazamiento: number) {
  cordilleraFrontal(desplazamiento)
  dibujarMar(desplazamiento)
  dibujarBarco(desplazamiento)
  dibujarPlaya(desplazamiento)
}

const capas: Capa[] = [
  { velocidad: 0.1,  dibujar: dibujarSol },
  { velocidad: 0.3,  dibujar: montana('#8a6a9a', 145, 125, 25, 0.02, 1, 2) },
  { velocidad: 0.4,  dibujar: dibujarGaviotas },
  { velocidad: 0.55, dibujar: montana('#5a3d6a', 175, 95, 18, 0.035, 2, 3) },
  { velocidad: 1,    dibujar: capaFrontal },
]

// ============================================================
// DIBUJAR UN FOTOGRAMA
// ============================================================

function dibujar() {
  const camY = estado.camY
  estado.cielo = cieloEn(estado.p)

  const dMar = Math.round(-camY)
  const dFuego = Math.round(-camY * FUEGO_V)
  const dPiernas = Math.round(-camY * PIERNAS_V)

  // 1. el cielo y lo que hay en él
  dibujarCielo()
  dibujarEstrellas()
  dibujarEstrellaFugaz()
  dibujarLuna()

  // 2. el paisaje
  for (const capa of capas) {
    capa.dibujar(Math.round(-camY * capa.velocidad))
  }
  dibujarHoguera(dFuego)

  // 3. la noche lo oscurece todo, menos donde llega la luz del fuego
  dibujarNoche(dFuego)

  // 4. las luces no se oscurecen
  dibujarFarolBarco(dMar)
  dibujarLlamas(dFuego)
  dibujarChispas(dFuego)

  // 5. piernas, delante de todo, a contraluz
  dibujarPiernas(dPiernas)
}

// ============================================================
// BUCLE: actualizar el estado y luego dibujarlo
// ============================================================

let msAnterior: number | null = null

function bucle(ms: number) {
  // dt limitado a 0.1 s: si la pestaña estuvo oculta, no dar un salto enorme
  estado.dt = msAnterior === null ? 0 : Math.min(0.1, (ms - msAnterior) / 1000)
  msAnterior = ms
  estado.tiempo = ms / 1000

  actualizarCamara()
  actualizarFuego()
  actualizarChispas()
  dibujar()

  requestAnimationFrame(bucle)
}

// ============================================================
// ARRANQUE
// ============================================================

function redimensionar() {
  estado.ancho = Math.round(ALTO * window.innerWidth / window.innerHeight)
  canvas.width = estado.ancho
  canvas.height = ALTO
  redimensionarNoche()
}

// respetar la preferencia del sistema de "reducir movimiento"
const menosMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)')
estado.reducirMovimiento = menosMovimiento.matches
menosMovimiento.addEventListener('change', (e) => {
  estado.reducirMovimiento = e.matches
})

history.scrollRestoration = 'manual'
window.addEventListener('resize', redimensionar)
redimensionar()

const max = document.documentElement.scrollHeight - window.innerHeight
window.scrollTo(0, INICIO * max)
iniciarCamara()

requestAnimationFrame(bucle)
