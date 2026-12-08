// RESUMEN: tarjeta "Inicia sesión o crea tu cuenta" con dos botones que abren el modal de acceso.
// Las páginas (Mi cuenta, Mi suscripción, Checkout y Suscripción) usan este componente,
// así todas tienen el mismo ingreso conectado a la API.
import { useState } from "react"
import { ModalAcceso } from "./modal_acceso"
import type { Pantalla } from "./modal_acceso"
import type { Usuario } from "../../datos/usuario"
import "../estilos/estilos.css"
import "./modal_acceso.css"

type AccesoCuentaProps = {
    titulo: string                              // título de la tarjeta, cambia según la página
    modoInicial: Pantalla                       // con qué pantalla abre el modal: "crear" o "ingresar"
    onCuentaCreada: (usuario: Usuario) => void  // le entrega el usuario a App
    abrirAlInicio?: boolean                     // true = el modal se abre solo al aparecer la tarjeta
}

function AccesoCuenta({ titulo, modoInicial, onCuentaCreada, abrirAlInicio = false }: AccesoCuentaProps) {
    // true = el modal está abierto.
    const [modalAbierto, setModalAbierto] = useState(abrirAlInicio)
    // Con qué pantalla se abre el modal (depende del botón que apretó).
    const [pantalla, setPantalla] = useState<Pantalla>(modoInicial)

    function abrirModal(nueva: Pantalla) {
        setPantalla(nueva)
        setModalAbierto(true)
    }

    return (
        <div className="tarjeta-base tarjeta-acceso">
            <h2>{titulo}</h2>
            <p className="texto-muted">Inicia sesión o crea tu cuenta para continuar.</p>
            <div className="tarjeta-acceso-botones">
                <button type="button" className="boton boton-primario boton-lg" onClick={() => abrirModal("ingresar")}>
                    Iniciar sesión
                </button>
                <button type="button" className="boton boton-secundario boton-lg" onClick={() => abrirModal("crear")}>
                    Crear cuenta
                </button>
            </div>

            {/* El modal solo existe mientras está abierto.
                Al iniciar sesión, App guarda el usuario y la página deja de mostrar esta tarjeta. */}
            {modalAbierto && (
                <ModalAcceso
                    pantallaInicial={pantalla}
                    onCerrar={() => setModalAbierto(false)}
                    onSesionIniciada={onCuentaCreada}
                ></ModalAcceso>
            )}
        </div>
    )
}

export {AccesoCuenta}
