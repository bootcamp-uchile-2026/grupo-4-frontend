// RESUMEN: modal "Cambiar estado del pedido" de la página Pedidos del panel (/admin/pedidos).
// NO está en el Figma (dic 2026): copia el aspecto de los modales del panel (Editar usuario).
// Muestra el estado actual y un menú con SOLO los estados a los que la API deja pasar
// (transicionesPermitidas de GET /pedidos/{id}/estado, que la página pide antes de abrirlo).
// Al guardar hace PATCH /pedidos/{id}/estado con el estado elegido y un comentario opcional.
// Si el pedido ya no puede cambiar (Entregado o Cancelado), lo dice y no muestra el botón Guardar.
import { useEffect, useId, useRef, useState } from "react"
import { CampoTexto, CampoSelect } from "../cuenta/campos_modal"
import { cambiarEstadoPedido } from "../../datos/admin_pedidos"
import type { EstadoPedidoApi } from "../../datos/admin_pedidos"
import { textoEstado } from "../../datos/pedidos_api"
import iconoCerrar from "../../assets/iconos/cerrar.svg"
import "../estilos/estilos.css"
import "../cuenta/modal_acceso.css"
import "./admin.css"

type ModalEstadoPedidoProps = {
    estadoActual: EstadoPedidoApi                 // el pedido, su estado y a cuáles puede pasar
    token: string                                 // el token del ADMIN
    onGuardado: (nuevoEstado: string) => void     // avisa a la página el estado nuevo
    onCerrar: () => void                          // la X, "Cancelar", la tecla Esc o un clic afuera
}

function ModalEstadoPedido({ estadoActual, token, onGuardado, onCerrar }: ModalEstadoPedidoProps) {
    const idTitulo = useId()
    const refDialogo = useRef<HTMLDialogElement>(null)

    const opciones = estadoActual.transicionesPermitidas
    // Parte elegido el primer estado permitido (normalmente, el paso siguiente). "" = no hay ninguno.
    const [estadoElegido, setEstadoElegido] = useState(opciones.length > 0 ? opciones[0] : "")
    const [comentario, setComentario] = useState("")
    const [guardando, setGuardando] = useState(false)
    const [error, setError] = useState("")

    // Al aparecer, abrimos el <dialog> como modal (igual que los otros modales del panel).
    useEffect(() => {
        const dialogo = refDialogo.current
        // "!dialogo.open": en modo desarrollo React corre esto 2 veces; abrirlo 2 veces da error.
        if (dialogo && !dialogo.open) {
            dialogo.showModal()
        }
    }, [])

    // Clic en el fondo oscuro = cerrar.
    function clicEnDialogo(evento: React.MouseEvent<HTMLDialogElement>) {
        if (evento.target === evento.currentTarget) {
            onCerrar()
        }
    }

    async function guardar() {
        if (comentario.trim().length > 255) {
            setError("El comentario puede tener hasta 255 caracteres.")
            return
        }
        setGuardando(true)
        setError("")
        try {
            const respuesta = await cambiarEstadoPedido(token, estadoActual.pedidoId, estadoElegido, comentario)
            onGuardado(respuesta.estado)
        } catch (errorGuardar) {
            console.error("Error:", errorGuardar)
            if (errorGuardar instanceof Error) {
                setError(errorGuardar.message)
            } else {
                setError(String(errorGuardar))
            }
            setGuardando(false)
        }
    }

    return (
        <dialog
            ref={refDialogo}
            className="modal-acceso modal-admin"
            aria-labelledby={idTitulo}
            onClose={onCerrar}
            onClick={clicEnDialogo}
        >
          <div className="modal-acceso-interior">
            <div className="modal-acceso-encabezado">
              <h2 id={idTitulo} className="modal-acceso-titulo">Cambiar estado del pedido #{estadoActual.pedidoId}</h2>
              <button type="button" className="boton-cerrar-modal" aria-label="Cerrar" onClick={onCerrar}>
                <img src={iconoCerrar} alt="" width="24" height="24" />
              </button>
            </div>

            <p className="modal-acceso-descripcion">
              Estado actual: <strong>{textoEstado(estadoActual.estado)}</strong>.
              {opciones.length > 0 && " Solo aparecen los estados a los que puede pasar ahora."}
            </p>

            {/* Entregado y Cancelado son el final: la API no deja cambiarlos */}
            {opciones.length === 0 && (
              <p className="nota-campo-admin">Este pedido ya no puede cambiar de estado.</p>
            )}

            {opciones.length > 0 && (
              <div className="formulario-modal">
                <CampoSelect id="nuevo-estado-pedido" etiqueta="Nuevo estado" valor={estadoElegido} onCambiar={setEstadoElegido}>
                  {opciones.map((estado) => (
                    <option key={estado} value={estado}>{textoEstado(estado)}</option>
                  ))}
                </CampoSelect>
                <CampoTexto
                  id="comentario-estado-pedido"
                  etiqueta="Comentario (opcional)"
                  tipo="text"
                  valor={comentario}
                  onCambiar={setComentario}
                  placeholder="Ej: Pedido recibido en bodega"
                />
              </div>
            )}

            {error && <p className="mensaje-error-modal" role="alert">{error}</p>}

            <div className="acciones-modal-admin">
              <button type="button" className="boton boton-secundario boton-modal" onClick={onCerrar}>
                {opciones.length > 0 ? "Cancelar" : "Cerrar"}
              </button>
              {opciones.length > 0 && (
                <button type="button" className="boton boton-primario boton-modal" disabled={guardando} onClick={guardar}>
                  {guardando ? "Guardando..." : "Guardar estado"}
                </button>
              )}
            </div>
          </div>
        </dialog>
    )
}

export { ModalEstadoPedido }
