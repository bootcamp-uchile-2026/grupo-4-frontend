// RESUMEN: modal chico que pide iniciar sesión, con [Iniciar sesión] y "¿No tienes cuenta? Crear cuenta".
// Se usa en tres lugares, cada uno con su título y descripción:
//  - App: al apretar el ♡ sin sesión (Figma "2.1 Productos: favorito sin sesión").
//  - Header: al apretar el ícono de usuario sin sesión (Figma "8.0 Inicio: acceso a Mi cuenta sin sesión").
//  - Suscripción: al apretar "Suscribirme" sin sesión (Figma "2.1 Suscripción: suscribirse sin sesión").
// Sus dos botones avisan qué pantalla del modal de acceso abrir: "ingresar" o "crear".
// Reutiliza los estilos del modal de acceso (modal_acceso.css).
import { useEffect, useId, useRef } from "react"
import type { Pantalla } from "./modal_acceso"
import iconoCerrar from "../../assets/iconos/cerrar.svg"
import "../estilos/estilos.css"
import "./modal_acceso.css"

type ModalPedirSesionProps = {
    titulo: string                               // ej: "Inicia sesión en La Sobremesa"
    descripcion: string                          // texto chico debajo del título
    onCerrar: () => void                         // se llama con la X, la tecla Esc o al hacer clic afuera
    onElegirAcceso: (pantalla: Pantalla) => void // "ingresar" o "crear": App abre el modal de acceso
}

function ModalPedirSesion({ titulo, descripcion, onCerrar, onElegirAcceso }: ModalPedirSesionProps) {
    // useId crea un id único: así el título no choca si hay dos de estos modales en la página.
    const idTitulo = useId()
    // useRef nos da acceso directo al <dialog> del HTML para poder llamar a showModal().
    const refDialogo = useRef<HTMLDialogElement>(null)

    // Al aparecer el componente abrimos el <dialog> como "modal" (igual que en modal_acceso.tsx):
    // queda encima de todo, oscurece el fondo y la tecla Esc lo cierra.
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
            // onClose: el navegador lo llama al apretar Esc.
            onClose={onCerrar}
            onClick={clicEnDialogo}
        >
          <div className="modal-acceso-interior">
            {/* Encabezado: título + botón cerrar (X) */}
            <div className="modal-acceso-encabezado">
              <h2 id={idTitulo} className="modal-acceso-titulo">{titulo}</h2>
              <button type="button" className="boton-cerrar-modal" aria-label="Cerrar" onClick={onCerrar}>
                <img src={iconoCerrar} alt="" width="24" height="24" />
              </button>
            </div>

            <p className="modal-acceso-descripcion">{descripcion}</p>

            <button type="button" className="boton boton-primario boton-bloque boton-modal" onClick={() => onElegirAcceso("ingresar")}>
              Iniciar sesión
            </button>

            {/* Se ve como un enlace subrayado, pero es un botón: no cambia de página, abre otro modal */}
            <button type="button" className="enlace-texto boton-como-enlace enlace-modal enlace-centrado" onClick={() => onElegirAcceso("crear")}>
              ¿No tienes cuenta? Crear cuenta
            </button>
          </div>
        </dialog>
    )
}

export {ModalPedirSesion}
