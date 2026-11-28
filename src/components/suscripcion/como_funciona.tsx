// RESUMEN: sección "¿Cómo funciona?" de la página de suscripción (Figma: 4 pasos numerados).
// Es contenido fijo: no tiene botones ni recibe props.
import "../estilos/estilos.css"
import "./suscripcion.css"

// Los 4 pasos. Agregar o cambiar uno es solo editar esta lista.
const pasos = [
    { titulo: "Elige tu opción", descripcion: "Encuentra la sobremesa que más se parece a ti." },
    { titulo: "Recibe cada mes", descripcion: "Una selección de productos artesanales llega directo a tu casa." },
    { titulo: "Descubre nuevos sabores", descripcion: "Nosotros seleccionamos productos y productores para sorprenderte." },
    { titulo: "Comparte y disfruta", descripcion: "Arma la mesa, invita a quien quieras y disfruta la sobremesa." },
]

function ComoFunciona() {
    return (
        <section className="suscripcion-seccion suscripcion-seccion-clara">
            <div className="contenedor">
                <div className="suscripcion-encabezado">
                    <h2>¿Cómo funciona?</h2>
                </div>

                {/* <ol> = lista ORDENADA, porque los pasos van en orden.
                    Los números automáticos del navegador ("1.", "2.") los quita suscripcion.css con list-style: none. */}
                <ol className="pasos-informativos">
                    {pasos.map((paso, indice) => {
                        // indice empieza en 0. padStart(2, "0") rellena con un 0 a la izquierda: 1 → "01".
                        const numero = String(indice + 1).padStart(2, "0")
                        const esUltimo = indice === pasos.length - 1

                        return (
                            <li key={paso.titulo} className="paso-informativo">
                                <div className="paso-informativo-linea">
                                    <span className="paso-informativo-numero">{numero}</span>
                                    {/* La línea une con el paso siguiente: el último no la lleva (así lo pide el Figma) */}
                                    {!esUltimo && <hr />}
                                </div>
                                <h3>{paso.titulo}</h3>
                                <p>{paso.descripcion}</p>
                            </li>
                        )
                    })}
                </ol>
            </div>
        </section>
    )
}

export {ComoFunciona}
