// RESUMEN: el paso 1 "Datos" del checkout (Figma "7. Checkout: Datos" y "Datos · Error de validación").
// Pide nombre completo, email y teléfono. Solo se usa con sesión iniciada: la API no acepta compras
// sin cuenta, así que en dic 2026 se quitaron el aviso "Estás comprando como invitado" y la casilla
// "Crear una cuenta con estos datos (opcional)".
// Lo escrito se guarda en el borrador del checkout, así no se pierde al avanzar, volver o recargar.
import { useState } from "react"
import { CampoTexto } from "../cuenta/campos_modal"
import { validarDatosContacto } from "../../datos/checkout"
import type { BorradorCheckout } from "../../datos/checkout"
import "../estilos/estilos.css"
import "./checkout.css"

type FormularioDatosProps = {
    datos: BorradorCheckout                          // lo que ya escribió (o lo que sacamos de su cuenta)
    onCambiarDatos: (datos: BorradorCheckout) => void  // guarda cada cambio en el borrador
    onContinuar: () => void                          // pasa al paso 2 (Entrega)
}

function FormularioDatos({ datos, onCambiarDatos, onContinuar }: FormularioDatosProps) {
    // false = todavía no aprieta "Continuar". Mientras sea false NO mostramos errores
    // (sería molesto ver "Ingresa tu nombre completo" antes de escribir nada).
    const [intentoContinuar, setIntentoContinuar] = useState(false)

    // Los errores se calculan cada vez que se dibuja: así, después del primer intento,
    // el mensaje rojo desaparece apenas el dato queda bien escrito.
    const errores = intentoContinuar ? validarDatosContacto(datos.nombre, datos.email, datos.telefono) : {}

    // Se llama al apretar "Continuar con la compra".
    function continuar(evento: React.FormEvent<HTMLFormElement>) {
        evento.preventDefault()  // evita que el navegador recargue la página
        setIntentoContinuar(true)

        const erroresAhora = validarDatosContacto(datos.nombre, datos.email, datos.telefono)
        // Object.keys(...) da la lista de campos con error. Si está vacía, todo está bien.
        const camposConError = Object.keys(erroresAhora)
        if (camposConError.length > 0) {
            // Llevamos el cursor al primer campo con error (ayuda a quien usa teclado o lector de pantalla).
            document.getElementById("checkout-" + camposConError[0])?.focus()
            return
        }
        onContinuar()
    }

    return (
      <div className="formulario-datos-checkout">
        <div className="titulo-paso-checkout">
          <h1>Tus datos</h1>
          <p>Revisa tus datos de contacto para avisarte del despacho.</p>
        </div>

        {/* noValidate apaga los globitos de error del navegador: los errores los mostramos nosotros */}
        <form className="campos-datos-checkout" onSubmit={continuar} noValidate>
          <h2>Datos de contacto</h2>

          {/* {...datos, nombre: valor} = una copia del borrador con el nombre cambiado */}
          <CampoTexto
            id="checkout-nombre"
            etiqueta="Nombre completo *"
            tipo="text"
            valor={datos.nombre}
            onCambiar={(valor) => onCambiarDatos({ ...datos, nombre: valor })}
            placeholder="Ej: Camila Rojas"
            autoComplete="name"
            error={errores.nombre}
          />
          <CampoTexto
            id="checkout-email"
            etiqueta="Email *"
            tipo="email"
            valor={datos.email}
            onCambiar={(valor) => onCambiarDatos({ ...datos, email: valor })}
            placeholder="email@ejemplo.com"
            autoComplete="email"
            error={errores.email}
          />
          <CampoTexto
            id="checkout-telefono"
            etiqueta="Teléfono *"
            tipo="tel"
            valor={datos.telefono}
            onCambiar={(valor) => onCambiarDatos({ ...datos, telefono: valor })}
            placeholder="+56 9 1234 5678"
            autoComplete="tel"
            error={errores.telefono}
          />

          <button type="submit" className="boton boton-primario boton-continuar-checkout">
            Continuar con la compra
          </button>
        </form>
      </div>
    )
}

export { FormularioDatos }
