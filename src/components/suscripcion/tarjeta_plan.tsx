// RESUMEN: tarjeta horizontal de un plan (Figma: "Card de plan desktop"):
// foto | nombre, descripción y beneficios con ✓ | precio y botón "Suscribirme"
// (o "Cambiar a este plan" si ya tiene otro, o "Tu plan actual" desactivado si es el suyo).
import type { Plan } from "../../datos/suscripcion"
import { formatoPrecio } from "../carrito/formato_precio"
import iconoCheck from "../../assets/suscripcion/check.svg"
import "../estilos/estilos.css"
import "./suscripcion.css"

type TarjetaPlanProps = {
    plan: Plan
    esActual: boolean     // true = el usuario ya está suscrito a este plan
    tieneSuscripcion: boolean   // true = ya tiene un plan: el botón dice "Cambiar a este plan"
    onElegir: () => void  // se llama al apretar "Suscribirme"
}

function TarjetaPlan({ plan, esActual, tieneSuscripcion, onElegir }: TarjetaPlanProps) {
    return (
        // Si es su plan actual, la tarjeta lleva un borde verde (clase extra).
        <article className={esActual ? "plan-tarjeta plan-tarjeta-actual" : "plan-tarjeta"}>
            {/* Columna 1: la foto. alt="" porque es decorativa: el nombre del plan ya está escrito al lado. */}
            <div className="plan-foto imagen-placeholder">
                {plan.imagen && <img src={plan.imagen} alt="" />}
            </div>

            {/* Columna 2: el detalle */}
            <div className="plan-detalle">
                <p className="suscripcion-antetitulo">{plan.productosMes} productos al mes</p>
                <h3>{plan.nombre}</h3>
                <p className="plan-descripcion">{plan.descripcion}</p>
                <ul className="plan-beneficios">
                    {plan.beneficios.map((beneficio) => (
                        <li key={beneficio}>
                            <img src={iconoCheck} alt="" width={16} height={16} />
                            {beneficio}
                        </li>
                    ))}
                </ul>
            </div>

            {/* Columna 3: el precio y el botón */}
            <div className="plan-precio">
                <p className="plan-valor">{formatoPrecio(plan.precio)} <span>/ mes</span></p>
                {/* Si ya es su plan, el botón queda desactivado y cambia el texto.
                    Si tiene otro plan, el botón sirve para cambiarse a este. */}
                <button type="button" className="boton boton-primario" onClick={onElegir} disabled={esActual}>
                    {esActual ? "Tu plan actual" : tieneSuscripcion ? "Cambiar a este plan" : "Suscribirme"}
                </button>
                <p className="plan-sin-compromisos">Sin compromisos</p>
            </div>
        </article>
    )
}

export {TarjetaPlan}
