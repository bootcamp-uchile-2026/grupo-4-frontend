// RESUMEN: paso 2 de "Crear cuenta" (Figma "8.7 Completa tu perfil"). Se muestra dentro del modal de acceso.
// Muestra el nombre y el email del paso 1 (sin poder cambiarlos aquí) y pide RUT, teléfono,
// fecha de nacimiento (Día, Mes y Año) y aceptar los Términos y condiciones.
// Al apretar "Guardar" crea la cuenta en la API con TODO junto (POST /registro, siempre queda con rol CLIENTE),
// después inicia sesión solo (iniciarSesion) y le entrega el usuario a App.
// Diferencia con el Figma: no va la caja "Medios de pago" (la API no guarda tarjetas, y
// nosotros nunca guardamos datos de tarjetas).
import { useState } from "react"
import { URL_REGISTRO, iniciarSesion, fetchConLimite, leerMensajeError } from "../../datos/api"
import type { Usuario } from "../../datos/usuario"
import type { DatosCuenta, FormularioPerfil, ErroresPerfil } from "../../datos/registro"
import { validarPerfil, rutParaApi, fechaParaApi } from "../../datos/registro"
import { telefonoParaApi } from "../../datos/mis_datos"
import { CampoTexto, CampoFechaNacimiento } from "./campos_modal"
import "../estilos/estilos.css"
import "./modal_acceso.css"

type CompletarPerfilProps = {
    cuenta: DatosCuenta                          // lo que escribió en el paso 1
    perfilInicial: FormularioPerfil              // lo que ya había escrito aquí (si volvió al paso 1 y regresó)
    onVolver: (perfil: FormularioPerfil) => void         // "Volver": regresa al paso 1 (el modal guarda lo escrito aquí)
    onEmailRepetido: (perfil: FormularioPerfil) => void  // la API dijo que el email ya tiene cuenta: volvemos al paso 1
    onCuentaCreada: (usuario: Usuario) => void   // le entrega el usuario nuevo a App
}

