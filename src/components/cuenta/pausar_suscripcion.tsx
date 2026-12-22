// RESUMEN: panel que aparece al apretar "Pausar suscripción".
// Deja elegir por cuánto tiempo pausar (1, 2 o 3 meses) y confirmar.
// Mientras espera a la API, el botón dice "Guardando…" y no se puede apretar.
//
// OJO: este panel NO está dibujado en el Figma (solo está la pantalla "pausada").
// Lo armamos con las mismas "opciones con radio" de los pasos de suscripción: confirmarlo con diseño.
import { useState } from "react"
import { fechaDentroDe, fechaLarga } from "../../datos/fechas"
import "../estilos/estilos.css"
import "../suscripcion/suscripcion.css"
import "./cuenta.css"

// Las duraciones que se pueden elegir, en meses.
const duraciones = [1, 2, 3]

type PausarSuscripcionProps = {
    procesando: boolean                     // true = esperando a la API: el botón se desactiva
    onConfirmar: (meses: number) => void   // se llama con los meses elegidos
    onVolver: () => void                    // cierra el panel sin pausar
}

function PausarSuscripcion({ procesando, onConfirmar, onVolver }: PausarSuscripcionProps) {
    // Cuántos meses eligió. Empieza en 1 (la opción más corta).
    const [meses, setMeses] = useState(1)

    return (
        <section className="tarjeta-base tarjeta-paso panel-accion">
            <div className="encabezado-tarjeta-paso">
                <h2>¿Por cuánto tiempo quieres pausar?</h2>
                <p>Mientras esté pausada no recibirás cajas ni se te cobrará. Puedes reactivarla antes cuando quieras.</p>
            </div>

            <div className="opciones-lista" role="radiogroup" aria-label="Duración de la pausa">
                {duraciones.map((cantidad) => (
                    <label key={cantidad} className={meses === cantidad ? "opcion-fila opcion-elegida" : "opcion-fila"}>
                        <input
                            type="radio"
                            name="duracion-pausa"
                            className="radio"
                            checked={meses === cantidad}
                            onChange={() => setMeses(cantidad)}
                        />
                        <span>
                            {/* Si es 1 → "1 mes"; si no → "2 meses" */}
                            <span className="opcion-titulo">{cantidad === 1 ? "1 mes" : cantidad + " meses"}</span>
                            {/* Cada mes lo contamos como 30 días */}
                            <span className="opcion-detalle">Hasta el {fechaLarga(fechaDentroDe(cantidad * 30), false)}</span>
                        </span>
                    </label>
                ))}
            </div>

            <div className="acciones-suscripcion">
                <button type="button" className="boton boton-primario boton-lg" onClick={() => onConfirmar(meses)} disabled={procesando}>
                    {procesando ? "Guardando…" : "Confirmar pausa"}
                </button>
                <button type="button" className="boton boton-terciario boton-lg" onClick={onVolver}>
                    Volver
                </button>
            </div>
        </section>
    )
}

export {PausarSuscripcion}
