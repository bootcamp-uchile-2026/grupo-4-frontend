// RESUMEN: modal "Nuevo usuario" / "Editar usuario" del panel de administración
// (Figma A5.1 Nuevo, A5.2 Editar y A5.1b Error de validación).
// - Sin usuario = crea uno (POST /usuarios, con su rol).
// - Con usuario = edita sus datos (PATCH /usuarios/{id}) y, si cambió el rol, lo cambia aparte
//   (PATCH /usuarios/{id}/rol: la API lo cambia en otra dirección).
// - Antes de enviar revisa los campos con Zod (admin_usuarios.ts) y marca en rojo los que fallan.
// Diferencias con el Figma (por la API):
// - "Productor asociado" no se muestra: la API no tiene cómo unir un usuario con un productor.
// - Al crear, la API pide además teléfono, RUT, fecha de nacimiento y contraseña: esos campos solo aparecen en "Nuevo usuario".
// - Tu propia cuenta no puede cambiar su rol (así no te quitas el acceso al panel por error).
// - Al editar hay un campo "Nueva contraseña" opcional (no está en el Figma A5.2): vacío = no se cambia;
//   escrito = se manda como "password" en el mismo PATCH /usuarios/{id}. Sirve si alguien olvidó la suya.
import { useEffect, useId, useRef, useState } from "react"
import { CampoTexto, CampoContrasena, CampoSelect, CampoFechaNacimiento } from "../cuenta/campos_modal"
import { URL_USUARIOS, fetchConLimite, leerMensajeError } from "../../datos/api"
import type { UsuarioApi } from "../../datos/api"
import { ROLES, usuarioVacio, validarUsuario } from "../../datos/admin_usuarios"
import type { FormularioUsuario, ErroresUsuario } from "../../datos/admin_usuarios"
import { telefonoParaApi } from "../../datos/mis_datos"
import { rutParaApi, fechaParaApi } from "../../datos/registro"
import iconoCerrar from "../../assets/iconos/cerrar.svg"
import "../estilos/estilos.css"
import "../cuenta/modal_acceso.css"
import "./admin.css"

type ModalUsuarioProps = {
    usuario: UsuarioApi | null              // null = "Nuevo usuario"; si no, el que se edita
    esUnoMismo: boolean                     // true = es la cuenta de quien está usando el panel
    token: string                           // la "pulsera" del ADMIN: sin ella la API responde 401
    onGuardado: (usuario: UsuarioApi, aviso: string) => void   // aviso = "" si todo salió bien
    onCerrar: () => void                    // la X, "Cancelar", la tecla Esc o un clic afuera
}

// Pasa un usuario de la API al formulario. Teléfono, RUT, fecha y contraseña quedan vacíos (no se editan aquí).
function formularioDesde(usuario: UsuarioApi | null): FormularioUsuario {
    if (usuario === null) {
        return usuarioVacio
    }
    return {
        ...usuarioVacio,
        nombre: usuario.nombre,
        apellido: usuario.apellido,
        email: usuario.email,
        rol: usuario.rol,
    }
}

