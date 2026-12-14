// RESUMEN: tarjeta del plan elegido en el paso Personaliza (Figma: "Resumen del plan/Desktop"):
// el saludo "¡Qué buen plan seleccionaste!", el nombre del plan, enlace "Cambiar plan" y una grilla de datos (precio, productos, regalos, despacho...).
import { Link } from "react-router"
import type { Plan } from "../../datos/suscripcion"
import { detalleBeneficio } from "../../datos/suscripcion"
import { formatoPrecio } from "../carrito/formato_precio"
import "../estilos/estilos.css"
import "./suscripcion.css"

type ResumenPlanProps = {
    plan: Plan
}

function ResumenPlan({ plan }: ResumenPlanProps) {
    return (
        <section className="tarjeta-base tarjeta-paso">
            <div className="resumen-plan-encabezado">
                <div>
                    <p className="resumen-plan-saludo">¡Qué buen plan seleccionaste!</p>
                    <h2 className="resumen-plan-nombre">{plan.nombre}</h2>
                </div>
                {/* Vuelve a la lista de planes ("#planes" baja directo hasta ella) */}
                <Link to="/suscripcion#planes" className="enlace-texto">Cambiar plan</Link>
            </div>

            <hr className="divisor" />

            {/* <dl> = "lista de definiciones": pares de etiqueta (<dt>) y valor (<dd>).
                Es la etiqueta de HTML pensada justo para mostrar datos así. */}
            <dl className="datos-grilla">
                <div className="dato">
                    <dt>Precio mensual</dt>
                    <dd>{formatoPrecio(plan.precio)}</dd>
                </div>
                <div className="dato">
                    <dt>Productos</dt>
                    <dd>{plan.productosMes} al mes</dd>
                </div>
                <div className="dato">
                    <dt>Regalos incluidos</dt>
                    <dd>
                        {plan.regalosIncluidos}
                        <span className="dato-detalle">{plan.nombreKit}</span>
                    </dd>
                </div>
                <div className="dato">
                    <dt>Despacho</dt>
                    <dd>Incluido</dd>
                </div>
                {/* El beneficio exclusivo solo aparece si el plan tiene uno ("" = no tiene) */}
                {plan.beneficioExclusivo !== "" && (
                    <div className="dato">
                        <dt>Beneficio exclusivo</dt>
                        <dd>
                            {plan.beneficioExclusivo}
                            <span className="dato-detalle">{detalleBeneficio}</span>
                        </dd>
                    </div>
                )}
            </dl>
        </section>
    )
}

export {ResumenPlan}
