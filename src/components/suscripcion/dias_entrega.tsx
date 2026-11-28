// RESUMEN: tarjeta "Días de entrega" (Figma: paso Entregas).
// Cada entrega es un menú desplegable ("Primer viernes de cada mes"...). Según el plan
// se puede "+ Agregar otra entrega" (máximo 2) y los productos se reparten entre ellas.
// Abajo muestra la fecha estimada de la próxima entrega.
import { opcionesEntrega } from "../../datos/suscripcion"
import type { Plan } from "../../datos/suscripcion"
import { fechaLarga, primeraEntrega } from "../../datos/fechas"
import iconoCalendario from "../../assets/suscripcion/calendario.svg"
import "../estilos/estilos.css"
import "./suscripcion.css"

type DiasEntregaProps = {
    plan: Plan
    entregas: number[]                       // ej: [4] o [1, 3] (qué viernes del mes)
    onCambiar: (entregas: number[]) => void  // entrega la lista nueva
}

function DiasEntrega({ plan, entregas, onCambiar }: DiasEntregaProps) {
    // Los productos se reparten en partes iguales. Ej: 12 productos en 2 entregas = 6 cada una.
    // Math.floor redondea hacia abajo por si la división no es exacta.
    const productosPorEntrega = Math.floor(plan.productosMes / entregas.length)
    const puedeAgregar = entregas.length < plan.entregasMaximas

    // Cambia el día de UNA entrega (la de la posición "indice").
    function cambiarDia(indice: number, numero: number) {
        // "map" arma una lista nueva: igual a la anterior, salvo en la posición que cambió.
        const nuevas = entregas.map((dia, i) => {
            if (i === indice) {
                return numero
            }
            return dia
        })
        onCambiar(nuevas)
    }

    // Agrega una entrega. Le ponemos un viernes que no esté usado todavía.
    function agregarEntrega() {
        let libre = 1
        for (const opcion of opcionesEntrega) {
            if (!entregas.includes(opcion.numero)) {
                libre = opcion.numero
                break   // "break" corta el for: ya encontramos uno libre
            }
        }
        onCambiar([...entregas, libre])
    }

    // Quita la entrega de la posición "indice".
    function quitarEntrega(indice: number) {
        onCambiar(entregas.filter((_dia, i) => i !== indice))
    }

    return (
        <section className="tarjeta-base tarjeta-paso">
            <div className="encabezado-tarjeta-paso">
                <h2>Días de entrega</h2>
                <p>
                    {plan.entregasMaximas > 1
                        ? "Tu plan permite entre 1 y " + plan.entregasMaximas + " entregas mensuales."
                        : "Tu plan incluye 1 entrega mensual."}
                </p>
            </div>

            {entregas.map((dia, indice) => {
                // Un id distinto por entrega, para unir cada <label> con su <select>.
                const idSelect = "entrega-" + indice

                return (
                    <div key={indice} className="entrega-fila">
                        <div className="entrega-fila-encabezado">
                            <label htmlFor={idSelect}>Entrega {indice + 1}</label>
                            {/* La primera entrega no se puede quitar: siempre debe haber al menos una */}
                            {indice > 0 && (
                                <button type="button" className="boton boton-terciario boton-sm" onClick={() => quitarEntrega(indice)}>
                                    Quitar
                                </button>
                            )}
                        </div>
                        <div className="entrega-fila-campos">
                            {/* <select> es el menú desplegable. Su "value" es un número, pero el
                                navegador lo entrega como texto: Number(...) lo vuelve a convertir en número. */}
                            <select
                                id={idSelect}
                                className="campo"
                                value={dia}
                                onChange={(evento) => cambiarDia(indice, Number(evento.target.value))}
                            >
                                {opcionesEntrega.map((opcion) => (
                                    // Desactivamos los viernes que ya usa OTRA entrega (no se pueden repetir).
                                    <option
                                        key={opcion.numero}
                                        value={opcion.numero}
                                        disabled={entregas.includes(opcion.numero) && opcion.numero !== dia}
                                    >
                                        {opcion.texto}
                                    </option>
                                ))}
                            </select>
                            <span className="entrega-productos">{productosPorEntrega} productos</span>
                        </div>
                    </div>
                )
            })}

            {/* Solo si el plan permite más entregas de las que ya tiene */}
            {puedeAgregar && (
                <button type="button" className="boton boton-secundario" onClick={agregarEntrega}>
                    + Agregar otra entrega
                </button>
            )}

            <div className="aviso-fecha">
                <img src={iconoCalendario} alt="" width={20} height={20} />
                <p>
                    <span>Próxima entrega estimada</span>
                    <strong>{fechaLarga(primeraEntrega(entregas), true)}</strong>
                </p>
            </div>
        </section>
    )
}

export {DiasEntrega}
