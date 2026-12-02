// "Azar" determinista: misma entrada → mismo resultado. 0..1
export function azar(n: number, semilla: number) {
  const s = Math.sin(n * 127.1 + semilla * 311.7) * 43758.5453
  return s - Math.floor(s)
}

// Value noise 1D: valores al azar en los enteros, unidos suavemente. 0..1
export function ruido(x: number, semilla: number) {
  const i = Math.floor(x)
  const f = x - i
  const a = azar(i, semilla)
  const b = azar(i + 1, semilla)
  const t = f * f * (3 - 2 * f)  // smoothstep
  return a + (b - a) * t
}

// Varias octavas de ruido: forma general + detalles. 0..1
export function ruidoFractal(x: number, semilla: number, octavas: number) {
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

export function clamp01(v: number) {
  return Math.min(1, Math.max(0, v))
}
