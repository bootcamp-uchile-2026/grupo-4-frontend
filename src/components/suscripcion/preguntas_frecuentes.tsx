// RESUMEN: sección "Preguntas frecuentes": 5 preguntas que se abren y cierran (acordeón)
// y el botón "Elegir mi plan", que sube hasta la lista de planes.
import iconoFlecha from "../../assets/suscripcion/chevron-down.svg"
import "../estilos/estilos.css"
import "./suscripcion.css"

// OJO: el Figma solo trae las PREGUNTAS (los acordeones están cerrados).
// Las respuestas las escribimos a partir de los textos del propio diseño: confirmarlas con el equipo.
const preguntas = [
    {
        pregunta: "¿Puedo pausar o cancelar mi suscripción?",
        respuesta: "Sí. Puedes pausar o cancelar cuando quieras desde Mi cuenta, sin compromisos ni costos extra.",
    },
    {
        pregunta: "¿Puedo cambiar de plan?",
        respuesta: "Sí. Puedes cambiar de plan desde Mi cuenta; el cambio se aplica desde tu próximo cobro.",
    },
    {
        pregunta: "¿Cómo funcionan las entregas?",
        respuesta: "Eliges los días de entrega al configurar tu suscripción. Según tu plan, recibes 1 entrega al mes o 2 entregas con la mitad de los productos cada una. El despacho está incluido.",
    },
    {
        pregunta: "¿Puedo elegir los productos?",
        respuesta: "Los productos los seleccionamos nosotros cada mes, junto a nuestros productores, para que descubras nuevos sabores.",
    },
    {
        pregunta: "¿Cómo funciona el kit de bienvenida?",
        respuesta: "Al suscribirte eliges tu estilo (picnic o en casa) y tus regalos: 1 en El picoteo, 2 en La mismísima sobremesa y 3 en Los malos pa' la fiesta.",
    },
]

type PreguntasFrecuentesProps = {
    idPlanes: string   // el id de la sección de planes, para que "Elegir mi plan" baje (o suba) hasta ella
}

function PreguntasFrecuentes({ idPlanes }: PreguntasFrecuentesProps) {
    return (
        <section className="suscripcion-seccion">
            <div className="contenedor">
                <div className="suscripcion-encabezado">
                    <h2>Preguntas frecuentes</h2>
                </div>

                <div className="preguntas-lista">
                    {/* <details> y <summary> son un acordeón que trae el navegador:
                        al hacer clic en <summary> se abre o cierra solo, sin useState. */}
                    {preguntas.map((item) => (
                        <details key={item.pregunta} className="pregunta">
                            <summary>
                                {item.pregunta}
                                <img src={iconoFlecha} alt="" width={20} height={20} />
                            </summary>
                            <p>{item.respuesta}</p>
                        </details>
                    ))}
                </div>

                <div className="preguntas-llamado">
                    <p>¿Lista para tu primera sobremesa?</p>
                    {/* href="#..." lleva al elemento de la página que tiene ese id (aquí, la sección de planes) */}
                    <a href={"#" + idPlanes} className="boton boton-primario boton-lg">Elegir mi plan</a>
                </div>
            </div>
        </section>
    )
}

export {PreguntasFrecuentes}
