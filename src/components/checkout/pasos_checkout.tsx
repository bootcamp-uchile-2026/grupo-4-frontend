// RESUMEN: el indicador de pasos del checkout (Figma "Stepper checkout compra desktop").
// Muestra 1 Datos — 2 Entrega — 3 Pago. El paso actual va en un círculo verde relleno,
// los pasos ya hechos llevan un ✓ con su nombre en verde (y la línea que sigue también verde),
// y los que faltan van en un círculo con borde gris (Figma 442:31967).
// Fragment agrupa varios elementos sin agregar una etiqueta extra al HTML.
import { Fragment } from "react"
import iconoCheck from "../../assets/iconos/check-casilla.svg"
import "../estilos/estilos.css"
import "./checkout.css"

// Nombres de los 3 pasos del checkout, en orden.
const pasos = ["Datos", "Entrega", "Pago"]

type PasosCheckoutProps = {
    pasoActual: number  // número del paso en que está el usuario (1, 2 o 3)
}

function PasosCheckout({ pasoActual }: PasosCheckoutProps) {
    // Usamos <ol> (lista ORDENADA) porque los pasos tienen un orden.
    // El navegador le pone números automáticos ("1.", "2."...) a cada <li> de un <ol>;
    // como nosotros dibujamos el número dentro del círculo, los quitamos con "list-style: none".
    return(
      <ol className="pasos-checkout" aria-label="Pasos de la compra">
        {/* Recorremos la lista de pasos. "indice" empieza en 0, por eso sumamos 1. */}
        {pasos.map((nombre, indice) => {
            const numero = indice + 1
            const esActual = numero === pasoActual
            const estaHecho = numero < pasoActual
            const esUltimo = numero === pasos.length

            // La clase cambia el color del círculo y del texto (ver checkout.css).
            let clase = "paso-checkout"
            if (esActual) clase = "paso-checkout actual"
            if (estaHecho) clase = "paso-checkout hecho"

            // El "key" va en el elemento de más afuera para que React distinga cada paso.
            return (
              <Fragment key={nombre}>
                <li className={clase} aria-current={esActual ? "step" : undefined}>
                  <span className="circulo-paso-checkout">
                    {/* Paso hecho = ✓. Si no, su número. */}
                    {estaHecho ? <img src={iconoCheck} alt="" width="16" height="16" /> : numero}
                  </span>
                  <span>
                    {nombre}
                    {/* Texto solo para lectores de pantalla (la clase lo esconde de la vista) */}
                    {estaHecho && <span className="sr-only"> (listo)</span>}
                  </span>
                </li>

                {/* La línea que une los pasos va entre ellos, no después del último.
                    Si el paso de su izquierda ya está hecho, la línea va verde. */}
                {!esUltimo && (
                  <li className={estaHecho ? "conector-paso-checkout hecho" : "conector-paso-checkout"} aria-hidden="true"></li>
                )}
              </Fragment>
            )
        })}
      </ol>
    )
}

export {PasosCheckout}
