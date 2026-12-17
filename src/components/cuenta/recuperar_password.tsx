// RESUMEN: formulario "Recuperar contraseña". Se muestra dentro del modal de acceso.
// Pide el email y le dice a la API que mande un código (dura 15 minutos) para crear una contraseña nueva.
import { useState } from "react"
import { pedirRecuperacionPassword } from "../../datos/api"
import { CampoTexto } from "./campos_modal"
import "../estilos/estilos.css"
import "./modal_acceso.css"

type RecuperarPasswordProps = {
    onCodigoEnviado: (email: string) => void // pasa a "Revisa tu correo" (con el email usado)
    onVolver: () => void                     // vuelve a "Iniciar sesión"
}

function RecuperarPassword({ onCodigoEnviado, onVolver }: RecuperarPasswordProps) {
    const [email, setEmail] = useState("")
    const [enviando, setEnviando] = useState(false)
    // Error que va debajo del campo Email. "" = no hay error.
    const [error, setError] = useState("")

    async function enviarFormulario(evento: React.FormEvent<HTMLFormElement>) {
        evento.preventDefault()
        setEnviando(true)
        setError("")
        try {
            await pedirRecuperacionPassword(email)
            onCodigoEnviado(email)
        } catch (problema) {
            console.error("Error:", problema)
            setError(problema instanceof Error ? problema.message : String(problema))
        }
        setEnviando(false)
    }

    return (
        <form className="formulario-modal" onSubmit={enviarFormulario}>
            <CampoTexto id="recuperar-email" etiqueta="Email" tipo="email" placeholder="email@ejemplo.com"
                autoComplete="email" valor={email} onCambiar={setEmail} error={error}></CampoTexto>

            <button type="submit" className="boton boton-primario boton-bloque boton-modal" disabled={enviando}>
                {enviando ? "Enviando..." : "Enviar código"}
            </button>

            <button type="button" className="enlace-texto boton-como-enlace enlace-modal enlace-centrado" onClick={onVolver}>
                Volver a iniciar sesión
            </button>
        </form>
    )
}

export {RecuperarPassword}
