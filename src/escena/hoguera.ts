import {
  ALTO, FUEGO_SUELO, FUEGO_X, FUEGO_CELDA, FUEGO_ANCHO, FUEGO_ALTO, MAX_CALOR,
  FUEGO_FPS, NUM_RAMAS, NUM_PIEDRAS, COLORES_FUEGO, CHISPAS_POR_SEGUNDO, MAX_CHISPAS,
} from '../config'
import { ctx, estado } from '../estado'
import { elipse, linea } from '../lib/formas'
import { azar } from '../lib/ruido'

export function fuegoX() {
  return Math.round(estado.ancho / 2 + FUEGO_X)
}

function fps() {
  return estado.reducirMovimiento ? FUEGO_FPS / 2 : FUEGO_FPS
}

// El "brillo" del fuego en este momento, 0..1.
// Lo comparten la luz sobre la arena y el contorno de las piernas,
// para que parpadeen a la vez, como iluminados por la misma llama.
export function pulsoFuego() {
  return azar(Math.floor(estado.tiempo * fps()), 31)
}

// ------------------------------------------------------------
// Simulación de las llamas (cuadrícula de calor)
// ------------------------------------------------------------

const calor = new Uint8Array(FUEGO_ANCHO * FUEGO_ALTO)
let ultimoPaso = -1

function avanzarFuego() {
  // brasas: la fila de abajo, más caliente en el centro
  for (let x = 0; x < FUEGO_ANCHO; x++) {
    const d = Math.abs(x - (FUEGO_ANCHO - 1) / 2) / (FUEGO_ANCHO / 2)
    const brasa = MAX_CALOR * (1 - d * d) * (0.8 + Math.random() * 0.2)
    calor[(FUEGO_ALTO - 1) * FUEGO_ANCHO + x] = Math.round(brasa)
  }

  // el calor sube, se enfría y se desvía
  for (let y = 0; y < FUEGO_ALTO - 1; y++) {
    for (let x = 0; x < FUEGO_ANCHO; x++) {
      const debajo = calor[(y + 1) * FUEGO_ANCHO + x]
      const enfriar = Math.floor(Math.random() * 3)
      const deriva = Math.floor(Math.random() * 3) - 1
      const xd = Math.min(FUEGO_ANCHO - 1, Math.max(0, x + deriva))
      calor[y * FUEGO_ANCHO + xd] = Math.max(0, debajo - enfriar)
    }
  }
}

export function actualizarFuego() {
  const paso = Math.floor(estado.tiempo * fps())
  if (paso !== ultimoPaso) {
    avanzarFuego()
    ultimoPaso = paso
  }
}

export function dibujarLlamas(desplazamiento: number) {
  const anchoPx = FUEGO_ANCHO * FUEGO_CELDA
  const x0 = fuegoX() - Math.floor(anchoPx / 2)
  const suelo = FUEGO_SUELO + desplazamiento
  const techo = suelo - FUEGO_ALTO * FUEGO_CELDA

  if (suelo < 0 || techo > ALTO) return

  for (let y = 0; y < FUEGO_ALTO; y++) {
    for (let x = 0; x < FUEGO_ANCHO; x++) {
      const c = calor[y * FUEGO_ANCHO + x]
      if (c < 3) continue
      const i = Math.min(COLORES_FUEGO.length - 1, Math.floor((c / MAX_CALOR) * COLORES_FUEGO.length))
      ctx.fillStyle = COLORES_FUEGO[i]
      ctx.fillRect(x0 + x * FUEGO_CELDA, techo + y * FUEGO_CELDA, FUEGO_CELDA, FUEGO_CELDA)
    }
  }
}

// ------------------------------------------------------------
// Lecho de la hoguera: ceniza, piedras y ramas, vistos desde arriba
// ------------------------------------------------------------

