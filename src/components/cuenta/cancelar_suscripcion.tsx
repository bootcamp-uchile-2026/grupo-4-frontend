// RESUMEN: panel que aparece al apretar "Cancelar suscripción".
// Mientras espera a la API, el botón dice "Guardando…" y no se puede apretar.
// Pide confirmar antes de cancelar, porque es una acción que no se puede deshacer.
//
// OJO: este panel NO está dibujado en el Figma: confirmarlo con diseño.
import "../estilos/estilos.css"
import "../suscripcion/suscripcion.css"
import "./cuenta.css"

type CancelarSuscripcionProps = {
    nombrePlan: string
    procesando: boolean                     // true = esperando a la API: el botón se desactiva
    onConfirmar: () => void   // cancela de verdad
    onVolver: () => void      // cierra el panel sin cancelar
}

function CancelarSuscripcion({ procesando, nombrePlan, onConfirmar, onVolver }: CancelarSuscripcionProps) {
    return (
        // role="alertdialog" + aria-labelledby: el lector de pantalla anuncia el título apenas aparece el panel
        <section className="tarjeta-base tarjeta-paso panel-accion panel-peligro" role="alertdialog" aria-labelledby="titulo-cancelar">
            <div className="encabezado-tarjeta-paso">
                <h2 id="titulo-cancelar">¿Seguro que quieres cancelar el plan {nombrePlan}?</h2>
                <p>Dejarás de recibir cajas y no se te cobrará más. Si solo necesitas un descanso, puedes pausarla.</p>
            </div>

            <div className="acciones-suscripcion">
                <button type="button" className="boton boton-primario boton-lg boton-peligro" onClick={onConfirmar} disabled={procesando}>
                    {procesando ? "Guardando…" : "Sí, cancelar suscripción"}
                </button>
                <button type="button" className="boton boton-terciario boton-lg" onClick={onVolver}>
                    No, mantenerla
                </button>
            </div>
        </section>
    )
}

export {CancelarSuscripcion}
