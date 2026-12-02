import './style.css'

// ============================================================
// CONFIGURACIÓN
// ============================================================

// Escena
const ALTO = 270          // alto del canvas en píxeles de arte
const INICIO = 0.45       // progreso de scroll donde arranca (atardecer)
const RECORRIDO = 810     // píxeles que recorre la cámara de arriba a abajo

// Sol
const SOL_DX = 40
const SOL_Y = 140
const SOL_RADIO = 12

// Cielo
const BANDAS = 12

// Mar
const MAR_Y = 255
const MAR_ALTO = 145
const BANDAS_MAR = 6

// Playa
const PLAYA_Y = 395
const PLAYA_ALTO = 340
const NUM_GRANOS = 400

// Estrellas
const NUM_ESTRELLAS = 220

// Noche en la playa
const OSCURIDAD_MAX = 0.8
const ANILLOS_LUZ: [number, number, number][] = [
  // radioX, radioY, cuánta oscuridad quita
  [160, 80, 0.35],
  [105, 52, 0.35],
  [60, 30, 0.5],
]

// Hoguera (más cerca que la playa)
const FUEGO_V = 1.2         // velocidad de su capa
const FUEGO_SUELO = 700     // y del centro de la hoguera, en la vista inicial
const FUEGO_X = 0           // respecto al centro de la pantalla
const FUEGO_CELDA = 4       // cada celda del fuego se dibuja como 4×4 píxeles
const FUEGO_ANCHO = 15      // en celdas
const FUEGO_ALTO = 16       // en celdas
const MAX_CALOR = 16
const FUEGO_FPS = 6
const NUM_RAMAS = 9
const NUM_PIEDRAS = 12
const COLORES_FUEGO = ['#a8281a', '#e8601e', '#ffa838', '#ffe9a0']

// Piernas (lo más cercano)
const PIERNAS_V = 1.6
const RODILLA_Y = 908       // y de lo alto de las rodillas, en la vista inicial
const RODILLA_DX = 80       // distancia de cada rodilla al centro
const RODILLA_ANCHO = 46
const MUSLO_DX = 95         // distancia de cada muslo al centro, abajo del todo
const MUSLO_ANCHO = 111
const MUSLO_LARGO = 150

// ============================================================
// TIPOS
// ============================================================

type RGB = [number, number, number]

type Capa = {
  velocidad: number
  dibujar: (desplazamiento: number) => void
}

type ParadaCielo = { en: number; arriba: RGB; abajo: RGB }
type Degradado = { arriba: RGB; abajo: RGB }

// ============================================================
// ESTADO
// ============================================================

const canvas = document.querySelector<HTMLCanvasElement>('#escena')!
const ctx = canvas.getContext('2d')!

// canvas invisible donde preparamos la oscuridad con su agujero de luz
const sombra = document.createElement('canvas')
const sctx = sombra.getContext('2d')!

let ancho = 0
let tiempo = 0
let cieloActual: Degradado = { arriba: [0, 0, 0], abajo: [0, 0, 0] }

const calor = new Uint8Array(FUEGO_ANCHO * FUEGO_ALTO)
let ultimoPasoFuego = -1

// ============================================================
// UTILIDADES: AZAR Y RUIDO
// ============================================================

function azar(n: number, semilla: number) {
  const s = Math.sin(n * 127.1 + semilla * 311.7) * 43758.5453
  return s - Math.floor(s)  // 0..1
}

function ruido(x: number, semilla: number) {
  const i = Math.floor(x)
  const f = x - i
  const a = azar(i, semilla)
  const b = azar(i + 1, semilla)
  const t = f * f * (3 - 2 * f)
  return a + (b - a) * t
}

function ruidoFractal(x: number, semilla: number, octavas: number) {
  let total = 0
  let fuerza = 1
  let frec = 1
  let sumaFuerzas = 0

  for (let o = 0; o < octavas; o++) {
    total += ruido(x * frec, semilla + o * 17) * fuerza
    sumaFuerzas += fuerza
    fuerza *= 0.5
    frec *= 2
  }

  return total / sumaFuerzas
}

function clamp01(v: number) {
  return Math.min(1, Math.max(0, v))
}

// ============================================================
// UTILIDADES: COLOR Y FORMAS
// ============================================================

function hexARgb(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function mezclar(a: RGB, b: RGB, t: number): RGB {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ]
}