function CompletarPerfil({ cuenta, perfilInicial, onVolver, onEmailRepetido, onCuentaCreada }: CompletarPerfilProps) {
    const [formulario, setFormulario] = useState<FormularioPerfil>(perfilInicial)
    const [errores, setErrores] = useState<ErroresPerfil>({})
    // true mientras esperamos a la API (para apagar el botón y no enviar dos veces).
    const [enviando, setEnviando] = useState(false)
    // Error general (ej: el servidor no respondió). Va arriba de los botones.
    const [mensaje, setMensaje] = useState("")

    // Cambia UN campo del formulario y deja los demás igual ({...formulario} copia todo).
    function cambiarCampo(campo: keyof FormularioPerfil, valor: string | boolean) {
        setFormulario({ ...formulario, [campo]: valor })
    }

    // Pone el cursor en el primer campo con error (así se ve qué falta, sin buscar).
    function enfocarPrimerError(erroresNuevos: ErroresPerfil) {
        let id = ""
        if (erroresNuevos.rut) {
            id = "perfil-rut"
        } else if (erroresNuevos.telefono) {
            id = "perfil-telefono"
        } else if (erroresNuevos.fecha) {
            id = "perfil-fecha-dia"
        } else if (erroresNuevos.acepta) {
            id = "perfil-acepta"
        }
        const campo = document.getElementById(id)
        if (campo) {
            campo.focus()
        }
    }

    // Se ejecuta al apretar "Guardar". Es async porque espera a la API.
    async function guardar(evento: React.FormEvent<HTMLFormElement>) {
        evento.preventDefault()   // evita que el navegador recargue la página

        // 1) Revisamos antes de enviar: así no esperamos a la API para algo obvio.
        const erroresNuevos = validarPerfil(formulario)
        setErrores(erroresNuevos)
        setMensaje("")
        if (Object.keys(erroresNuevos).length > 0) {
            enfocarPrimerError(erroresNuevos)
            return
        }

        setEnviando(true)
        // Pasa a true cuando la API confirma que creó la cuenta.
        // Sirve para dar un mensaje distinto si lo que falla después es el inicio de sesión.
        let cuentaCreada = false
        try {
            // 2) Creamos la cuenta con los datos de los 2 pasos. No enviamos rol: la API siempre la deja como CLIENTE.
            // fetchConLimite = fetch que se rinde a los 30 segundos (así el botón nunca queda pegado).
            const respuesta = await fetchConLimite(URL_REGISTRO, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    nombre: cuenta.nombre,
                    apellido: cuenta.apellido,
                    email: cuenta.email,
                    telefono: telefonoParaApi(formulario.telefono),                            // "9 1234 5678" → "+56912345678"
                    rut: rutParaApi(formulario.rut),                                           // "12.345.678-5" → "12345678-5"
                    fechaNacimiento: fechaParaApi(formulario.dia, formulario.mes, formulario.anio),  // → "1995-04-18"
                    password: cuenta.password,
                    confirmarPassword: cuenta.confirmarPassword,
                }),
            })
            // 409 = "conflicto": ya hay una cuenta con ese email o con ese RUT.
            // El mensaje de la API dice cuál de los dos es.
            if (respuesta.status === 409) {
                const detalle = await leerMensajeError(respuesta)
                setEnviando(false)
                if (detalle.toLowerCase().includes("rut")) {
                    const erroresRut = { rut: "Este RUT ya tiene una cuenta. Inicia sesión o revisa el número." }
                    setErrores(erroresRut)
                    enfocarPrimerError(erroresRut)
                } else {
                    onEmailRepetido(formulario)   // el email se corrige en el paso 1
                }
                return
            }
            if (!respuesta.ok) {
                // leerMensajeError saca el detalle que manda la API (ej: "El RUT no es válido").
                throw new Error(await leerMensajeError(respuesta))
            }
            cuentaCreada = true

            // 3) Cuenta creada: iniciamos sesión de inmediato para obtener el token.
            const usuario = await iniciarSesion(cuenta.email, cuenta.password)
            onCuentaCreada(usuario)   // App guarda el usuario (y el modal se cierra)
        } catch (error) {
            console.error("Error:", error)
            // "error.message" es solo el texto del error (sin el "Error:" que agrega JavaScript).
            const detalle = error instanceof Error ? error.message : String(error)
            if (cuentaCreada) {
                setMensaje("Tu cuenta se creó, pero no pudimos iniciar sesión. Intenta ingresar con tu email y contraseña. (" + detalle + ")")
            } else {
                setMensaje("No pudimos crear tu cuenta. " + detalle)
            }
        }
        // Pase lo que pase (bien, error o tiempo agotado), el botón vuelve a "Guardar".
        setEnviando(false)
    }

    let claseCasilla = "casilla-modal"
    if (errores.acepta) {
        claseCasilla = "casilla-modal con-error"
    }

    return (
        // noValidate: los errores los mostramos nosotros (en rojo, como el Figma), no el navegador
        <form className="formulario-modal" onSubmit={guardar} noValidate>
          <h3 className="subtitulo-modal">Datos personales</h3>

          {/* Nombre y email ya los escribió en el paso 1: aquí solo se ven */}
          <div className="fila-campos-modal">
            <CampoTexto id="perfil-nombre" etiqueta="Nombre" tipo="text"
              valor={cuenta.nombre + " " + cuenta.apellido} onCambiar={() => {}} soloLectura={true}></CampoTexto>
            <CampoTexto id="perfil-email" etiqueta="Email" tipo="email"
              valor={cuenta.email} onCambiar={() => {}} soloLectura={true}></CampoTexto>
          </div>

          <div className="fila-campos-modal">
            <CampoTexto id="perfil-rut" etiqueta="RUT" tipo="text" placeholder="12.345.678-5"
              valor={formulario.rut} onCambiar={(valor) => cambiarCampo("rut", valor)}
              error={errores.rut} iconoError={false}></CampoTexto>
            <CampoTexto id="perfil-telefono" etiqueta="Teléfono" tipo="tel" placeholder="+56 9 1234 5678" autoComplete="tel"
              valor={formulario.telefono} onCambiar={(valor) => cambiarCampo("telefono", valor)}
              error={errores.telefono} iconoError={false}></CampoTexto>
          </div>

          <CampoFechaNacimiento id="perfil-fecha" dia={formulario.dia} mes={formulario.mes} anio={formulario.anio}
            onCambiar={(campo, valor) => cambiarCampo(campo, valor)} error={errores.fecha}></CampoFechaNacimiento>

          {/* Casilla de Términos (Figma: componente Checkbox, "Sin marcar") */}
          <div>
            <label className={claseCasilla}>
              <input
                id="perfil-acepta"
                type="checkbox"
                checked={formulario.acepta}
                onChange={(evento) => cambiarCampo("acepta", evento.target.checked)}
                aria-invalid={errores.acepta ? true : undefined}
                aria-describedby={errores.acepta ? "perfil-acepta-error" : undefined}
              />
              Acepto los Términos y condiciones y la Política de privacidad de La Sobremesa.
            </label>
            {errores.acepta && <p id="perfil-acepta-error" className="campo-modal-error error-casilla-modal">{errores.acepta}</p>}
          </div>

          {/* Solo se muestra si hay un error general. role="alert" = el lector de pantalla lo lee apenas aparece. */}
          {mensaje && <p className="mensaje-error-modal" role="alert">⚠ {mensaje}</p>}

          {/* Figma "Acciones": Volver (secundario) y Guardar (principal), mitad y mitad */}
          <div className="acciones-perfil">
            <button type="button" className="boton boton-secundario boton-modal" onClick={() => onVolver(formulario)} disabled={enviando}>
              Volver
            </button>
            <button type="submit" className="boton boton-primario boton-modal" disabled={enviando}>
              {enviando ? "Creando cuenta..." : "Guardar"}
            </button>
          </div>
        </form>
    )
}

export { CompletarPerfil }
