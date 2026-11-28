// RESUMEN: la barra de pasos de arriba (Figma: "Stepper"): 1 Personaliza — 2 Entregas — 3 Pago.
// Los pasos ya hechos muestran un ✓, el actual va en verde relleno y los que faltan, en gris.
// Fragment agrupa varios elementos sin agregar una etiqueta extra al HTML.
import { Fragment } from "react"
import iconoCheck from "../../assets/suscripcion/check-blanco.svg"
import "../estilos/estilos.css"
import "./suscripcion.css"

// Los nombres de los 3 pasos, en orden.
const pasos = ["Personaliza", "Entregas", "Pago"]

type PasosSuscripcionProps = {
    pasoActual: number   // 1, 2 o 3
}

function PasosSuscripcion({ pasoActual }: PasosSuscripcionProps) {
    return (
        // <ol> = lista ordenada. list-style: none (en suscripcion.css) quita los "1." "2." automáticos.
        <ol className="pasos-suscripcion">
            {pasos.map((nombre, indice) => {
                const numero = indice + 1
                const esUltimo = numero === pasos.length

                // Cada paso está en uno de 3 estados. Lo guardamos como texto para usarlo en la clase CSS.
                let estado = "pendiente"
                if (numero < pasoActual) {
                    estado = "hecho"
                } else if (numero === pasoActual) {
                    estado = "actual"
                }

                return (
                    <Fragment key={nombre}>
                        {/* La clase queda, por ejemplo, "paso-suscripcion-item paso-hecho" */}
                        <li
                            className={"paso-suscripcion-item paso-" + estado}
                            aria-current={estado === "actual" ? "step" : undefined}
                        >
                            <span className="paso-suscripcion-circulo">
                                {/* Si el paso ya está hecho, en vez del número va un ✓ */}
                                {estado === "hecho" ? <img src={iconoCheck} alt="Listo:" width={16} height={16} /> : numero}
                            </span>
                            {nombre}
                        </li>

                        {/* La línea que une con el paso siguiente (el último no la lleva).
                            Si el paso ya está hecho, la línea va verde. */}
                        {!esUltimo && (
                            <li
                                className={estado === "hecho" ? "paso-suscripcion-linea paso-linea-hecha" : "paso-suscripcion-linea"}
                                aria-hidden="true"
                            ></li>
                        )}
                    </Fragment>
                )
            })}
        </ol>
    )
}

export {PasosSuscripcion}
