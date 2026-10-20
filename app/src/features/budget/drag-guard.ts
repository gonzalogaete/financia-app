/**
 * Al soltar un sobre arrastrado (Finan-036), el navegador dispara además un "clic" sobre la fila.
 * Esta marca evita que ese clic abra el sobre. Vive fuera de React: solo se lee en el clic.
 */
let releasedAt = 0

export const markDragEnd = () => {
  releasedAt = Date.now()
}

export const wasJustDragged = () => Date.now() - releasedAt < 400
