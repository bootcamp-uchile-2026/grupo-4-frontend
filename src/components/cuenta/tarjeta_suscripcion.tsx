// RESUMEN: caja verde "Próxima caja" del Resumen de Mi cuenta (Figma C1, bloque "Próxima caja").
// Tiene 3 versiones: suscripción activa (fecha de la próxima caja), pausada (hasta cuándo)
// y sin suscripción (invita a ver los planes).
import { Link } from "react-router"
import type { Suscripcion } from "../../datos/suscripcion"
import "../estilos/estilos.css"
import "./cuenta.css"

type TarjetaSuscripcionProps = {
    suscripcion: Suscripcion | null  // null = todavía no está suscrito
}

// Pone la primera letra en mayúscula: "viernes, 27 de..." → "Viernes, 27 de..."
function primeraMayuscula(texto: string) {
    return texto.charAt(0).toUpperCase() + texto.slice(1)
}

function TarjetaSuscripcion({ suscripcion }: TarjetaSuscripcionProps) {
    // Los 3 textos de la caja y el botón cambian según el caso.
    // Partimos con el caso "sin suscripción" y después lo cambiamos si hace falta.
    let antetitulo = "SIN SUSCRIPCIÓN"
    let titulo = "Recibe una caja cada mes"
    let detalle = "Productos artesanales elegidos para ti"
    let textoBoton = "Ver planes"
    let enlaceBoton = "/suscripcion"

    if (suscripcion && suscripcion.estado === "pausada") {
        antetitulo = "SUSCRIPCIÓN PAUSADA"
        titulo = "Sin cajas por ahora"
        detalle = "Hasta el " + suscripcion.pausadaHasta
        textoBoton = "Ver suscripción"
        enlaceBoton = "/cuenta/suscripcion"
    }

    if (suscripcion && suscripcion.estado === "activa") {
        antetitulo = "SUSCRIPCIÓN ACTIVA"
        titulo = "Próxima caja"
        detalle = primeraMayuscula(suscripcion.proximaCaja)
        textoBoton = "Ver suscripción"
        enlaceBoton = "/cuenta/suscripcion"
    }

    return (
      <div className="caja-proxima">
        <div className="textos-caja-proxima">
          <p className="antetitulo-caja-proxima">{antetitulo}</p>
          <p className="titulo-caja-proxima">{titulo}</p>
          <p className="detalle-caja-proxima">{detalle}</p>
        </div>
        {/* boton-mis-datos: mismo botón de 44px que usa "Mis datos" */}
        <Link to={enlaceBoton} className="boton boton-secundario boton-mis-datos">{textoBoton}</Link>
      </div>
    )
}

export {TarjetaSuscripcion}
