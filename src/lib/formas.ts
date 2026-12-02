// Formas pixeladas. Reciben el contexto porque se usan en más de un canvas.

// Elipse rellena, dibujada con un rectángulo por fila.
export function elipse(c: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number) {
  const filas = Math.round(ry)
  for (let dy = -filas; dy <= filas; dy++) {
    const mitad = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / ry) ** 2)))
    c.fillRect(Math.round(cx) - mitad, Math.round(cy) + dy, mitad * 2 + 1, 1)
  }
}

// Línea de un grosor dado: un cuadrado en cada paso entre los dos puntos.
export function linea(
  c: CanvasRenderingContext2D,
  x0: number, y0: number,
  x1: number, y1: number,
  grosor: number,
) {
  const pasos = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))
  for (let i = 0; i <= pasos; i++) {
    const t = pasos === 0 ? 0 : i / pasos
    c.fillRect(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), grosor, grosor)
  }
}
