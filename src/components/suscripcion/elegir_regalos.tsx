// RESUMEN: después de elegir el estilo, muestra sus 4 regalos para marcar los que quiere.
// Se pueden marcar varios (por eso son casillas, "checkbox"), pero no más de los que incluye el plan.
//
// Según el Figma "3. Selección regalos" (Desktop ready for dev): las 4 tarjetas van justo debajo
// de las de estilo, sin título a la vista, con la casilla arriba a la derecha de la foto
// y el nombre centrado. El título y el contador quedan solo para el lector de pantalla (sr-only).
import { regalos } from "../../datos/suscripcion"
import type { Estilo } from "../../datos/suscripcion"
import "../estilos/estilos.css"
import "./suscripcion.css"

type ElegirRegalosProps = {
    estilo: Estilo                           // de qué estilo mostrar los regalos
    elegidos: string[]                       // nombres de los regalos ya marcados
    maximo: number                           // cuántos puede elegir (1, 2 o 3)
    onCambiar: (elegidos: string[]) => void  // entrega la lista nueva cada vez que marca o desmarca
}

function ElegirRegalos({ estilo, elegidos, maximo, onCambiar }: ElegirRegalosProps) {
    // Solo los regalos del estilo elegido.
    const regalosDelEstilo = regalos.filter((regalo) => regalo.estilo === estilo)
    // ¿Ya llegó al máximo? Entonces los que no están marcados se desactivan.
    const llegoAlMaximo = elegidos.length >= maximo

    // Se llama al marcar o desmarcar un regalo.
    function alternar(nombre: string) {
        if (elegidos.includes(nombre)) {
            // Ya estaba marcado → lo sacamos. "filter" deja todos MENOS ese.
            onCambiar(elegidos.filter((elegido) => elegido !== nombre))
        } else {
            // No estaba → lo agregamos al final ("..." copia la lista anterior).
            onCambiar([...elegidos, nombre])
        }
    }

    return (
        <fieldset className="grupo-opciones grupo-regalos">
            {/* sr-only = no se ve en pantalla (el Figma no lo dibuja), pero el lector de pantalla
                sí lo lee, así sabe qué son estas casillas */}
            <legend className="sr-only">Elige tus regalos</legend>
            {/* aria-live="polite": el lector de pantalla avisa cuando el número cambia */}
            <p className="sr-only" aria-live="polite">
                {elegidos.length} de {maximo} regalos seleccionados
            </p>

            <ul className="kit-regalos">
                {regalosDelEstilo.map((regalo) => {
                    const estaElegido = elegidos.includes(regalo.nombre)
                    // Se desactiva si ya completó el máximo y este no es uno de los elegidos.
                    const desactivado = llegoAlMaximo && !estaElegido

                    return (
                        <li key={regalo.nombre}>
                            {/* El <label> hace que toda la tarjeta marque la casilla.
                                La clase extra pinta el borde verde cuando está elegido. */}
                            <label className={estaElegido ? "kit-regalo regalo-opcion regalo-elegido" : "kit-regalo regalo-opcion"}>
                                <img src={regalo.imagen} alt="" />
                                {/* La casilla va arriba a la derecha, sobre la foto (ver suscripcion.css) */}
                                <input
                                    type="checkbox"
                                    className="casilla casilla-regalo"
                                    checked={estaElegido}
                                    disabled={desactivado}
                                    onChange={() => alternar(regalo.nombre)}
                                />
                                <span className="regalo-opcion-pie">{regalo.nombre}</span>
                            </label>
                        </li>
                    )
                })}
            </ul>
        </fieldset>
    )
}

export {ElegirRegalos}
