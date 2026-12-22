// RESUMEN: caja verde "Próxima caja" del Resumen de Mi cuenta (Figma C1, bloque "Próxima caja").
// Tiene 3 versiones: suscripción activa (fecha de la próxima caja), pausada (hasta cuándo)
// y sin suscripción (invita a ver los planes). Las fechas vienen de la API ("2027-01-10").
import { Link } from "react-router"
import type { Suscripcion } from "../../datos/suscripcion"
import { fechaDesdeApi, fechaLarga } from "../../datos/fechas"
import "../estilos/estilos.css"
import "./cuenta.css"

type TarjetaSuscripcionProps = {
    suscripcion: Suscripcion | null  // null = todavía no está suscrito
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
        // pausaHasta = el día en que vuelve a estar activa
        if (suscripcion.pausaHasta !== "") {
            detalle = "Hasta el " + fechaLarga(fechaDesdeApi(suscripcion.pausaHasta), false)
        } else {
            detalle = "Hasta que la reactives"
        }
        textoBoton = "Ver suscripción"
        enlaceBoton = "/cuenta/suscripcion"
    }

    if (suscripcion && suscripcion.estado === "activa") {
        antetitulo = "SUSCRIPCIÓN ACTIVA"
        titulo = "Próxima caja"
        // fechaLarga(..., true) ya pone el día con mayúscula: "Domingo, 10 de enero de 2027"
        if (suscripcion.proximaEntrega !== "") {
            detalle = fechaLarga(fechaDesdeApi(suscripcion.proximaEntrega), true)
        } else {
            detalle = "Por confirmar"
        }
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
