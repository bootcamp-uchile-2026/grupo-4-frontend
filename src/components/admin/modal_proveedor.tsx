// RESUMEN: modal "Nuevo productor" / "Editar productor" del panel de administración
// (Figma A4.1 Nuevo, A4.2 Editar y A4.1b Error de validación).
// - Sin productor = lo crea con TODO en una sola petición: datos, cuenta y foto (POST /proveedores con FormData,
//   como lo pide la API desde dic 2026).
// - Con productor = lo edita (PATCH /proveedores/{id}) y después, si se eligió, cambia la foto.
// - Antes de enviar revisa los campos con Zod (admin_proveedores.ts) y marca en rojo los que fallan.
// - Región es un menú con las 16 regiones (datos/regiones.ts) y Comuna se escribe, como en el Figma.
// - "Origen" (opcional) no está en este modal del Figma, pero sí en la tarjeta del productor: aquí se escribe.
// Diferencias con el Figma (por la API):
// - Al crear, la API también crea la CUENTA del productor (para que pueda iniciar sesión) y pide
//   nombre y apellido del responsable, RUT, fecha de nacimiento y una contraseña. Esos campos van
//   en la sección "Cuenta del productor", solo en "Nuevo productor" (al editar no se pueden cambiar).
// - "Historia del productor" es la descripción, que la API pide obligatoria.
import { useEffect, useId, useRef, useState } from "react"
import { CampoTexto, CampoContrasena, CampoSelect, CampoFechaNacimiento } from "../cuenta/campos_modal"
import { ZonaFoto } from "./zona_foto"
import { URL_PROVEEDORES, fetchConLimite, leerMensajeError, fotoPrincipal, reemplazarImagen, crearConFotos } from "../../datos/api"
import type { ProveedorApi } from "../../datos/api"
import { proveedorVacio, validarProveedor } from "../../datos/admin_proveedores"
import type { FormularioProveedor, ErroresProveedor } from "../../datos/admin_proveedores"
import { telefonoParaApi, formatoTelefono } from "../../datos/mis_datos"
import { rutParaApi, fechaParaApi } from "../../datos/registro"
import { obtenerRegiones } from "../../datos/regiones"
import type { Region } from "../../datos/regiones"
import iconoCerrar from "../../assets/iconos/cerrar.svg"
import "../estilos/estilos.css"
import "../cuenta/modal_acceso.css"
import "./admin.css"

type ModalProveedorProps = {
    proveedor: ProveedorApi | null                 // null = "Nuevo productor"; si no, el que se edita
    token: string                                  // la "pulsera" del ADMIN: sin ella la API responde 401
    onGuardado: (proveedor: ProveedorApi, aviso: string) => void   // aviso = "" si todo salió bien
    onCerrar: () => void                           // la X, "Cancelar", la tecla Esc o un clic afuera
}

// Pasa un productor de la API al formulario. Los datos de la cuenta quedan vacíos (no se editan).
function formularioDesde(proveedor: ProveedorApi | null): FormularioProveedor {
    if (proveedor === null) {
        return proveedorVacio
    }
    return {
        ...proveedorVacio,
        nombre: proveedor.nombre,
        email: proveedor.email,
        telefono: formatoTelefono(proveedor.telefono),   // "+56912345678" → "+56 9 1234 5678"
        // Los productores creados antes del cambio de la API no tienen región ni comuna (null): quedan vacías.
        region: proveedor.region || "",
        comuna: proveedor.comuna || "",
        origen: proveedor.origen || "",
        descripcion: proveedor.descripcion,
    }
}

