export type RGB = [number, number, number]

export type Degradado = { arriba: RGB; abajo: RGB }

export type Capa = {
  velocidad: number  // 0 = no se mueve, 1 = se mueve con el scroll
  dibujar: (desplazamiento: number) => void
}
