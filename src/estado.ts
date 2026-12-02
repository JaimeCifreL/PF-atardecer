import type { Degradado } from './tipos'

export const canvas = document.querySelector<HTMLCanvasElement>('#escena')!
export const ctx = canvas.getContext('2d')!

// Lo que cambia mientras la página está abierta.
// Es un objeto (y no varias `let` sueltas) porque los módulos que lo importan
// pueden leer y modificar sus propiedades, pero no reasignar una `let` ajena.
export const estado = {
  ancho: 0,                 // ancho del canvas en píxeles de arte
  tiempo: 0,                // segundos desde que se abrió la página
  dt: 0,                    // segundos desde el fotograma anterior
  p: 0,                     // progreso de scroll suavizado: 0 arriba … 1 abajo
  camY: 0,                  // desplazamiento de la cámara respecto a la vista inicial
  cielo: { arriba: [0, 0, 0], abajo: [0, 0, 0] } as Degradado,
  reducirMovimiento: false, // el usuario pidió menos animaciones en su sistema
}

// x de algo situado a `dx` píxeles del centro de la pantalla.
// En pantallas estrechas (móvil) acerca las cosas al centro para que no se salgan.
export function xDesdeCentro(dx: number) {
  const limite = estado.ancho * 0.3
  const d = Math.sign(dx) * Math.min(Math.abs(dx), limite)
  return Math.round(estado.ancho / 2 + d)
}
