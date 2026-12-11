// RESUMEN: formulario "Cambiar contraseña" de Mi cuenta → Mis datos (Figma C6, botón "Cambiar contraseña").
// Pide la contraseña nueva dos veces, las revisa y la guarda con PATCH /usuarios/me.
// OJO: la API no pide la contraseña actual para cambiarla (está anotado en el pedido para backend).
import { useState } from "react"
import { CampoContrasena } from "./campos_modal"   // campo con el botón 👁 para ver u ocultar
import { actualizarMiPerfil } from "../../datos/api"
import { validarContrasenas } from "../../datos/mis_datos"
import type { ErroresContrasena } from "../../datos/mis_datos"
import "./cuenta.css"

type CambiarContrasenaProps = {
    token: string               // la "pulsera" para que la API nos deje guardar
    onCambiada: () => void      // se llama cuando la API confirma el cambio
    onCancelar: () => void      // cierra el formulario sin guardar
}

function CambiarContrasena({ token, onCambiada, onCancelar }: CambiarContrasenaProps) {
    const [nueva, setNueva] = useState("")
    const [repetir, setRepetir] = useState("")
    const [errores, setErrores] = useState<ErroresContrasena>({})
    const [errorApi, setErrorApi] = useState("")
    const [guardando, setGuardando] = useState(false)

    async function guardar(evento: React.FormEvent<HTMLFormElement>) {
        evento.preventDefault()
        setErrorApi("")

        // 1) Revisamos: largo mínimo y que las dos sean iguales.
        const nuevosErrores = validarContrasenas(nueva, repetir)
        setErrores(nuevosErrores)
        if (Object.keys(nuevosErrores).length > 0) {
            return
        }

        // 2) Guardamos. Solo mandamos "password": el resto de los datos no cambia.
        setGuardando(true)
        try {
            await actualizarMiPerfil(token, { password: nueva })
            onCambiada()
        } catch (error) {
            setErrorApi(error instanceof Error ? error.message : "No pudimos cambiar tu contraseña.")
        } finally {
            setGuardando(false)
        }
    }

    return (
        <form className="tarjeta-mis-datos formulario-mis-datos" onSubmit={guardar} noValidate>
          <div className="grilla-formulario-mis-datos">
            <CampoContrasena id="contrasena-nueva" etiqueta="Contraseña nueva" placeholder="Mínimo 8 caracteres"
              autoComplete="new-password" valor={nueva} onCambiar={setNueva} error={errores.nueva}></CampoContrasena>
            <CampoContrasena id="contrasena-repetir" etiqueta="Repite la contraseña nueva"
              autoComplete="new-password" valor={repetir} onCambiar={setRepetir} error={errores.repetir}></CampoContrasena>
          </div>

          {errorApi !== "" && <p className="campo-modal-error" role="alert">⚠ {errorApi}</p>}

          <div className="botones-mis-datos">
            <button type="submit" className="boton boton-primario" disabled={guardando}>
              {guardando ? "Guardando..." : "Guardar contraseña"}
            </button>
            <button type="button" className="boton boton-terciario" onClick={onCancelar} disabled={guardando}>
              Cancelar
            </button>
          </div>
        </form>
    )
}

export { CambiarContrasena }
