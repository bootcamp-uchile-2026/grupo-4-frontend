// RESUMEN: las 2 tarjetas grandes con foto para elegir el estilo del kit: Picnic o En casa
// (Figma: "Opciones picnic-encasa"). Se puede elegir SOLO una, por eso usamos botones de radio.
import { estilos } from "../../datos/suscripcion"
import type { Estilo } from "../../datos/suscripcion"
import "../estilos/estilos.css"
import "./suscripcion.css"

type ElegirEstiloProps = {
    estiloElegido: Estilo | null                // null = todavía no elige
    cantidadRegalos: number                     // para el texto "luego elige 3"
    onElegir: (estilo: Estilo) => void          // se llama al tocar una tarjeta
}

function ElegirEstilo({ estiloElegido, cantidadRegalos, onElegir }: ElegirEstiloProps) {
    return (
        // <fieldset> agrupa opciones de un formulario y <legend> es su título:
        // así el lector de pantalla anuncia "¿Dónde empieza tu sobremesa?" al llegar a las opciones.
        <fieldset className="grupo-opciones">
            <legend className="encabezado-seccion-paso">
                <span className="suscripcion-antetitulo">Estilo</span>
                <span className="encabezado-seccion-titulo">¿Dónde empieza tu sobremesa?</span>
                <span className="encabezado-seccion-ayuda">
                    Selecciona una opción para ver sus regalos y luego elige {cantidadRegalos}.
                </span>
            </legend>

            <div className="estilos-opciones">
                {estilos.map((estilo) => (
                    // Usamos <label> como tarjeta: al hacer clic en CUALQUIER parte de ella,
                    // el navegador marca el <input type="radio"> que lleva adentro.
                    <label key={estilo.id} className="estilo-tarjeta">
                        <span className="estilo-foto">
                            <img src={estilo.imagen} alt="" />
                            {/* Todos los radios con el mismo "name" forman un grupo: marcar uno desmarca los demás */}
                            <input
                                type="radio"
                                name="estilo"
                                className="radio"
                                checked={estiloElegido === estilo.id}
                                onChange={() => onElegir(estilo.id)}
                            />
                        </span>
                        <span className="estilo-textos">
                            <span className="suscripcion-antetitulo">{estilo.antetitulo}</span>
                            <span className="estilo-titulo">{estilo.titulo}</span>
                            <span className="estilo-descripcion">{estilo.descripcion}</span>
                        </span>
                    </label>
                ))}
            </div>
        </fieldset>
    )
}

export {ElegirEstilo}
