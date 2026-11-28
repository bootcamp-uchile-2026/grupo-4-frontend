// RESUMEN: los dos botones de abajo de cada paso: "‹ Volver" (izquierda) y "Continuar ›" (derecha).
// "Continuar" queda desactivado (gris) mientras falte elegir algo en el paso.
import { Link } from "react-router"
import "../estilos/estilos.css"
import "./suscripcion.css"

type BotonesPasoProps = {
    volverA: string           // a qué dirección lleva "Volver", ej: "/suscripcion"
    textoContinuar: string    // ej: "Continuar a entregas"
    puedeContinuar: boolean   // false = el botón queda gris y no se puede apretar
    onContinuar: () => void   // qué hacer al apretar "Continuar"
}

function BotonesPaso({ volverA, textoContinuar, puedeContinuar, onContinuar }: BotonesPasoProps) {
    return (
        <div className="botones-paso">
            {/* "‹" y "›" son caracteres de texto (no imágenes). aria-hidden: el lector de pantalla no los lee. */}
            <Link to={volverA} className="boton boton-terciario boton-lg">
                <span aria-hidden="true">‹</span> Volver
            </Link>
            {/* disabled = el navegador no deja apretarlo, y estilos.css lo pinta gris */}
            <button type="button" className="boton boton-primario boton-lg" disabled={!puedeContinuar} onClick={onContinuar}>
                {textoContinuar} <span aria-hidden="true">›</span>
            </button>
        </div>
    )
}

export {BotonesPaso}
