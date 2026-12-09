// RESUMEN: formulario "Crear cuenta". Se muestra dentro del modal de acceso.
// Al enviarlo crea la cuenta en la API (POST /registro, siempre queda con rol CLIENTE),
// después inicia sesión solo (iniciarSesion) y le entrega el usuario a App.
import { useState } from "react"
import { URL_REGISTRO, iniciarSesion, fetchConLimite, leerMensajeError } from "../../datos/api"
import type { Usuario } from "../../datos/usuario"
import { CampoTexto, CampoContrasena } from "./campos_modal"
import "../estilos/estilos.css"
import "./modal_acceso.css"

type CrearCuentaProps = {
    onCuentaCreada: (usuario: Usuario) => void  // le entrega el usuario nuevo a App
    onIrAIniciarSesion: () => void              // cambia a "Iniciar sesión" (si el email ya existe)
}

// Largo mínimo de la contraseña (lo pide la API).
const LARGO_MINIMO = 8

function CrearCuenta({ onCuentaCreada, onIrAIniciarSesion }: CrearCuentaProps) {
    // Un estado por cada campo del formulario (la API pide todos, también el teléfono).
    const [nombre, setNombre] = useState("")
    const [apellido, setApellido] = useState("")
    const [email, setEmail] = useState("")
    const [telefono, setTelefono] = useState("")
    const [password, setPassword] = useState("")
    const [confirmarPassword, setConfirmarPassword] = useState("")

    // true mientras esperamos a la API (para apagar el botón y no enviar dos veces).
    const [enviando, setEnviando] = useState(false)
    // Errores que van debajo de un campo. "" = ese campo está bien.
    const [errorEmail, setErrorEmail] = useState("")
    const [errorPassword, setErrorPassword] = useState("")
    const [errorConfirmar, setErrorConfirmar] = useState("")
    // Error general (ej: el servidor no respondió). Va arriba del botón.
    const [mensaje, setMensaje] = useState("")

    // Se ejecuta al apretar "Crear cuenta". Es async porque espera a la API.
    async function enviarFormulario(evento: React.FormEvent<HTMLFormElement>) {
        evento.preventDefault()  // evita que el navegador recargue la página

        // Borramos los errores del intento anterior.
        setErrorEmail("")
        setErrorPassword("")
        setErrorConfirmar("")
        setMensaje("")

        // Revisamos antes de enviar: así no esperamos a la API para algo obvio.
        if (password.length < LARGO_MINIMO) {
            setErrorPassword("La contraseña debe tener al menos " + LARGO_MINIMO + " caracteres")
            return
        }
        if (password !== confirmarPassword) {
            setErrorConfirmar("Las contraseñas no coinciden")
            return
        }

        setEnviando(true)
        // Pasa a true cuando la API confirma que creó la cuenta.
        // Sirve para dar un mensaje distinto si lo que falla después es el inicio de sesión.
        let cuentaCreada = false
        try {
            // 1) Creamos la cuenta. No enviamos rol: la API siempre la deja como CLIENTE.
            // fetchConLimite = fetch que se rinde a los 30 segundos (así el botón nunca queda pegado).
            const respuesta = await fetchConLimite(URL_REGISTRO, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    nombre: nombre,
                    apellido: apellido,
                    email: email,
                    telefono: telefono,
                    password: password,
                    confirmarPassword: confirmarPassword,
                }),
            })
            // 409 = "conflicto": ya hay una cuenta con ese email. Lo marcamos en el campo Email.
            if (respuesta.status === 409) {
                setErrorEmail("Ya existe una cuenta con este email")
                setEnviando(false)
                return
            }
            if (!respuesta.ok) {
                // leerMensajeError saca el detalle que manda la API (ej: "telefono must be a valid phone number").
                throw new Error(await leerMensajeError(respuesta))
            }
            cuentaCreada = true

            // 2) Cuenta creada: iniciamos sesión de inmediato para obtener el token.
            const usuario = await iniciarSesion(email, password)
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
        // Pase lo que pase (bien, error o tiempo agotado), el botón vuelve a "Crear cuenta".
        setEnviando(false)
    }

    return(
        <form className="formulario-modal" onSubmit={enviarFormulario}>
          {/* Nombre y apellido lado a lado (la API los pide por separado) */}
          <div className="fila-campos-modal">
            <CampoTexto id="cuenta-nombre" etiqueta="Nombre" tipo="text" autoComplete="given-name"
              valor={nombre} onCambiar={setNombre}></CampoTexto>
            <CampoTexto id="cuenta-apellido" etiqueta="Apellido" tipo="text" autoComplete="family-name"
              valor={apellido} onCambiar={setApellido}></CampoTexto>
          </div>

          <CampoTexto id="cuenta-email" etiqueta="Email" tipo="email" placeholder="tu@email.com" autoComplete="email"
            valor={email} onCambiar={setEmail} error={errorEmail}></CampoTexto>

          {/* Si el email ya existe, le ofrecemos ir directo a iniciar sesión */}
          {errorEmail && (
            <button type="button" className="enlace-texto boton-como-enlace enlace-modal" onClick={onIrAIniciarSesion}>
              Iniciar sesión con este email
            </button>
          )}

          {/* type="tel": en el celular abre el teclado de números */}
          <CampoTexto id="cuenta-telefono" etiqueta="Teléfono" tipo="tel" placeholder="+56912345678" autoComplete="tel"
            valor={telefono} onCambiar={setTelefono}></CampoTexto>

          <CampoContrasena id="cuenta-password" etiqueta="Contraseña (mínimo 8 caracteres)" autoComplete="new-password"
            valor={password} onCambiar={setPassword} error={errorPassword}></CampoContrasena>

          <CampoContrasena id="cuenta-confirmar" etiqueta="Repetir contraseña" autoComplete="new-password"
            valor={confirmarPassword} onCambiar={setConfirmarPassword} error={errorConfirmar}></CampoContrasena>

          {/* Solo se muestra si hay un error general. role="alert" = el lector de pantalla lo lee apenas aparece. */}
          {mensaje && <p className="mensaje-error-modal" role="alert">⚠ {mensaje}</p>}

          <button type="submit" className="boton boton-primario boton-bloque boton-modal" disabled={enviando}>
            {enviando ? "Creando cuenta..." : "Crear cuenta"}
          </button>

          <p className="texto-legal-modal">
            Al crear tu cuenta aceptas nuestros Términos y condiciones y la Política de privacidad.
          </p>
        </form>
    )
}

export {CrearCuenta}
