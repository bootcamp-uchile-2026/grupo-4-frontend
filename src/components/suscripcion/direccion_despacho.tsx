// RESUMEN: tarjeta "Dirección de despacho" (Figma: paso Entregas).
// Dos opciones: usar la dirección guardada (la de su última compra) o escribir otra.
// Si no hay dirección guardada, solo aparece el campo para escribirla.
import { useState } from "react"
import "../estilos/estilos.css"
import "./suscripcion.css"

type DireccionDespachoProps = {
    direccionGuardada: string                 // "" = no tiene ninguna guardada
    direccion: string                         // la que eligió hasta ahora ("" = ninguna)
    onCambiar: (direccion: string) => void
}

function DireccionDespacho({ direccionGuardada, direccion, onCambiar }: DireccionDespachoProps) {
    // Qué opción está marcada: "guardada", "otra" o "" (ninguna).
    // Valor inicial: si la dirección elegida ES la guardada → "guardada"; si escribió otra → "otra".
    // (Esto sirve al volver a este paso: la opción aparece marcada como la dejó.)
    let opcionInicial = ""
    if (direccion !== "" && direccion === direccionGuardada) {
        opcionInicial = "guardada"
    } else if (direccion !== "") {
        opcionInicial = "otra"
    }
    const [opcion, setOpcion] = useState(opcionInicial)
    // Lo que va escribiendo en "Ingresar otra dirección".
    const [otraDireccion, setOtraDireccion] = useState(opcionInicial === "otra" ? direccion : "")

    function elegirGuardada() {
        setOpcion("guardada")
        onCambiar(direccionGuardada)
    }

    function elegirOtra() {
        setOpcion("otra")
        onCambiar(otraDireccion.trim())   // trim() quita los espacios del principio y del final
    }

    function escribirOtra(texto: string) {
        setOtraDireccion(texto)
        onCambiar(texto.trim())
    }

    // Si no tiene dirección guardada, mostramos directamente el campo (sin opciones).
    const mostrarCampo = opcion === "otra" || direccionGuardada === ""

    return (
        <section className="tarjeta-base tarjeta-paso">
            <div className="encabezado-tarjeta-paso">
                <h2>Dirección de despacho</h2>
                <p>Confirma dónde quieres recibir tus entregas.</p>
            </div>

            {direccionGuardada !== "" && (
                <div className="opciones-lista" role="radiogroup" aria-label="Dirección de despacho">
                    {/* Cada opción es un <label> con un radio adentro: tocar la fila marca el radio */}
                    <label className={opcion === "guardada" ? "opcion-fila opcion-elegida" : "opcion-fila"}>
                        <input type="radio" name="direccion" className="radio" checked={opcion === "guardada"} onChange={elegirGuardada} />
                        <span>
                            <span className="opcion-titulo">Usar dirección guardada</span>
                            <span className="opcion-detalle">{direccionGuardada}</span>
                        </span>
                    </label>
                    <label className={opcion === "otra" ? "opcion-fila opcion-elegida" : "opcion-fila"}>
                        <input type="radio" name="direccion" className="radio" checked={opcion === "otra"} onChange={elegirOtra} />
                        <span className="opcion-titulo">Ingresar otra dirección</span>
                    </label>
                </div>
            )}

            {mostrarCampo && (
                <div className="campo-suscripcion">
                    <label htmlFor="otra-direccion">Dirección</label>
                    <input
                        id="otra-direccion"
                        type="text"
                        className="campo"
                        placeholder="Calle, número, comuna"
                        value={otraDireccion}
                        onChange={(evento) => escribirOtra(evento.target.value)}
                    />
                </div>
            )}
        </section>
    )
}

export {DireccionDespacho}
