// RESUMEN: paso 1 de "Crear cuenta" (Figma "8.5 Crear cuenta" y "8.6 Crear cuenta · Error"). Se muestra dentro del modal de acceso.
// Pide nombre, apellido, email y contraseña. Al apretar "Crear cuenta" revisa las contraseñas
// y le pasa los datos al modal, que abre el paso 2 "Completa tu perfil" (completar_perfil.tsx).
// La cuenta se crea en la API recién en el paso 2, porque POST /registro pide todo junto
// (también RUT, teléfono y fecha de nacimiento).
import { useState } from "react"
import type { DatosCuenta } from "../../datos/registro"
import { CampoTexto, CampoContrasena } from "./campos_modal"
import "../estilos/estilos.css"
import "./modal_acceso.css"

type CrearCuentaProps = {
    datosIniciales: DatosCuenta                  // lo que ya había escrito (al volver desde el paso 2)
    errorEmailInicial: string                    // ej: la API dijo que el email ya tiene cuenta ("" = sin error)
    onContinuar: (datos: DatosCuenta) => void    // le pasa los datos al modal para ir al paso 2
}

// Largo mínimo y máximo de la contraseña (lo pide la API).
const LARGO_MINIMO = 8
const LARGO_MAXIMO = 72

function CrearCuenta({ datosIniciales, errorEmailInicial, onContinuar }: CrearCuentaProps) {
    // Un estado por cada campo del formulario. Parten con lo que ya había escrito.
    const [nombre, setNombre] = useState(datosIniciales.nombre)
    const [apellido, setApellido] = useState(datosIniciales.apellido)
    const [email, setEmail] = useState(datosIniciales.email)
    const [password, setPassword] = useState(datosIniciales.password)
    const [confirmarPassword, setConfirmarPassword] = useState(datosIniciales.confirmarPassword)

    // Errores que van debajo de un campo. "" = ese campo está bien.
    const [errorEmail, setErrorEmail] = useState(errorEmailInicial)
    const [errorPassword, setErrorPassword] = useState("")
    const [errorConfirmar, setErrorConfirmar] = useState("")

    // Se ejecuta al apretar "Crear cuenta". Nombre, apellido y email los revisa el navegador
    // (por el "required" y el type="email" de cada campo) antes de llegar aquí.
    function enviarFormulario(evento: React.FormEvent<HTMLFormElement>) {
        evento.preventDefault()  // evita que el navegador recargue la página

        // Borramos los errores del intento anterior.
        setErrorEmail("")
        setErrorPassword("")
        setErrorConfirmar("")

        if (password.length < LARGO_MINIMO) {
            setErrorPassword("La contraseña debe tener al menos " + LARGO_MINIMO + " caracteres")
            return
        }
        if (password.length > LARGO_MAXIMO) {
            setErrorPassword("La contraseña puede tener como máximo " + LARGO_MAXIMO + " caracteres")
            return
        }
        if (password !== confirmarPassword) {
            setErrorConfirmar("Las contraseñas no coinciden")
            return
        }

        // Todo bien: pasamos al paso 2. trim() quita los espacios de los bordes.
        onContinuar({
            nombre: nombre.trim(),
            apellido: apellido.trim(),
            email: email.trim(),
            password: password,
            confirmarPassword: confirmarPassword,
        })
    }

    return(
        <form className="formulario-modal" onSubmit={enviarFormulario}>
          {/* Nombre y apellido lado a lado (la API los pide por separado; el Figma tiene "Nombre completo") */}
          <div className="fila-campos-modal">
            <CampoTexto id="cuenta-nombre" etiqueta="Nombre" tipo="text" autoComplete="given-name"
              valor={nombre} onCambiar={setNombre}></CampoTexto>
            <CampoTexto id="cuenta-apellido" etiqueta="Apellido" tipo="text" autoComplete="family-name"
              valor={apellido} onCambiar={setApellido}></CampoTexto>
          </div>

          <CampoTexto id="cuenta-email" etiqueta="Email" tipo="email" placeholder="email@ejemplo.com" autoComplete="email"
            valor={email} onCambiar={setEmail} error={errorEmail}></CampoTexto>

          <CampoContrasena id="cuenta-password" etiqueta="Contraseña" placeholder="Mínimo 8 caracteres" autoComplete="new-password"
            valor={password} onCambiar={setPassword} error={errorPassword}></CampoContrasena>

          <CampoContrasena id="cuenta-confirmar" etiqueta="Confirmar contraseña" autoComplete="new-password"
            valor={confirmarPassword} onCambiar={setConfirmarPassword} error={errorConfirmar}></CampoContrasena>

          <button type="submit" className="boton boton-primario boton-bloque boton-modal">
            Crear cuenta
          </button>

          <p className="texto-legal-modal">
            Al crear una cuenta aceptas los Términos y condiciones y la Política de privacidad de La Sobremesa.
          </p>
        </form>
    )
}

export {CrearCuenta}
