// RESUMEN: formulario "Cambiar contraseña" de Mi cuenta → Mis datos (Figma C6, botón "Cambiar contraseña").
// Pide la contraseña actual y la nueva dos veces, las revisa y la guarda con PATCH /usuarios/me
// (la API pide la actual desde dic 2026: si no calza, muestra "La contraseña actual no es correcta.").
import { useState } from "react"
import { CampoContrasena } from "./campos_modal"   // campo con el botón 👁 para ver u ocultar
import { actualizarMiPerfil, MENSAJE_CONTRASENA_ACTUAL } from "../../datos/api"
import { validarContrasenas } from "../../datos/mis_datos"
import type { ErroresContrasena } from "../../datos/mis_datos"
import "./cuenta.css"

type CambiarContrasenaProps = {
    token: string               // la "pulsera" para que la API nos deje guardar
    onCambiada: () => void      // se llama cuando la API confirma el cambio
    onCancelar: () => void      // cierra el formulario sin guardar
}

function CambiarContrasena({ token, onCambiada, onCancelar }: CambiarContrasenaProps) {
    const [actual, setActual] = useState("")
    const [nueva, setNueva] = useState("")
    const [repetir, setRepetir] = useState("")
    const [errores, setErrores] = useState<ErroresContrasena>({})
    const [errorApi, setErrorApi] = useState("")
    const [guardando, setGuardando] = useState(false)

    async function guardar(evento: React.FormEvent<HTMLFormElement>) {
        evento.preventDefault()
        setErrorApi("")

        // 1) Revisamos: que escribió la actual, el largo de la nueva y que las dos nuevas sean iguales.
        const nuevosErrores = validarContrasenas(actual, nueva, repetir)
        setErrores(nuevosErrores)
        if (Object.keys(nuevosErrores).length > 0) {
            return
        }

        // 2) Guardamos. Solo mandamos la nueva y la actual: el resto de los datos no cambia.
        setGuardando(true)
        try {
            await actualizarMiPerfil(token, { password: nueva, passwordActual: actual })
            onCambiada()
        } catch (error) {
            const mensaje = error instanceof Error ? error.message : "No pudimos cambiar tu contraseña."
            if (mensaje === MENSAJE_CONTRASENA_ACTUAL) {
                // Si la actual está mala, el error va debajo de ese campo (en rojo).
                setErrores({ actual: mensaje })
            } else {
                setErrorApi(mensaje)
            }
        } finally {
            setGuardando(false)
        }
    }

    return (
        <form className="tarjeta-mis-datos formulario-mis-datos" onSubmit={guardar} noValidate>
          <div className="grilla-formulario-mis-datos">
            {/* La actual va sola en su fila (ver cuenta.css) */}
            <div className="campo-primera-columna-sola">
              <CampoContrasena id="contrasena-actual" etiqueta="Contraseña actual"
                autoComplete="current-password" valor={actual} onCambiar={setActual} error={errores.actual}></CampoContrasena>
            </div>
            <CampoContrasena id="contrasena-nueva" etiqueta="Contraseña nueva" placeholder="Mínimo 8 caracteres"
              autoComplete="new-password" valor={nueva} onCambiar={setNueva} error={errores.nueva}></CampoContrasena>
            <CampoContrasena id="contrasena-repetir" etiqueta="Repite la contraseña nueva"
              autoComplete="new-password" valor={repetir} onCambiar={setRepetir} error={errores.repetir}></CampoContrasena>
          </div>

          {errorApi !== "" && <p className="campo-modal-error" role="alert">{errorApi}</p>}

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
