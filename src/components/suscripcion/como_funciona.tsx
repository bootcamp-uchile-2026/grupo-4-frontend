// RESUMEN: sección "¿Cómo funciona?" de la página de suscripción.
// UX/UI dic 2026: cada paso lleva una ilustración ANIMADA (SVG entregados por diseño, layout "preview").
// La animación recorre los 4 pasos en 16 segundos (4 s por paso): mientras un paso está "activo",
// su dibujo se anima, su número se pinta verde y su línea se va llenando hacia el paso siguiente.
// Es contenido fijo: no tiene botones ni recibe props.
// Va dentro de una caja crema de 1236px (Figma "Sección · ¿Cómo funciona? (GIF)").
import "../estilos/estilos.css"
import "./suscripcion.css"
// Las ilustraciones animadas (cada SVG trae su propia animación adentro)
import dibujoElige from "../../assets/suscripcion/como-funciona/paso-1-elige.svg"
import dibujoRecibe from "../../assets/suscripcion/como-funciona/paso-2-recibe.svg"
import dibujoDescubre from "../../assets/suscripcion/como-funciona/paso-3-descubre.svg"
import dibujoComparte from "../../assets/suscripcion/como-funciona/paso-4-comparte.svg"

// Los 4 pasos. Agregar o cambiar uno es solo editar esta lista.
// "retraso" dice en qué momento de los 16 segundos le toca a cada paso. Es negativo porque
// así la animación parte "adelantada": -12s = el paso 2 parte donde iría a los 12 segundos.
// Estos valores son los MISMOS que traen los SVG por dentro: si se cambian aquí, hay que cambiarlos allá.
const pasos = [
    { titulo: "Elige tu opción", descripcion: "Encuentra la sobremesa que más se parece a ti.", dibujo: dibujoElige, retraso: "0s" },
    { titulo: "Recibe cada mes", descripcion: "Una selección de productos artesanales llega directo a tu casa.", dibujo: dibujoRecibe, retraso: "-12s" },
    { titulo: "Descubre nuevos sabores", descripcion: "Nosotros seleccionamos productos y productores para sorprenderte.", dibujo: dibujoDescubre, retraso: "-8s" },
    { titulo: "Comparte y disfruta", descripcion: "Arma la mesa, invita a quien quieras y disfruta la sobremesa.", dibujo: dibujoComparte, retraso: "-4s" },
]

function ComoFunciona() {
    return (
        // En el Figma la sección es una caja apenas más oscura que la página, de 1236px de ancho,
        // pegada al header (arriba) y a la sección de planes (abajo).
        <section className="suscripcion-seccion-como">
            <div className="contenedor como-funciona-caja">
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
                            // "--retraso" es una variable CSS: el número y la línea de este paso la usan
                            // para animarse al mismo tiempo que su dibujo (ver suscripcion.css).
                            // "as React.CSSProperties" le dice a TypeScript que acepte esa variable propia.
                            <li key={paso.titulo} className="paso-informativo" style={{ "--retraso": paso.retraso } as React.CSSProperties}>
                                {/* alt="": el dibujo es decorativo, el texto del paso ya dice lo mismo */}
                                <img className="paso-informativo-dibujo" src={paso.dibujo} alt="" width="240" height="180" />
                                <div className="paso-informativo-linea">
                                    <span className="paso-informativo-numero">{numero}</span>
                                    {/* La línea une con el paso siguiente: el último no la lleva (así lo pide el Figma) */}
                                    {!esUltimo && <span className="paso-informativo-barra" aria-hidden="true"></span>}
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
