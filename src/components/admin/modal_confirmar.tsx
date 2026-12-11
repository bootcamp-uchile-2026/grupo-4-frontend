// RESUMEN: modal chico para confirmar una acción que no se puede deshacer
// (Figma A2.3 "¿Eliminar este producto?"; también lo usarán Categorías, Productores y Usuarios).
// Tiene título, descripción, un botón verde grande y "Cancelar" subrayado.
// No llama a la API: solo avisa con onConfirmar. La página que lo abre hace el DELETE.
// Reutiliza los estilos del modal de acceso (modal_acceso.css), igual que modal_pedir_sesion.tsx.
import { useEffect, useId, useRef } from "react"
import iconoCerrar from "../../assets/iconos/cerrar.svg"
import "../estilos/estilos.css"
import "../cuenta/modal_acceso.css"

type ModalConfirmarProps = {
    titulo: string               // ej: "¿Eliminar este producto?"
    descripcion: string          // ej: "Vas a eliminar «Queso de cabra» de Quesería Don Pedro..."
    textoBoton: string           // ej: "Eliminar producto"
    procesando: boolean          // true mientras la página espera a la API (apaga el botón)
    error: string                // "" = sin error; si no, se muestra en rojo arriba del botón
    onConfirmar: () => void
    onCerrar: () => void         // la X, "Cancelar", la tecla Esc o un clic afuera
}

function ModalConfirmar({ titulo, descripcion, textoBoton, procesando, error, onConfirmar, onCerrar }: ModalConfirmarProps) {
    // useId crea un id único para unir el <dialog> con su título (lo lee el lector de pantalla).
    const idTitulo = useId()
    // useRef nos da acceso directo al <dialog> del HTML para poder llamar a showModal().
    const refDialogo = useRef<HTMLDialogElement>(null)

    // Al aparecer, abrimos el <dialog> como "modal": queda encima de todo y oscurece el fondo.
    useEffect(() => {
        const dialogo = refDialogo.current
        // "!dialogo.open": en modo desarrollo React corre esto 2 veces; abrirlo 2 veces da error.
        if (dialogo && !dialogo.open) {
            dialogo.showModal()
        }
    }, [])

    // Clic en el fondo oscuro: el clic "cae" en el <dialog> mismo (no en su contenido), entonces cerramos.
    function clicEnDialogo(evento: React.MouseEvent<HTMLDialogElement>) {
        if (evento.target === evento.currentTarget) {
            onCerrar()
        }
    }

    return (
        <dialog
            ref={refDialogo}
            className="modal-acceso"
            aria-labelledby={idTitulo}
            onClose={onCerrar}   // el navegador lo llama al apretar Esc
            onClick={clicEnDialogo}
        >
          <div className="modal-acceso-interior">
            <div className="modal-acceso-encabezado">
              <h2 id={idTitulo} className="modal-acceso-titulo">{titulo}</h2>
              <button type="button" className="boton-cerrar-modal" aria-label="Cerrar" onClick={onCerrar}>
                <img src={iconoCerrar} alt="" width="24" height="24" />
              </button>
            </div>

            <p className="modal-acceso-descripcion">{descripcion}</p>

            {/* role="alert": el lector de pantalla lee el error apenas aparece */}
            {error && <p className="mensaje-error-modal" role="alert">{error}</p>}

            {/* disabled: mientras se elimina, no se puede apretar 2 veces */}
            <button type="button" className="boton boton-primario boton-bloque boton-modal" disabled={procesando} onClick={onConfirmar}>
              {procesando ? "Eliminando..." : textoBoton}
            </button>

            {/* Se ve como un enlace subrayado, pero es un botón: solo cierra el modal */}
            <button type="button" className="enlace-texto boton-como-enlace enlace-modal enlace-centrado" onClick={onCerrar}>
              Cancelar
            </button>
          </div>
        </dialog>
    )
}

export { ModalConfirmar }