export function dibujarHoguera(desplazamiento: number) {
  const cx = fuegoX()
  const cy = FUEGO_SUELO + desplazamiento
  if (cy - 30 > ALTO || cy + 30 < 0) return

  // ceniza
  ctx.fillStyle = '#2a2220'
  elipse(ctx, cx, cy, 34, 13)

  // anillo de piedras (elipse aplastada = suelo en perspectiva)
  for (let i = 0; i < NUM_PIEDRAS; i++) {
    const ang = (i / NUM_PIEDRAS) * Math.PI * 2
    const sx = Math.round(cx + Math.cos(ang) * 48)
    const sy = Math.round(cy + Math.sin(ang) * 19)
    ctx.fillStyle = '#4e4650'
    ctx.fillRect(sx - 4, sy - 2, 8, 5)
    ctx.fillStyle = '#6e6670'
    ctx.fillRect(sx - 3, sy - 2, 6, 1)
  }

  // ramas en estrella, con la punta del centro encendida
  for (let i = 0; i < NUM_RAMAS; i++) {
    const ang = (i / NUM_RAMAS) * Math.PI * 2 + azar(i, 51) * 0.5
    const largo = 30 + azar(i, 52) * 14
    const dx = Math.cos(ang)
    const dy = Math.sin(ang) * 0.4  // aplastado por la perspectiva

    ctx.fillStyle = '#3e2616'
    linea(ctx, cx + dx * 4, cy + dy * 4, cx + dx * largo, cy + dy * largo, 3)

    ctx.fillStyle = '#e8601e'
    linea(ctx, cx + dx * 4, cy + dy * 4, cx + dx * 12, cy + dy * 12, 2)
  }
}

// ------------------------------------------------------------
// Chispas: un sistema de partículas
// ------------------------------------------------------------
// Cada chispa es un objeto que nace, vive un rato moviéndose y muere.
// Sus coordenadas son relativas a la base del fuego, para que se muevan con él.

type Chispa = {
  x: number
  y: number
  vx: number       // velocidad horizontal, px/s
  vy: number       // velocidad vertical, px/s (negativa = sube)
  vida: number     // segundos que le quedan
  duracion: number // segundos que vivía al nacer
  fase: number     // para que cada una oscile a su aire
}

const chispas: Chispa[] = []
let pendientes = 0  // fracción de chispa acumulada entre fotogramas

function nuevaChispa(): Chispa {
  const duracion = 1 + Math.random() * 1.5
  return {
    x: (Math.random() - 0.5) * 30,
    y: -20 - Math.random() * 30,
    vx: (Math.random() - 0.5) * 10,
    vy: -(25 + Math.random() * 30),
    vida: duracion,
    duracion,
    fase: Math.random() * Math.PI * 2,
  }
}

export function actualizarChispas() {
  const dt = estado.dt

  // nacer: a un ritmo fijo por segundo, sea cual sea el refresco de la pantalla
  if (!estado.reducirMovimiento) {
    pendientes += dt * CHISPAS_POR_SEGUNDO
    while (pendientes >= 1 && chispas.length < MAX_CHISPAS) {
      chispas.push(nuevaChispa())
      pendientes -= 1
    }
    pendientes = Math.min(pendientes, 1)
  }

  // vivir y morir (se recorre al revés para poder borrar sin saltarse ninguna)
  for (let i = chispas.length - 1; i >= 0; i--) {
    const c = chispas[i]
    c.vida -= dt
    if (c.vida <= 0) {
      chispas.splice(i, 1)
      continue
    }
    c.x += (c.vx + Math.sin(estado.tiempo * 4 + c.fase) * 8) * dt
    c.y += c.vy * dt
  }
}

export function dibujarChispas(desplazamiento: number) {
  const cx = fuegoX()
  const cy = FUEGO_SUELO + desplazamiento

  for (const c of chispas) {
    const resto = c.vida / c.duracion  // 1 al nacer … 0 al morir
    ctx.fillStyle = resto > 0.6 ? COLORES_FUEGO[3] : resto > 0.3 ? COLORES_FUEGO[2] : COLORES_FUEGO[1]
    ctx.fillRect(Math.round(cx + c.x), Math.round(cy + c.y), 1, 1)
  }
}
