// RESUMEN: formulario "Crea tu nueva contraseña", el último paso de Recuperar contraseña.
// Se muestra dentro del modal de acceso. Pide el código que llegó al correo (dura 15 minutos)
// y la contraseña nueva dos veces. Lo manda con POST /recuperacion-password/confirmar.
// No está en el Figma (llegó con la actualización de backend de dic 2026): usa los mismos
// campos y botones que "Recuperar contraseña" (8.3) para que se vea igual.
import { useState } from "react"
import { confirmarRecuperacionPassword, MENSAJE_CODIGO_INVALIDO } from "../../datos/api"
import { validarNuevaContrasena } from "../../datos/mis_datos"
import type { ErroresContrasena } from "../../datos/mis_datos"
import { CampoTexto, CampoContrasena } from "./campos_modal"
import "../estilos/estilos.css"
import "./modal_acceso.css"

type NuevaContrasenaProps = {
    onCambiada: () => void        // la contraseña quedó cambiada: vuelve a "Iniciar sesión"
    onPedirOtroCodigo: () => void // vuelve a "Recuperar contraseña" para pedir un código nuevo
}

function NuevaContrasena({ onCambiada, onPedirOtroCodigo }: NuevaContrasenaProps) {
    const [codigo, setCodigo] = useState("")
    const [nueva, setNueva] = useState("")
    const [repetir, setRepetir] = useState("")
    const [errorCodigo, setErrorCodigo] = useState("")
    const [errores, setErrores] = useState<ErroresContrasena>({})
    const [errorApi, setErrorApi] = useState("")
    const [guardando, setGuardando] = useState(false)

    async function guardar(evento: React.FormEvent<HTMLFormElement>) {
        evento.preventDefault()
        setErrorApi("")

        // 1) Revisamos: que escribió el código, el largo de la nueva y que las dos sean iguales.
        let hayErrores = false
        if (codigo.trim() === "") {
            setErrorCodigo("Ingresa el código que te enviamos")
            hayErrores = true
        } else {
            setErrorCodigo("")
        }
        const nuevosErrores = validarNuevaContrasena(nueva, repetir)
        setErrores(nuevosErrores)
        if (hayErrores || Object.keys(nuevosErrores).length > 0) {
            return
        }

        // 2) Lo mandamos a la API.
        setGuardando(true)
        try {
            await confirmarRecuperacionPassword(codigo, nueva)
            onCambiada()
        } catch (error) {
            const mensaje = error instanceof Error ? error.message : "No pudimos cambiar tu contraseña."
            if (mensaje === MENSAJE_CODIGO_INVALIDO) {
                // Si el código está malo, el error va debajo del campo Código (en rojo).
                setErrorCodigo(mensaje)
            } else {
                setErrorApi(mensaje)
            }
        } finally {
            setGuardando(false)
        }
    }

    return (
        <form className="formulario-modal" onSubmit={guardar} noValidate>
            {/* autoComplete="one-time-code": el navegador sabe que es un código que llegó por correo */}
            <CampoTexto id="recuperar-codigo" etiqueta="Código" tipo="text" placeholder="Pega aquí el código del correo"
                autoComplete="one-time-code" valor={codigo} onCambiar={setCodigo} error={errorCodigo}></CampoTexto>
            <CampoContrasena id="recuperar-nueva" etiqueta="Contraseña nueva" placeholder="Mínimo 8 caracteres"
                autoComplete="new-password" valor={nueva} onCambiar={setNueva} error={errores.nueva}></CampoContrasena>
            <CampoContrasena id="recuperar-repetir" etiqueta="Repite la contraseña nueva"
                autoComplete="new-password" valor={repetir} onCambiar={setRepetir} error={errores.repetir}></CampoContrasena>

            {errorApi !== "" && <p className="mensaje-error-modal" role="alert">{errorApi}</p>}

            <button type="submit" className="boton boton-primario boton-bloque boton-modal" disabled={guardando}>
                {guardando ? "Guardando..." : "Guardar contraseña"}
            </button>

            <button type="button" className="enlace-texto boton-como-enlace enlace-modal enlace-centrado" onClick={onPedirOtroCodigo}>
                ¿No te llegó o venció? Pedir otro código
            </button>
        </form>
    )
}

export { NuevaContrasena }