function ModalProveedor({ proveedor, token, onGuardado, onCerrar }: ModalProveedorProps) {
    const idTitulo = useId()
    const refDialogo = useRef<HTMLDialogElement>(null)

    const [formulario, setFormulario] = useState<FormularioProveedor>(formularioDesde(proveedor))
    const [errores, setErrores] = useState<ErroresProveedor>({})
    // La foto elegida desde el computador. null = no se elige foto nueva.
    const [foto, setFoto] = useState<File | null>(null)
    const [guardando, setGuardando] = useState(false)
    const [errorGeneral, setErrorGeneral] = useState("")

    // Las 16 regiones para el menú "Región" (llegan con obtenerRegiones, igual que en el checkout).
    const [regiones, setRegiones] = useState<Region[]>([])

    const esNuevo = proveedor === null

    useEffect(() => {
        async function cargarRegiones() {
            const lista = await obtenerRegiones()
            setRegiones(lista)
        }
        cargarRegiones()
    }, [])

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
    function cambiarCampo(campo: keyof FormularioProveedor, valor: string) {
        setFormulario({ ...formulario, [campo]: valor })
    }

    async function guardar(evento: React.FormEvent<HTMLFormElement>) {
        evento.preventDefault()   // evita que el navegador recargue la página

        // 1) Revisamos los campos. Si hay errores, los mostramos y no llamamos a la API.
        const erroresNuevos = validarProveedor(formulario, esNuevo)
        setErrores(erroresNuevos)
        if (Object.keys(erroresNuevos).length > 0) {
            return
        }

        setGuardando(true)
        setErrorGeneral("")

        // 2) Lo que mandamos a la API. Editar solo acepta estos datos (Swagger: UpdateProveedorDto).
        const datosEditar = {
            nombre: formulario.nombre.trim(),
            email: formulario.email.trim(),
            telefono: telefonoParaApi(formulario.telefono),   // "9 1234 5678" → "+56912345678"
            region: formulario.region,
            comuna: formulario.comuna.trim(),
            origen: formulario.origen.trim(),
            descripcion: formulario.descripcion.trim(),
        }

        try {
            let respuesta: Response
            if (proveedor === null) {
                // NUEVO: datos, cuenta y foto en una sola petición ({...datosEditar} copia los de arriba).
                respuesta = await crearConFotos(URL_PROVEEDORES, {
                    ...datosEditar,
                    nombreResponsable: formulario.nombreResponsable.trim(),
                    apellido: formulario.apellido.trim(),
                    rut: rutParaApi(formulario.rut),                   // "12.345.678-5" → "12345678-5"
                    fechaNacimiento: fechaParaApi(formulario.dia, formulario.mes, formulario.anio),   // → "1980-06-15"
                    password: formulario.password,
                }, foto, token)
            } else {
                // EDITAR: solo los datos, con JSON (PATCH).
                respuesta = await fetchConLimite(URL_PROVEEDORES + "/" + proveedor.id, {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": "Bearer " + token,
                    },
                    body: JSON.stringify(datosEditar),
                })
            }
            if (respuesta.status === 401) {
                throw new Error("Tu sesión expiró. Cierra sesión y vuelve a ingresar para guardar.")
            }
            // 409 = "conflicto": ya existe una cuenta con ese email o ese RUT (el mensaje de la API dice cuál).
            if (respuesta.status === 409) {
                const detalle = await leerMensajeError(respuesta)
                if (detalle.toLowerCase().includes("rut")) {
                    setErrores({ rut: "Ya existe una cuenta con ese RUT" })
                } else {
                    setErrores({ email: "Ya existe una cuenta con ese email" })
                }
                setGuardando(false)
                return
            }
            // 413 = "demasiado grande": la API acepta fotos de hasta 1 MB.
            if (respuesta.status === 413) {
                throw new Error("La foto pesa más de 1 MB. Elige una más liviana.")
            }
            if (!respuesta.ok) {
                throw new Error(await leerMensajeError(respuesta))
            }
            const guardado: ProveedorApi = await respuesta.json()

            // 3) Al editar, la foto va aparte. Si falla, el productor YA quedó guardado: solo avisamos.
            let aviso = ""
            if (foto && proveedor !== null) {
                try {
                    // Sube la nueva y borra las anteriores (ver api.ts).
                    const resultado = await reemplazarImagen(URL_PROVEEDORES, proveedor, foto, token)
                    guardado.imagenes = [resultado.nueva]
                    aviso = resultado.aviso
                } catch (errorDeFoto) {
                    console.error("Error al subir la foto:", errorDeFoto)
                    aviso = " Pero la foto no se pudo subir."
                }
            }

            onGuardado(guardado, aviso)   // la página cierra el modal y actualiza la tabla
        } catch (error) {
            console.error("Error:", error)
            if (error instanceof Error) {
                setErrorGeneral(error.message)
            } else {
                setErrorGeneral(String(error))
            }
        }
        setGuardando(false)
    }

    // Textos que cambian entre Nuevo y Editar (Figma A4.1 y A4.2).
    let titulo = "Nuevo productor"
    let descripcion = "Completa los datos del productor. Los campos con * son obligatorios."
    let textoBoton = "Guardar productor"
    let fotoActual = ""
    if (proveedor !== null) {
        titulo = "Editar productor"
        descripcion = "Actualiza los datos de " + proveedor.nombre + "."
        textoBoton = "Guardar cambios"
        fotoActual = fotoPrincipal(proveedor)
    }
    // Si hay errores, la descripción pide revisarlos (Figma A4.1b).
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
              <ZonaFoto
                titulo="Foto del productor"
                texto="Una foto del productor o de su taller · JPG o PNG, cuadrada"
                fotoActual={fotoActual}
                foto={foto}
                onElegir={setFoto}
              ></ZonaFoto>

              <CampoTexto id="proveedor-nombre" etiqueta="Nombre del productor *" tipo="text"
                valor={formulario.nombre} onCambiar={(valor) => cambiarCampo("nombre", valor)}
                placeholder="Ej: Quesería Don Pedro" error={errores.nombre} iconoError={false} />

              <div className="fila-campos-modal">
                <CampoTexto id="proveedor-email" etiqueta="Email de contacto *" tipo="email"
                  valor={formulario.email} onCambiar={(valor) => cambiarCampo("email", valor)}
                  placeholder="contacto@productor.cl" error={errores.email} iconoError={false} />
                <CampoTexto id="proveedor-telefono" etiqueta="Teléfono *" tipo="tel"
                  valor={formulario.telefono} onCambiar={(valor) => cambiarCampo("telefono", valor)}
                  placeholder="+56 9 1234 5678" error={errores.telefono} iconoError={false} />
              </div>

              <div className="fila-campos-modal">
                <CampoSelect id="proveedor-region" etiqueta="Región *"
                  valor={formulario.region} onCambiar={(valor) => cambiarCampo("region", valor)}
                  error={errores.region}>
                  <option value="">Selecciona una región</option>
                  {regiones.map((region) => (
                    <option key={region.nombre} value={region.nombre}>{region.nombre}</option>
                  ))}
                </CampoSelect>
                <CampoTexto id="proveedor-comuna" etiqueta="Comuna *" tipo="text"
                  valor={formulario.comuna} onCambiar={(valor) => cambiarCampo("comuna", valor)}
                  placeholder="Ej: Paine" error={errores.comuna} iconoError={false} />
              </div>

              <CampoTexto id="proveedor-origen" etiqueta="Origen (opcional)" tipo="text"
                valor={formulario.origen} onCambiar={(valor) => cambiarCampo("origen", valor)}
                placeholder="Ej: Valle del Maipo" error={errores.origen} iconoError={false} />

              <CampoTexto id="proveedor-descripcion" etiqueta="Historia del productor *" tipo="text"
                valor={formulario.descripcion} onCambiar={(valor) => cambiarCampo("descripcion", valor)}
                placeholder="Cuenta quiénes son y cómo trabajan" error={errores.descripcion} iconoError={false} />

              {/* La cuenta del productor: solo al crear (la API la crea junto con el productor y no deja cambiarla al editar) */}
              {esNuevo && (
                <>
                  <h3 className="subtitulo-modal subtitulo-cuenta-productor">Cuenta del productor</h3>
                  <p className="nota-campo-admin">Con estos datos el productor podrá iniciar sesión en La Sobremesa.</p>
                  <div className="fila-campos-modal">
                    <CampoTexto id="proveedor-responsable" etiqueta="Nombre del responsable *" tipo="text"
                      valor={formulario.nombreResponsable} onCambiar={(valor) => cambiarCampo("nombreResponsable", valor)}
                      placeholder="Ej: Pedro" error={errores.nombreResponsable} iconoError={false} />
                    <CampoTexto id="proveedor-apellido" etiqueta="Apellido del responsable *" tipo="text"
                      valor={formulario.apellido} onCambiar={(valor) => cambiarCampo("apellido", valor)}
                      placeholder="Ej: González" error={errores.apellido} iconoError={false} />
                  </div>
                  <div className="fila-campos-modal">
                    <CampoTexto id="proveedor-rut" etiqueta="RUT del responsable *" tipo="text"
                      valor={formulario.rut} onCambiar={(valor) => cambiarCampo("rut", valor)}
                      placeholder="12.345.678-5" error={errores.rut} iconoError={false} />
                    <CampoContrasena id="proveedor-password" etiqueta="Contraseña de su cuenta *"
                      valor={formulario.password} onCambiar={(valor) => cambiarCampo("password", valor)}
                      autoComplete="new-password" placeholder="Mínimo 8 caracteres" error={errores.password} iconoError={false} />
                  </div>
                  <CampoFechaNacimiento id="proveedor-fecha" dia={formulario.dia} mes={formulario.mes} anio={formulario.anio}
                    onCambiar={(campo, valor) => cambiarCampo(campo, valor)} error={errores.fecha} />
                </>
              )}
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

export { ModalProveedor }