function rgbATexto([r, g, b]: RGB) {
  return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`
}

// elipse rellena, pixelada, dibujada fila a fila
function elipse(c: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number) {
  const filas = Math.round(ry)
  for (let dy = -filas; dy <= filas; dy++) {
    const mitad = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / ry) ** 2)))
    c.fillRect(Math.round(cx) - mitad, Math.round(cy) + dy, mitad * 2 + 1, 1)
  }
}

// línea pixelada de un grosor dado
function linea(x0: number, y0: number, x1: number, y1: number, grosor: number) {
  const pasos = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))
  for (let i = 0; i <= pasos; i++) {
    const t = pasos === 0 ? 0 : i / pasos
    ctx.fillRect(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), grosor, grosor)
  }
}

// ============================================================
// DATOS DE COLOR
// ============================================================

const CIELO: ParadaCielo[] = [
  { en: 0.0,  arriba: hexARgb('#05061a'), abajo: hexARgb('#141a3c') }, // noche
  { en: 0.25, arriba: hexARgb('#1c1f4f'), abajo: hexARgb('#6b3f73') }, // crepúsculo
  { en: 0.45, arriba: hexARgb('#c8566a'), abajo: hexARgb('#ffc27a') }, // atardecer
  { en: 1.0,  arriba: hexARgb('#7a3d6a'), abajo: hexARgb('#f08a5a') }, // playa
]

const NOCHE = hexARgb('#0b0a20')
const REFLEJO = hexARgb('#ffd9a0')
const MAR_HORIZONTE = hexARgb('#5a6a9a')
const MAR_CERCA = hexARgb('#1a2446')

const PIERNA_COLOR = '#120e16'
const PIERNA_RGB = hexARgb(PIERNA_COLOR)
const LUZ_FUEGO = hexARgb('#ffa050')

// ============================================================
// CIELO Y ESTRELLAS
// ============================================================

function cieloEn(p: number): Degradado {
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

function dibujarCielo() {
  const altoBanda = Math.ceil(ALTO / BANDAS)

  for (let i = 0; i < BANDAS; i++) {
    ctx.fillStyle = rgbATexto(mezclar(cieloActual.arriba, cieloActual.abajo, i / (BANDAS - 1)))
    ctx.fillRect(0, i * altoBanda, ancho, altoBanda)
  }
}

function dibujarEstrellas(p: number, camY: number) {
  const visibilidad = clamp01((0.38 - p) / 0.3)
  if (visibilidad === 0) return

  const desplazamiento = Math.round(-camY * 0.05)
  const paso = Math.floor(tiempo * 3)

  ctx.globalAlpha = visibilidad
  ctx.fillStyle = '#fff6e0'

  for (let i = 0; i < NUM_ESTRELLAS; i++) {
    const x = Math.round(ancho / 2 + (azar(i, 21) - 0.5) * 900)
    if (x < 0 || x >= ancho) continue

    const y = Math.round(azar(i, 22) * 220) + desplazamiento

    const apagada = azar(i + paso * 1000, 23) < 0.08
    if (apagada) continue

    ctx.fillRect(x, y, 1, 1)

    if (azar(i, 24) < 0.06) {
      ctx.fillRect(x - 1, y, 3, 1)
      ctx.fillRect(x, y - 1, 1, 3)
    }
  }

  ctx.globalAlpha = 1
}

// ============================================================
// SOL
// ============================================================

function solX() {
  return Math.round(ancho / 2 + SOL_DX)
}

function dibujarSol(desplazamiento: number) {
  const cx = solX()
  const cy = SOL_Y + desplazamiento
  const r = SOL_RADIO

  ctx.fillStyle = '#fff1b8'
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy <= r * r) {
        ctx.fillRect(cx + dx, cy + dy, 1, 1)
      }
    }
  }
}

// ============================================================
// MONTAÑAS
// ============================================================

function montana(
  color: string,
  linea: number,
  alto: number,
  amplitud: number,
  frecuencia: number,
  semilla: number,
  octavas: number,
) {
  return (desplazamiento: number) => {
    ctx.fillStyle = color
    const base = linea + desplazamiento

    for (let x = 0; x < ancho; x++) {
      const xm = x - ancho / 2
      const h = amplitud * (ruidoFractal(xm * frecuencia, semilla, octavas) * 2 - 1)
      const cima = Math.round(base - h)
      ctx.fillRect(x, cima, 1, base + alto - cima)
    }
  }
}

// ============================================================
// MAR Y PLAYA
// ============================================================

// azul propio, con solo un toque del color del horizonte
function coloresMar(): Degradado {
  return {
    arriba: mezclar(MAR_HORIZONTE, cieloActual.abajo, 0.25),
    abajo: MAR_CERCA,
  }
}

function dibujarMar(desplazamiento: number) {
  const y0 = MAR_Y + desplazamiento
  const mar = coloresMar()
  const altoBanda = Math.ceil(MAR_ALTO / BANDAS_MAR)

  for (let i = 0; i < BANDAS_MAR; i++) {
    ctx.fillStyle = rgbATexto(mezclar(mar.arriba, mar.abajo, i / (BANDAS_MAR - 1)))
    ctx.fillRect(0, y0 + i * altoBanda, ancho, altoBanda)
  }

  // reflejo del sol, centelleando
  ctx.fillStyle = rgbATexto(mezclar(REFLEJO, mar.arriba, 0.15))
  const cx = solX()
  const paso = Math.floor(tiempo * 4)

  for (let fila = 2; fila < MAR_ALTO; fila += 3) {
    const w = Math.round((4 + fila * 0.12) * (0.5 + azar(fila + paso * 1000, 9)))
    ctx.fillRect(cx - Math.floor(w / 2), y0 + fila, w, 1)
  }
}

function dibujarPlaya(desplazamiento: number) {
  const fondo = PLAYA_Y + PLAYA_ALTO + desplazamiento
  const bordes: number[] = []
  const subidas: number[] = []

  // 1. arena seca
  ctx.fillStyle = '#d2ad82'
  for (let x = 0; x < ancho; x++) {
    const xm = x - ancho / 2
    const borde = Math.round(PLAYA_Y + desplazamiento + (ruido(xm * 0.04, 7) * 2 - 1) * 6)
    bordes.push(borde)
    ctx.fillRect(x, borde, 1, fondo - borde)
  }

  // 2. franja de arena mojada
  ctx.fillStyle = '#a88660'
  for (let x = 0; x < ancho; x++) {
    ctx.fillRect(x, bordes[x], 1, 8)
  }

  // 3. el agua que sube sobre la arena (mismo color que el mar cercano)
  ctx.fillStyle = rgbATexto(coloresMar().abajo)
  for (let x = 0; x < ancho; x++) {
    const xm = x - ancho / 2
    const subida = Math.round((Math.sin(tiempo * 1.2 + xm * 0.03) + 1) * 2.5)
    subidas.push(subida)
    ctx.fillRect(x, bordes[x], 1, subida)
  }

  // 4. espuma
  ctx.fillStyle = '#f0e0cc'
  for (let x = 0; x < ancho; x++) {
    ctx.fillRect(x, bordes[x] + subidas[x], 1, 1)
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

// ============================================================
// HOGUERA
// ============================================================

function fuegoX() {
  return Math.round(ancho / 2 + FUEGO_X)
}

// el "brillo" del fuego en este momento: lo comparten la luz y las piernas
function pulsoFuego() {
  return azar(Math.floor(tiempo * FUEGO_FPS), 31)  // 0..1
}

function avanzarFuego() {
  for (let x = 0; x < FUEGO_ANCHO; x++) {
    const d = Math.abs(x - (FUEGO_ANCHO - 1) / 2) / (FUEGO_ANCHO / 2)
    const brasa = MAX_CALOR * (1 - d * d) * (0.8 + Math.random() * 0.2)
    calor[(FUEGO_ALTO - 1) * FUEGO_ANCHO + x] = Math.round(brasa)
  }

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

function actualizarFuego() {
  const paso = Math.floor(tiempo * FUEGO_FPS)
  if (paso !== ultimoPasoFuego) {
    avanzarFuego()
    ultimoPasoFuego = paso
  }
}

// lecho de ceniza, piedras y ramas, vistos un poco desde arriba
function dibujarHoguera(desplazamiento: number) {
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
    linea(cx + dx * 4, cy + dy * 4, cx + dx * largo, cy + dy * largo, 3)

    ctx.fillStyle = '#e8601e'
    linea(cx + dx * 4, cy + dy * 4, cx + dx * 12, cy + dy * 12, 2)
  }
}

function dibujarLlamas(desplazamiento: number) {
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

// ============================================================
// NOCHE Y LUZ DEL FUEGO
// ============================================================

function oscuridad(p: number) {
  return clamp01((p - 0.6) / 0.35) * OSCURIDAD_MAX
}

function dibujarNoche(p: number, desplazamiento: number) {
  const nivel = oscuridad(p)
  if (nivel === 0) return

  const cx = fuegoX()
  const cy = FUEGO_SUELO + desplazamiento - 6
  const escala = 1 + (pulsoFuego() - 0.5) * 0.12

  // 1. capa de noche
  sctx.globalCompositeOperation = 'source-over'
  sctx.clearRect(0, 0, ancho, ALTO)
  sctx.fillStyle = rgbATexto(NOCHE)
  sctx.fillRect(0, 0, ancho, ALTO)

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
  ctx.globalAlpha = 0.18 * (nivel / OSCURIDAD_MAX)
  ctx.fillStyle = '#ff7a2a'
  elipse(ctx, cx, cy, 90 * escala, 45 * escala)

  ctx.globalAlpha = 1
}

// ============================================================
// PIERNAS (a contraluz, delante de todo)
// ============================================================

function dibujarPiernas(desplazamiento: number) {
  const rodilla = RODILLA_Y + desplazamiento
  if (rodilla >= ALTO) return

  const cx = fuegoX()
  const brillo = 0.75 + pulsoFuego() * 0.25
  const r = RODILLA_ANCHO / 2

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
        centro = cx + lado * RODILLA_DX
      } else {
        const t = (f - r) / (MUSLO_LARGO - r)
        const estrechamiento = t < 0.2 ? Math.sin((t / 0.2) * Math.PI) * 2 : 0
        mitad = r + (MUSLO_ANCHO / 2 - r) * t ** 0.7 - estrechamiento
        centro = cx + lado * (RODILLA_DX + (MUSLO_DX - RODILLA_DX) * t)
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

      // medio tono justo al lado del borde
      ctx.fillStyle = colorMedio
      ctx.fillRect(lado === -1 ? interior - 2 : interior + grosor, y, 2, 1)

      // borde iluminado
      ctx.fillStyle = colorBorde
      ctx.fillRect(interior, y, grosor, 1)

      // en la parte alta de la rótula, también algo de luz en el lado exterior
      if (f < r / 2) {
        ctx.fillStyle = colorMedio
        ctx.fillRect(lado === -1 ? izq : izq + w - 1, y, 1, 1)
      }
    }
  }
}

// ============================================================
// CAPAS DEL PAISAJE (de lejos a cerca)
// ============================================================

const cordilleraFrontal = montana('#2b1d3a', 205, 60, 12, 0.06, 3, 4)

function capaFrontal(desplazamiento: number) {
  cordilleraFrontal(desplazamiento)
  dibujarMar(desplazamiento)
  dibujarPlaya(desplazamiento)
}

const capas: Capa[] = [
  { velocidad: 0.1,  dibujar: dibujarSol },
  { velocidad: 0.3,  dibujar: montana('#8a6a9a', 145, 125, 25, 0.02, 1, 2) },
  { velocidad: 0.55, dibujar: montana('#5a3d6a', 175, 95, 18, 0.035, 2, 3) },
  { velocidad: 1,    dibujar: capaFrontal },
]

// ============================================================
// BUCLE PRINCIPAL
// ============================================================

function redimensionar() {
  ancho = Math.round(ALTO * window.innerWidth / window.innerHeight)
  canvas.width = ancho
  canvas.height = ALTO
  sombra.width = ancho
  sombra.height = ALTO
}

function progresoScroll() {
  const max = document.documentElement.scrollHeight - window.innerHeight
  return window.scrollY / max
}

function dibujar() {
  const p = progresoScroll()
  const camY = (p - INICIO) * RECORRIDO
  cieloActual = cieloEn(p)

  const dFuego = Math.round(-camY * FUEGO_V)
  const dPiernas = Math.round(-camY * PIERNAS_V)

  // 1. el mundo
  dibujarCielo()
  dibujarEstrellas(p, camY)
  for (const capa of capas) {
    capa.dibujar(Math.round(-camY * capa.velocidad))
  }
  dibujarHoguera(dFuego)

  // 2. la noche lo oscurece todo, menos donde llega la luz
  dibujarNoche(p, dFuego)

  // 3. las llamas son la luz: nunca se oscurecen
  dibujarLlamas(dFuego)

  // 4. tus piernas, delante de todo, a contraluz
  dibujarPiernas(dPiernas)
}

function bucle(ms: number) {
  tiempo = ms / 1000
  actualizarFuego()
  dibujar()
  requestAnimationFrame(bucle)
}

// ============================================================
// ARRANQUE
// ============================================================

history.scrollRestoration = 'manual'
window.addEventListener('resize', redimensionar)
redimensionar()

const max = document.documentElement.scrollHeight - window.innerHeight
window.scrollTo(0, INICIO * max)

requestAnimationFrame(bucle)