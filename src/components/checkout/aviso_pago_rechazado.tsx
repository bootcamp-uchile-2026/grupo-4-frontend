// RESUMEN: aviso "No pudimos procesar tu pago" (Figma "Aviso pago rechazado").
// Lo usan el paso Pago del checkout y el paso Pago de la suscripción; solo cambia el texto de abajo.
// Tiene el botón "Reintentar pago" y una X para cerrarlo.
import iconoAlerta from "../../assets/iconos/pago-rechazado.svg"
import iconoCerrar from "../../assets/iconos/cerrar-aviso.svg"
import "../estilos/estilos.css"
import "./aviso_pago_rechazado.css"

// id del aviso: lo usan las páginas para bajar la pantalla hasta él cuando aparece.
const ID_AVISO_PAGO_RECHAZADO = "aviso-pago-rechazado"

type AvisoPagoRechazadoProps = {
    texto: string               // la explicación de abajo del título
    onReintentar: () => void    // botón "Reintentar pago"
    onCerrar: () => void        // la X
}

function AvisoPagoRechazado({ texto, onReintentar, onCerrar }: AvisoPagoRechazadoProps) {
    return (
        // role="alert" hace que el lector de pantalla lo lea apenas aparece.
        <div id={ID_AVISO_PAGO_RECHAZADO} className="aviso-pago-rechazado" role="alert">
            <img src={iconoAlerta} alt="" width="24" height="24" />
            <div className="aviso-pago-textos">
                <strong>No pudimos procesar tu pago</strong>
                <p>{texto}</p>
            </div>
            <button type="button" className="boton boton-secundario boton-reintentar" onClick={onReintentar}>
                Reintentar pago
            </button>
            <button type="button" className="cerrar-aviso-pago" aria-label="Cerrar aviso" onClick={onCerrar}>
                <img src={iconoCerrar} alt="" width="20" height="20" />
            </button>
        </div>
    )
}

export { AvisoPagoRechazado, ID_AVISO_PAGO_RECHAZADO }