function ModalUsuario({ usuario, esUnoMismo, token, onGuardado, onCerrar }: ModalUsuarioProps) {
    const idTitulo = useId()
    const refDialogo = useRef<HTMLDialogElement>(null)

    const [formulario, setFormulario] = useState<FormularioUsuario>(formularioDesde(usuario))
    const [errores, setErrores] = useState<ErroresUsuario>({})
    const [guardando, setGuardando] = useState(false)
    const [errorGeneral, setErrorGeneral] = useState("")

    const esNuevo = usuario === null

    // Abrimos el <dialog> como "modal" al aparecer (igual que los otros modales).
    useEffect(() => {
        const dialogo = refDialogo.current
        if (dialogo && !dialogo.open) {
            dialogo.showModal()
        }
    }, [])

    function clicEnDialogo(evento: React.MouseEvent<HTMLDialogElement>) {
        if (evento.target === evento.currentTarget) {
            onCerrar()
        }
    }

    // Cambia UN campo del formulario y deja los demás igual ({...formulario} copia todo).
    function cambiarCampo(campo: keyof FormularioUsuario, valor: string) {
        setFormulario({ ...formulario, [campo]: valor })
    }

    // Manda una petición con JSON y token. Si la API responde con error, lanza un Error con un texto claro.
    // Devuelve el usuario que contesta la API. (La usamos hasta 2 veces: datos y rol.)
    async function enviar(url: string, metodo: string, datos: object) {
        const respuesta = await fetchConLimite(url, {
            method: metodo,
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token,
            },
            body: JSON.stringify(datos),
        })
        if (respuesta.status === 401) {
            throw new Error("Tu sesión expiró. Cierra sesión y vuelve a ingresar para guardar.")
        }
        // 409 = "conflicto": ya existe una cuenta con ese email o con ese RUT (el mensaje de la API dice cuál).
        if (respuesta.status === 409) {
            const detalle = await leerMensajeError(respuesta)
            if (detalle.toLowerCase().includes("rut")) {
                throw new Error("RUT_REPETIDO")
            }
            throw new Error("EMAIL_REPETIDO")
        }
        if (!respuesta.ok) {
            throw new Error(await leerMensajeError(respuesta))
        }
        const guardado: UsuarioApi = await respuesta.json()
        return guardado
    }

    async function guardar(evento: React.FormEvent<HTMLFormElement>) {
        evento.preventDefault()   // evita que el navegador recargue la página

        const erroresNuevos = validarUsuario(formulario, esNuevo)
        setErrores(erroresNuevos)
        if (Object.keys(erroresNuevos).length > 0) {
            return
        }

        setGuardando(true)
        setErrorGeneral("")

        const datos = {
            nombre: formulario.nombre.trim(),
            apellido: formulario.apellido.trim(),
            email: formulario.email.trim(),
        }
        // Al editar: ¿escribieron una contraseña nueva? (vacía = no se cambia)
        const cambiaContrasena = formulario.password !== ""

        try {
            if (usuario === null) {
                // NUEVO: todo de una vez, incluido el rol ({...datos} copia nombre, apellido y email).
                const creado = await enviar(URL_USUARIOS, "POST", {
                    ...datos,
                    telefono: telefonoParaApi(formulario.telefono),   // "9 1234 5678" → "+56912345678"
                    rut: rutParaApi(formulario.rut),                  // "12.345.678-5" → "12345678-5"
                    fechaNacimiento: fechaParaApi(formulario.dia, formulario.mes, formulario.anio),   // → "1995-04-18"
                    password: formulario.password,
                    rol: formulario.rol,
                })
                onGuardado(creado, "")
            } else {
                // EDITAR: primero los datos (con la contraseña nueva, si escribieron una)...
                // "object" = cualquier objeto: así puede llevar o no la contraseña.
                let datosEditados: object = datos
                if (cambiaContrasena) {
                    datosEditados = { ...datos, password: formulario.password }
                }
                let guardado = await enviar(URL_USUARIOS + "/" + usuario.id, "PATCH", datosEditados)
                // ...y después el rol, solo si cambió. Si falla, los datos YA quedaron guardados: solo avisamos.
                let aviso = ""
                if (cambiaContrasena) {
                    aviso = " También cambiaste su contraseña."
                }
                if (formulario.rol !== usuario.rol) {
                    try {
                        guardado = await enviar(URL_USUARIOS + "/" + usuario.id + "/rol", "PATCH", { rol: formulario.rol })
                    } catch (errorRol) {
                        console.error("Error al cambiar el rol:", errorRol)
                        aviso = aviso + " Pero el rol no se pudo cambiar."
                    }
                }
                onGuardado(guardado, aviso)
            }
        } catch (error) {
            console.error("Error:", error)
            if (error instanceof Error && error.message === "EMAIL_REPETIDO") {
                // El email ya existe: lo marcamos en el campo (en rojo).
                setErrores({ email: "Ya existe una cuenta con ese email" })
            } else if (error instanceof Error && error.message === "RUT_REPETIDO") {
                setErrores({ rut: "Ya existe una cuenta con ese RUT" })
            } else if (error instanceof Error) {
                setErrorGeneral(error.message)
            } else {
                setErrorGeneral(String(error))
            }
        }
        setGuardando(false)
    }

    // Textos que cambian entre Nuevo y Editar (Figma A5.1 y A5.2).
    let titulo = "Nuevo usuario"
    let descripcion = "Completa los datos de la persona. Los campos con * son obligatorios."
    let textoBoton = "Crear usuario"
    if (usuario !== null) {
        titulo = "Editar usuario"
        descripcion = "Actualiza los datos y el rol de " + usuario.nombre + " " + usuario.apellido + "."
        textoBoton = "Guardar cambios"
    }
    if (Object.keys(errores).length > 0) {
        descripcion = "Revisa los campos marcados en rojo antes de guardar."
    }

    return (
        <dialog
            ref={refDialogo}
            className="modal-acceso modal-admin"
            aria-labelledby={idTitulo}
            onClose={onCerrar}
            onClick={clicEnDialogo}
        >
          {/* noValidate: los errores los mostramos nosotros (en rojo, como el Figma), no el navegador */}
          <form className="modal-acceso-interior" onSubmit={guardar} noValidate>
            <div className="modal-acceso-encabezado">
              <h2 id={idTitulo} className="modal-acceso-titulo">{titulo}</h2>
              <button type="button" className="boton-cerrar-modal" aria-label="Cerrar" onClick={onCerrar}>
                <img src={iconoCerrar} alt="" width="24" height="24" />
              </button>
            </div>

            <p className="modal-acceso-descripcion">{descripcion}</p>

            <div className="formulario-modal">
              <div className="fila-campos-modal">
                <CampoTexto id="usuario-nombre" etiqueta="Nombre *" tipo="text"
                  valor={formulario.nombre} onCambiar={(valor) => cambiarCampo("nombre", valor)}
                  placeholder="Ej: Camila" error={errores.nombre} iconoError={false} />
                <CampoTexto id="usuario-apellido" etiqueta="Apellido *" tipo="text"
                  valor={formulario.apellido} onCambiar={(valor) => cambiarCampo("apellido", valor)}
                  placeholder="Ej: Soto" error={errores.apellido} iconoError={false} />
              </div>

              <CampoTexto id="usuario-email" etiqueta="Email *" tipo="email"
                valor={formulario.email} onCambiar={(valor) => cambiarCampo("email", valor)}
                placeholder="email@ejemplo.com" error={errores.email} iconoError={false} />

              {/* RUT, teléfono, fecha de nacimiento y contraseña: solo al crear (la API los pide para abrir la cuenta) */}
              {esNuevo && (
                <>
                  <div className="fila-campos-modal">
                    <CampoTexto id="usuario-rut" etiqueta="RUT *" tipo="text"
                      valor={formulario.rut} onCambiar={(valor) => cambiarCampo("rut", valor)}
                      placeholder="12.345.678-5" error={errores.rut} iconoError={false} />
                    <CampoTexto id="usuario-telefono" etiqueta="Teléfono *" tipo="tel"
                      valor={formulario.telefono} onCambiar={(valor) => cambiarCampo("telefono", valor)}
                      placeholder="+56 9 1234 5678" error={errores.telefono} iconoError={false} />
                  </div>
                  <CampoFechaNacimiento id="usuario-fecha" dia={formulario.dia} mes={formulario.mes} anio={formulario.anio}
                    onCambiar={(campo, valor) => cambiarCampo(campo, valor)} error={errores.fecha} />
                  <CampoContrasena id="usuario-password" etiqueta="Contraseña *"
                    valor={formulario.password} onCambiar={(valor) => cambiarCampo("password", valor)}
                    autoComplete="new-password" placeholder="Mínimo 8 caracteres" error={errores.password} iconoError={false} />
                </>
              )}

              {/* Al editar: contraseña nueva OPCIONAL (si queda vacía, la API no la cambia) */}
              {!esNuevo && (
                <>
                  <CampoContrasena id="usuario-password" etiqueta="Nueva contraseña"
                    valor={formulario.password} onCambiar={(valor) => cambiarCampo("password", valor)}
                    autoComplete="new-password" placeholder="Déjala vacía para no cambiarla" error={errores.password} iconoError={false}
                    obligatorio={false} />
                  <p className="nota-campo-admin">Mínimo 8 caracteres. Avísale a la persona su contraseña nueva.</p>
                </>
              )}

              <CampoSelect id="usuario-rol" etiqueta="Rol *"
                valor={formulario.rol} onCambiar={(valor) => cambiarCampo("rol", valor)}
                error={errores.rol} deshabilitado={esUnoMismo}>
                <option value="">Selecciona un rol</option>
                {ROLES.map((rol) => (
                  <option key={rol.valor} value={rol.valor}>{rol.texto}</option>
                ))}
              </CampoSelect>
              {esUnoMismo && <p className="nota-campo-admin">No puedes cambiar el rol de tu propia cuenta.</p>}
            </div>

            {errorGeneral && <p className="mensaje-error-modal" role="alert">{errorGeneral}</p>}

            <div className="acciones-modal-admin">
              <button type="button" className="boton boton-secundario boton-modal" onClick={onCerrar}>Cancelar</button>
              <button type="submit" className="boton boton-primario boton-modal" disabled={guardando}>
                {guardando ? "Guardando..." : textoBoton}
              </button>
            </div>
          </form>
        </dialog>
    )
}

export { ModalUsuario }
