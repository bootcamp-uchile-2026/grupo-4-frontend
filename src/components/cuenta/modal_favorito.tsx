// RESUMEN: modal "Inicia sesión para guardar tus favoritos" (Figma "2.1 Productos: favorito sin sesión").
// Aparece cuando alguien SIN sesión aprieta el ♡ de un producto.
// Sus dos botones le avisan a App qué pantalla del modal de acceso abrir: "ingresar" o "crear".
// Reutiliza los estilos del modal de acceso (modal_acceso.css).
import { useEffect, useRef } from "react"
import type { Pantalla } from "./modal_acceso"
import iconoCerrar from "../../assets/iconos/cerrar.svg"
import "../estilos/estilos.css"
import "./modal_acceso.css"

type ModalFavoritoProps = {
    onCerrar: () => void                         // se llama con la X, la tecla Esc o al hacer clic afuera
    onElegirAcceso: (pantalla: Pantalla) => void // "ingresar" o "crear": App abre el modal de acceso
}

function ModalFavorito({ onCerrar, onElegirAcceso }: ModalFavoritoProps) {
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
            aria-labelledby="modal-favorito-titulo"
            // onClose: el navegador lo llama al apretar Esc.
            onClose={onCerrar}
            onClick={clicEnDialogo}
        >
          <div className="modal-acceso-interior">
            {/* Encabezado: título + botón cerrar (X) */}
            <div className="modal-acceso-encabezado">
              <h2 id="modal-favorito-titulo" className="modal-acceso-titulo">Inicia sesión para guardar tus favoritos</h2>
              <button type="button" className="boton-cerrar-modal" aria-label="Cerrar" onClick={onCerrar}>
                <img src={iconoCerrar} alt="" width="24" height="24" />
              </button>
            </div>

            <p className="modal-acceso-descripcion">
              Guarda los productos que te gustan y encuéntralos cuando quieras en Mi cuenta.
            </p>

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

export {ModalFavorito}
