// RESUMEN: formulario "Iniciar sesión" (email y contraseña). Se muestra dentro del modal de acceso.
// Al enviarlo llama a iniciarSesion (api.ts), que pide el token y los datos a la API,
// y le entrega el usuario a App. Sirve para todos los roles: CLIENTE, ADMIN y PROVEEDOR.
import { useState } from "react"
import { iniciarSesion, MENSAJE_CREDENCIALES } from "../../datos/api"
import type { Usuario } from "../../datos/usuario"
import { CampoTexto, CampoContrasena } from "./campos_modal"
import "../estilos/estilos.css"
import "./modal_acceso.css"

type IniciarSesionProps = {
    onSesionIniciada: (usuario: Usuario) => void   // le entrega el usuario a App
    onOlvidePassword: () => void                   // cambia a la pantalla "Recuperar contraseña"
}

function IniciarSesion({ onSesionIniciada, onOlvidePassword }: IniciarSesionProps) {
    // Un estado por cada campo del formulario.
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    // true mientras esperamos a la API (para apagar el botón y no enviar dos veces).
    const [enviando, setEnviando] = useState(false)
    // Mensaje de error para mostrar en pantalla. "" = no hay error.
    const [mensaje, setMensaje] = useState("")
    // true = el error es "email o contraseña no coinciden": marcamos los dos campos en rojo (Figma 8.2).
    // Si el error es otro (ej: el servidor no responde), los campos no tienen la culpa y quedan normales.
    const erroresEnCampos = mensaje === MENSAJE_CREDENCIALES

    // Se ejecuta al apretar "Iniciar sesión". Es async porque espera a la API.
    async function enviarFormulario(evento: React.FormEvent<HTMLFormElement>) {
        evento.preventDefault()   // evita que el navegador recargue la página
        setEnviando(true)
        setMensaje("")
        try {
            const usuario = await iniciarSesion(email, password)
            onSesionIniciada(usuario)   // App guarda el usuario (y el modal se cierra)
        } catch (error) {
            console.error("Error:", error)
            // "error.message" es solo el texto (ej: "El email o la contraseña no coinciden...").
            setMensaje(error instanceof Error ? error.message : String(error))
        }
        setEnviando(false)
    }

    return (
        <form className="formulario-modal" onSubmit={enviarFormulario}>
            {/* Error de credenciales: el email queda en rojo y el mensaje va debajo de la contraseña */}
            <CampoTexto id="login-email" etiqueta="Email" tipo="email" placeholder="email@ejemplo.com"
                autoComplete="email" valor={email} onCambiar={setEmail} marcarError={erroresEnCampos}></CampoTexto>

            <CampoContrasena id="login-password" etiqueta="Contraseña" autoComplete="current-password"
                valor={password} onCambiar={setPassword} error={erroresEnCampos ? mensaje : ""}></CampoContrasena>

            {/* Otros errores (sin conexión, servidor lento...). role="alert" = el lector de pantalla lo lee apenas aparece. */}
            {mensaje && !erroresEnCampos && <p className="mensaje-error-modal" role="alert">{mensaje}</p>}

            {/* Es un botón (no un enlace) porque no cambia de página: solo cambia la pantalla del modal.
                En el Figma va a la derecha (enlace-derecha). */}
            <button type="button" className="enlace-texto boton-como-enlace enlace-modal enlace-derecha enlace-olvido" onClick={onOlvidePassword}>
                ¿Olvidaste tu contraseña?
            </button>

            <button type="submit" className="boton boton-primario boton-bloque boton-modal" disabled={enviando}>
                {enviando ? "Ingresando..." : "Iniciar sesión"}
            </button>
        </form>
    )
}

export {IniciarSesion}
