// RESUMEN: sección "Prepárate para elegir tu kit de bienvenida": muestra los 8 regalos
// separados en dos estilos (Picnic y En casa). Es solo para mirar: los regalos se eligen
// más adelante, al configurar la suscripción (fase 2).
import { regalos } from "../../datos/suscripcion"
import "../estilos/estilos.css"
import "./suscripcion.css"

// Los dos grupos que se muestran, en orden. "estilo" debe coincidir con el de cada regalo.
const grupos = [
    { estilo: "picnic", antetitulo: "Outdoor", titulo: "Picnic" },
    { estilo: "casa", antetitulo: "Indoor", titulo: "En casa" },
]

function KitBienvenida() {
    return (
        <section className="suscripcion-seccion suscripcion-seccion-clara">
            <div className="contenedor kit-contenedor">
                <div className="suscripcion-encabezado">
                    <h2>Prepárate para elegir tu kit de bienvenida</h2>
                    <p>¿Tienes claro si eres más de picnic o más indoor? Elige tu estilo y recibe un kit de bienvenida según tu plan.</p>
                </div>

                {grupos.map((grupo) => {
                    // "filter" se queda solo con los regalos de este estilo.
                    const regalosDelGrupo = regalos.filter((regalo) => regalo.estilo === grupo.estilo)

                    return (
                        <div key={grupo.estilo} className="kit-grupo">
                            <p className="suscripcion-antetitulo">{grupo.antetitulo}</p>
                            <h3>{grupo.titulo}</h3>
                            <ul className="kit-regalos">
                                {regalosDelGrupo.map((regalo) => (
                                    <li key={regalo.nombre} className="kit-regalo">
                                        {/* alt="" porque el nombre ya aparece escrito justo abajo */}
                                        <img src={regalo.imagen} alt="" />
                                        <p>{regalo.nombre}</p>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )
                })}

                <p className="kit-nota">Los regalos disponibles dependen de tu plan. Podrás elegirlos al configurar tu suscripción.</p>
            </div>
        </section>
    )
}

export {KitBienvenida}
