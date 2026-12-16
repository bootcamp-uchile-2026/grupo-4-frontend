// RESUMEN: los dos botones de abajo de cada paso: "Volver" (izquierda) y "Continuar" (derecha).
// "Continuar" queda desactivado (gris) mientras falte elegir algo en el paso.
// Son botones L del Figma (52px, texto 18px) con flechas de 24px descargadas del Figma.
import { Link } from "react-router"
import chevronIzquierda from "../../assets/iconos/chevron-izquierda-cafe-24.svg"
import chevronDerecha from "../../assets/iconos/chevron-derecha-crema-24.svg"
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
            {/* alt="" = las flechas son adorno: el lector de pantalla no las lee */}
            <Link to={volverA} className="boton boton-terciario boton-paso boton-volver-paso">
                <img src={chevronIzquierda} alt="" width={24} height={24} /> Volver
            </Link>
            {/* disabled = el navegador no deja apretarlo, y estilos.css lo pinta gris */}
            <button type="button" className="boton boton-primario boton-paso" disabled={!puedeContinuar} onClick={onContinuar}>
                {textoContinuar} <img src={chevronDerecha} alt="" width={24} height={24} />
            </button>
        </div>
    )
}

export {BotonesPaso}
