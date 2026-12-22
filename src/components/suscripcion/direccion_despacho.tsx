// RESUMEN: tarjeta "Dirección de despacho" (Figma: paso Entregas).
// Muestra las direcciones guardadas en la cuenta (vienen de la API, /direcciones) para elegir una.
// La API de suscripción pide el id de una dirección guardada, por eso ya no se puede escribir una a mano:
// para usar otra, hay que agregarla en Mi cuenta → Mis datos (enlace al final de la tarjeta).
// La predeterminada lleva la etiqueta "Predeterminada", igual que en Mis datos.
import { Link } from "react-router"
import type { DireccionGuardada } from "../../datos/direcciones"
import { direccionCompleta } from "../../datos/checkout"
import "../estilos/estilos.css"
import "./suscripcion.css"

type DireccionDespachoProps = {
    direcciones: DireccionGuardada[]      // las direcciones guardadas en la cuenta
    cargando: boolean                     // true = todavía llegan de la API
    elegida: number                       // id de la dirección marcada (0 = ninguna)
    onElegir: (id: number) => void
}

function DireccionDespacho({ direcciones, cargando, elegida, onElegir }: DireccionDespachoProps) {
    return (
        <section className="tarjeta-base tarjeta-paso">
            <div className="encabezado-tarjeta-paso">
                <h2>Dirección de despacho</h2>
                <p>Confirma dónde quieres recibir tus entregas.</p>
            </div>

            {cargando && <p className="opcion-detalle">Cargando tus direcciones...</p>}

            {!cargando && direcciones.length === 0 && (
                <p className="opcion-detalle">Todavía no tienes direcciones guardadas.</p>
            )}

            {direcciones.length > 0 && (
                <div className="opciones-lista" role="radiogroup" aria-label="Dirección de despacho">
                    {/* Cada opción es un <label> con un radio adentro: tocar la fila marca el radio */}
                    {direcciones.map((direccion) => (
                        <label key={direccion.id} className={elegida === direccion.id ? "opcion-fila opcion-elegida" : "opcion-fila"}>
                            <input
                                type="radio"
                                name="direccion"
                                className="radio"
                                checked={elegida === direccion.id}
                                onChange={() => onElegir(direccion.id)}
                            />
                            <span>
                                {/* Si tiene alias ("Casa"), es el título; si no, "Dirección guardada" */}
                                <span className="opcion-titulo">
                                    {direccion.alias !== "" ? direccion.alias : "Dirección guardada"}
                                    {direccion.esPredeterminado && " · Predeterminada"}
                                </span>
                                <span className="opcion-detalle">{direccionCompleta(direccion)}</span>
                            </span>
                        </label>
                    ))}
                </div>
            )}

            {/* Para usar otra dirección, se agrega en Mis datos (el borrador queda guardado: puede volver aquí) */}
            <Link to="/cuenta/mis-datos" className="enlace-texto">Agregar una dirección en Mis datos</Link>
        </section>
    )
}

export {DireccionDespacho}
