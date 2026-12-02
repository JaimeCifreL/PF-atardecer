// Todos los números "de diseño" de la escena, en un solo sitio.
// Las posiciones y son en la vista inicial (el atardecer), en píxeles de arte.

// ------------------------------------------------------------
// Escena y cámara
// ------------------------------------------------------------
export const ALTO = 270          // alto del canvas en píxeles de arte
export const INICIO = 0.45       // progreso de scroll donde arranca (atardecer)
export const RECORRIDO = 810     // píxeles que recorre la cámara de arriba a abajo
export const SUAVIDAD = 6        // lo rápido que la cámara alcanza al scroll (más = más rápido)

// ------------------------------------------------------------
// Cielo, sol, luna y estrellas
// ------------------------------------------------------------
export const BANDAS = 12

export const SOL_DX = 40         // distancia al centro de la pantalla
export const SOL_Y = 140
export const SOL_RADIO = 12

export const LUNA_DX = -110
export const LUNA_Y = 40
export const LUNA_RADIO = 9

export const NUM_ESTRELLAS = 220

export const FUGAZ_CICLO = 5         // cada cuántos segundos puede pasar una
export const FUGAZ_PROBABILIDAD = 0.6
export const FUGAZ_DURACION = 0.6    // segundos que tarda en cruzar
export const FUGAZ_ESTELA = 8        // píxeles de cola

// ------------------------------------------------------------
// Gaviotas
// ------------------------------------------------------------
export const GAVIOTAS = [
  { y: 95, velocidad: 9, fase: 0 },
  { y: 108, velocidad: 12, fase: 0.37 },
  { y: 88, velocidad: 10.5, fase: 0.71 },
]

// ------------------------------------------------------------
// Mar, barco y playa
// ------------------------------------------------------------
export const MAR_Y = 255
export const MAR_ALTO = 145
export const BANDAS_MAR = 6

export const BARCO_DX = -60

export const PLAYA_Y = 395
export const PLAYA_ALTO = 340
export const NUM_GRANOS = 400

// ------------------------------------------------------------
// Noche en la playa
// ------------------------------------------------------------
export const OSCURIDAD_MAX = 0.8
export const ANILLOS_LUZ: [number, number, number][] = [
  // radioX, radioY, cuánta oscuridad quita
  [160, 80, 0.35],
  [105, 52, 0.35],
  [60, 30, 0.5],
]

// ------------------------------------------------------------
// Hoguera (más cerca que la playa)
// ------------------------------------------------------------
export const FUEGO_V = 1.2         // velocidad de su capa
export const FUEGO_SUELO = 700     // y del centro de la hoguera
export const FUEGO_X = 0           // respecto al centro de la pantalla
export const FUEGO_CELDA = 4       // cada celda del fuego se dibuja como 4×4 píxeles
export const FUEGO_ANCHO = 15      // en celdas
export const FUEGO_ALTO = 16       // en celdas
export const MAX_CALOR = 16
export const FUEGO_FPS = 6
export const NUM_RAMAS = 9
export const NUM_PIEDRAS = 12
export const COLORES_FUEGO = ['#a8281a', '#e8601e', '#ffa838', '#ffe9a0']

export const CHISPAS_POR_SEGUNDO = 7
export const MAX_CHISPAS = 40
export const CHISPAS_AL_AVIVAR = 30

// Cuánto dura encendida (segundos) y qué parte final es la agonía (la llama se apaga poco a poco).
// Para probar sin esperar 25 minutos: abre la web con ?duracion=60 (en segundos).
export const HOGUERA_DURACION = 25 * 60
export const HOGUERA_AGONIA = 0.2   // el último 20%: 5 de los 25 minutos

// ------------------------------------------------------------
// Piernas (lo más cercano)
// ------------------------------------------------------------
export const PIERNAS_V = 1.6
export const RODILLA_Y = 908       // y de lo alto de las rodillas
export const RODILLA_DX = 80       // distancia de cada rodilla al centro
export const RODILLA_ANCHO = 46
export const MUSLO_DX = 95         // distancia de cada muslo al centro, abajo del todo
export const MUSLO_ANCHO = 111
export const MUSLO_LARGO = 150
export const PIERNAS_ANCHO_REF = 360  // por debajo de este ancho de pantalla, las piernas se estrechan
