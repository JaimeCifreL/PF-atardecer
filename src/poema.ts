import frasesAtardecer from './frases/atardecer.json'
import frasesEstrellas from './frases/estrellas.json'
import { INICIO } from './config'
import { estado } from './estado'

// Frases que aparecen verso a verso según hacia dónde miras.
// El texto es HTML normal encima del canvas (no pixel art): así se lee nítido
// y la tipografía puede ser la de un poema. Las animaciones las hace el CSS:
// aquí solo decidimos qué frase toca y cuándo añadir o quitar la clase `visible`.

const ESPERA_AL_ENTRAR = 0.8   // segundos en la zona antes de mostrar nada (evita parpadeos al pasar de largo)
const PAUSA_ENTRE_FRASES = 2.5
const FUNDIDO_SALIDA = 1.4     // debe coincidir con la duración de salida en el CSS
const RETRASO_POR_VERSO = 0.9  // cada verso aparece un poco después que el anterior

type Zona = {
  el: HTMLElement
  frases: string[]
  bolsa: string[]          // las que quedan por salir en esta vuelta
  ultima: string
  enZona: () => boolean
  dentroDesde: number | null
  visible: boolean
  ocultarEn: number
  proximaEn: number
}

// Si el JSON tiene algo que no es texto, se ignora en vez de romper la página.
function soloTextos(datos: unknown): string[] {
  if (!Array.isArray(datos)) return []
  return datos.filter((f): f is string => typeof f === 'string' && f.trim() !== '')
}

// Barajado de Fisher–Yates: cada orden posible es igual de probable.
function barajar<T>(lista: T[]) {
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[lista[i], lista[j]] = [lista[j], lista[i]]
  }
  return lista
}

function crearZona(id: string, datos: unknown, enZona: () => boolean): Zona | null {
  const el = document.getElementById(id)
  if (!el) return null
  return {
    el, frases: soloTextos(datos), bolsa: [], ultima: '', enZona,
    dentroDesde: null, visible: false, ocultarEn: 0, proximaEn: 0,
  }
}

// Como una bolsa de fichas: salen todas antes de repetir ninguna.
function siguienteFrase(z: Zona) {
  if (z.bolsa.length === 0) {
    z.bolsa = barajar([...z.frases])
    // que la primera de la vuelta nueva no sea la misma que acaba de salir
    if (z.bolsa.length > 1 && z.bolsa[z.bolsa.length - 1] === z.ultima) {
      ;[z.bolsa[0], z.bolsa[z.bolsa.length - 1]] = [z.bolsa[z.bolsa.length - 1], z.bolsa[0]]
    }
  }
  z.ultima = z.bolsa.pop()!
  return z.ultima
}

function mostrar(z: Zona) {
  const versos = siguienteFrase(z).split('\n')

  z.el.replaceChildren(...versos.map((texto, i) => {
    const verso = document.createElement('span')
    verso.className = 'verso'
    verso.textContent = texto  // textContent, nunca innerHTML: el texto se muestra tal cual
    verso.style.transitionDelay = `${i * RETRASO_POR_VERSO}s`
    return verso
  }))

  // Leer offsetWidth obliga al navegador a "pintar" los versos invisibles
  // antes de añadir `visible`; si no, no habría transición.
  void z.el.offsetWidth
  z.el.classList.add('visible')

  z.visible = true
  z.ocultarEn = estado.tiempo + 4 + versos.length * (2.2 + RETRASO_POR_VERSO)
}

function ocultar(z: Zona) {
  z.el.classList.remove('visible')
  z.visible = false
  z.proximaEn = estado.tiempo + FUNDIDO_SALIDA + PAUSA_ENTRE_FRASES
}

const zonas = [
  crearZona('poema-atardecer', frasesAtardecer, () => Math.abs(estado.p - INICIO) < 0.07),
  crearZona('poema-estrellas', frasesEstrellas, () => estado.p < 0.18),
].filter((z): z is Zona => z !== null && z.frases.length > 0)

export function actualizarPoemas() {
  const t = estado.tiempo

  for (const z of zonas) {
    const dentro = z.enZona()
    if (!dentro) z.dentroDesde = null
    else if (z.dentroDesde === null) z.dentroDesde = t

    if (z.visible) {
      if (!dentro || t >= z.ocultarEn) ocultar(z)
    } else if (dentro && t >= z.proximaEn && t - z.dentroDesde! >= ESPERA_AL_ENTRAR) {
      mostrar(z)
    }
  }
}
