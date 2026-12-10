// RESUMEN: formulario "Editar datos" de Mi cuenta → Mis datos (Figma C6, botón "Editar datos").
// Deja cambiar nombre, apellido y teléfono. El email no se puede cambiar (la API no lo permite aquí).
// Revisa los datos con Zod (datos/mis_datos.ts) y los guarda en la API con PATCH /usuarios/me.
import { useState } from "react"
import { CampoTexto } from "./campos_modal"   // campos del Figma, los mismos del modal de acceso
import { actualizarMiPerfil } from "../../datos/api"
import type { UsuarioApi } from "../../datos/api"
import { validarDatosPersonales, telefonoParaApi, formatoTelefono } from "../../datos/mis_datos"
import type { ErroresDatosPersonales } from "../../datos/mis_datos"
import "./cuenta.css"

type EditarDatosProps = {
    perfil: UsuarioApi                          // los datos actuales: con ellos empieza el formulario
    token: string                               // la "pulsera" para que la API nos deje guardar
    onGuardado: (perfil: UsuarioApi) => void    // se llama con los datos nuevos cuando la API confirma
    onCancelar: () => void                      // cierra el formulario sin guardar
}

function EditarDatos({ perfil, token, onGuardado, onCancelar }: EditarDatosProps) {
    // Cada caja empieza con el dato actual. El teléfono puede venir null: entonces empieza vacío.
    const [nombre, setNombre] = useState(perfil.nombre)
    const [apellido, setApellido] = useState(perfil.apellido)
    const [telefono, setTelefono] = useState(perfil.telefono ? formatoTelefono(perfil.telefono) : "")
    // Errores de cada campo ({} = sin errores).
    const [errores, setErrores] = useState<ErroresDatosPersonales>({})
    // Error que manda la API al guardar ("" = ninguno).
    const [errorApi, setErrorApi] = useState("")
    // true mientras esperamos a la API: el botón dice "Guardando..." y no se puede apretar.
    const [guardando, setGuardando] = useState(false)

    async function guardar(evento: React.FormEvent<HTMLFormElement>) {
        evento.preventDefault()  // evita que el navegador recargue la página
        setErrorApi("")

        // 1) Revisamos antes de enviar: así no esperamos a la API para algo obvio.
        const nuevosErrores = validarDatosPersonales(nombre, apellido, telefono)
        setErrores(nuevosErrores)
        // Object.keys(objeto) = la lista de sus campos. Si tiene alguno, hay errores: no seguimos.
        if (Object.keys(nuevosErrores).length > 0) {
            return
        }

        // 2) Guardamos en la API.
        setGuardando(true)
        try {
            const perfilNuevo = await actualizarMiPerfil(token, {
                nombre: nombre.trim(),
                apellido: apellido.trim(),
                telefono: telefonoParaApi(telefono),
            })
            onGuardado(perfilNuevo)
        } catch (error) {
            // "error instanceof Error" = es un error con mensaje (los que lanzamos con throw).
            setErrorApi(error instanceof Error ? error.message : "No pudimos guardar tus datos.")
        } finally {
            setGuardando(false)
        }
    }

    return (
        // noValidate: las revisiones las hacemos nosotros (con mensajes en español), no el navegador.
        <form className="tarjeta-mis-datos formulario-mis-datos" onSubmit={guardar} noValidate>
          <div className="grilla-formulario-mis-datos">
            <CampoTexto id="datos-nombre" etiqueta="Nombre" tipo="text" autoComplete="given-name"
              valor={nombre} onCambiar={setNombre} error={errores.nombre}></CampoTexto>
            <CampoTexto id="datos-apellido" etiqueta="Apellido" tipo="text" autoComplete="family-name"
              valor={apellido} onCambiar={setApellido} error={errores.apellido}></CampoTexto>
            <CampoTexto id="datos-telefono" etiqueta="Teléfono" tipo="tel" autoComplete="tel" placeholder="+56 9 1234 5678"
              valor={telefono} onCambiar={setTelefono} error={errores.telefono}></CampoTexto>
          </div>

          {/* role="alert": el lector de pantalla lee el error apenas aparece */}
          {errorApi !== "" && <p className="campo-modal-error" role="alert">⚠ {errorApi}</p>}

          <div className="botones-mis-datos">
            <button type="submit" className="boton boton-primario" disabled={guardando}>
              {guardando ? "Guardando..." : "Guardar cambios"}
            </button>
            <button type="button" className="boton boton-terciario" onClick={onCancelar} disabled={guardando}>
              Cancelar
            </button>
          </div>
        </form>
    )
}

export { EditarDatos }
