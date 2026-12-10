// RESUMEN: el paso 1 "Datos" del checkout (Figma "7. Checkout: Datos" y "Datos · Error de validación").
// Pide nombre completo, email y teléfono. Sin sesión muestra el aviso "Estás comprando como invitado"
// (con el link "Iniciar sesión") y la casilla "Crear una cuenta con estos datos (opcional)".
// Lo escrito se guarda en el borrador del checkout, así no se pierde al avanzar, volver o recargar.
import { useState } from "react"
import { CampoTexto } from "../cuenta/campos_modal"
import { validarDatosContacto } from "../../datos/checkout"
import type { BorradorCheckout } from "../../datos/checkout"
import type { Usuario } from "../../datos/usuario"
import iconoInvitado from "../../assets/iconos/usuario-invitado.svg"
import "../estilos/estilos.css"
import "./checkout.css"

type FormularioDatosProps = {
    usuario: Usuario | null                          // null = compra como invitado
    datos: BorradorCheckout                          // lo que ya escribió (o lo que sacamos de su cuenta)
    onCambiarDatos: (datos: BorradorCheckout) => void  // guarda cada cambio en el borrador
    onIniciarSesion: () => void                      // abre el modal "Iniciar sesión"
    onContinuar: () => void                          // pasa al paso 2 (Entrega)
}

function FormularioDatos({ usuario, datos, onCambiarDatos, onIniciarSesion, onContinuar }: FormularioDatosProps) {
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
        {/* Título: cambia si compra como invitado o con su cuenta */}
        <div className="titulo-paso-checkout">
          <h1>{usuario ? "Tus datos" : "Compra como invitado"}</h1>
          <p>{usuario ? "Revisa tus datos de contacto para avisarte del despacho." : "No necesitas crear una cuenta para comprar."}</p>
        </div>

        {/* Aviso verde: solo para el invitado */}
        {!usuario && (
          <div className="aviso-invitado">
            <img src={iconoInvitado} alt="" width="24" height="24" />
            <div className="aviso-invitado-textos">
              <strong>Estás comprando como invitado</strong>
              <p>Solo necesitamos tus datos de contacto para avisarte del despacho. Si quieres, puedes crear una cuenta al final de la compra.</p>
              <p className="aviso-invitado-sesion">
                ¿Ya tienes una cuenta?
                {/* Es un <button> (y no un link) porque abre un modal, no cambia de página */}
                <button type="button" className="enlace-iniciar-sesion" onClick={onIniciarSesion}>Iniciar sesión</button>
              </p>
            </div>
          </div>
        )}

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
            iconoError={false}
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
            iconoError={false}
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
            iconoError={false}
          />

          {/* Casilla opcional: solo para el invitado. La cuenta se le ofrece al final de la compra. */}
          {!usuario && (
            <label className="casilla-checkout">
              <input
                type="checkbox"
                checked={datos.crearCuenta}
                onChange={(evento) => onCambiarDatos({ ...datos, crearCuenta: evento.target.checked })}
              />
              Crear una cuenta con estos datos (opcional)
            </label>
          )}

          <button type="submit" className="boton boton-primario boton-continuar-checkout">
            Continuar con la compra
          </button>
        </form>
      </div>
    )
}

export { FormularioDatos }
