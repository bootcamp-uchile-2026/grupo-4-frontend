// RESUMEN: el paso 3 "Pago" del checkout (Figma "Selección método de pago", "Método de pago seleccionado",
// su "Error de validación" y "Pago rechazado").
// Se elige uno de 4 métodos. Con "Tarjeta de crédito o débito" se abren los datos de la tarjeta:
// número (con la marca detectada), vencimiento, CVV y nombre. El botón "Pagar $..." queda gris
// hasta elegir un método. El pago es una SIMULACIÓN: espera un momento y se aprueba, salvo la
// tarjeta terminada en 0002, que muestra el aviso "No pudimos procesar tu pago".
// Los datos de la tarjeta viven solo en esta pantalla: NO se guardan en el navegador ni se envían.
import { useState } from "react"
import { CampoTexto } from "../cuenta/campos_modal"
import { formatoPrecio } from "../carrito/formato_precio"
import {
    METODOS_PAGO, MARCAS, buscarMetodoPago, detectarMarca, formatearNumeroTarjeta,
    formatearVencimiento, tarjetaVacia, validarTarjeta, pagoRechazado,
} from "../../datos/pago"
import type { DatosTarjeta } from "../../datos/pago"
import iconoTarjeta from "../../assets/iconos/pago-tarjeta.svg"
import iconoCandado from "../../assets/iconos/pago-candado.svg"
import iconoAlerta from "../../assets/iconos/pago-rechazado.svg"
import iconoCerrar from "../../assets/iconos/cerrar-aviso.svg"
import "../estilos/estilos.css"
import "./checkout.css"

type FormularioPagoProps = {
    total: number                                   // lo que se va a pagar (productos + envío)
    onPagoAprobado: (metodoPago: string) => void    // ej: "Visa terminada en 4242" o "Mercado Pago"
}

// Cuánto "demora el banco" en la simulación (en milisegundos: 1500 = 1,5 segundos).
const DEMORA_PAGO = 1500

function FormularioPago({ total, onPagoAprobado }: FormularioPagoProps) {
    const [metodo, setMetodo] = useState("")                         // "" = no ha elegido
    const [tarjeta, setTarjeta] = useState<DatosTarjeta>(tarjetaVacia)
    const [intentoPagar, setIntentoPagar] = useState(false)          // para no mostrar errores antes de tiempo
    const [procesando, setProcesando] = useState(false)              // true = esperando al "banco"
    const [rechazado, setRechazado] = useState(false)                // true = se ve el aviso de pago rechazado

    const esTarjeta = metodo === "tarjeta"
    const errores = intentoPagar && esTarjeta ? validarTarjeta(tarjeta) : {}
    const marca = detectarMarca(tarjeta.numero)

    // Se llama al apretar "Pagar $...".
    function pagar(evento: React.FormEvent<HTMLFormElement>) {
        evento.preventDefault()  // evita que el navegador recargue la página
        const metodoElegido = buscarMetodoPago(metodo)
        if (!metodoElegido) {
            return
        }

        // Con tarjeta, primero revisamos los datos.
        let textoMetodo = metodoElegido.nombre
        if (esTarjeta) {
            setIntentoPagar(true)
            const erroresAhora = validarTarjeta(tarjeta)
            const camposConError = Object.keys(erroresAhora)
            if (camposConError.length > 0) {
                document.getElementById("pago-" + camposConError[0])?.focus()
                return
            }
            // slice(-4) = los últimos 4 números. Ej: "Visa terminada en 4242"
            textoMetodo = marca + " terminada en " + tarjeta.numero.slice(-4)
        }

        // SIMULACIÓN: setTimeout espera DEMORA_PAGO milisegundos y después ejecuta la función.
        setRechazado(false)
        setProcesando(true)
        setTimeout(() => {
            setProcesando(false)
            if (esTarjeta && pagoRechazado(tarjeta)) {
                setRechazado(true)
                // Llevamos la pantalla hasta el aviso para que se vea.
                document.getElementById("aviso-pago-rechazado")?.scrollIntoView({ behavior: "smooth", block: "center" })
                return
            }
            onPagoAprobado(textoMetodo)
        }, DEMORA_PAGO)
    }

    // "Reintentar pago": cerramos el aviso y llevamos el cursor al número de tarjeta para revisarlo.
    function reintentar() {
        setRechazado(false)
        setMetodo("tarjeta")
        // Esperamos un instante a que se dibuje el campo antes de enfocarlo.
        setTimeout(() => document.getElementById("pago-numero")?.focus(), 0)
    }

    return (
      <form className="formulario-pago" onSubmit={pagar} noValidate>
        <div className="titulo-paso-checkout">
          <h1>Método de pago</h1>
        </div>

        {/* Aviso "Pago rechazado". role="alert" hace que el lector de pantalla lo lea apenas aparece. */}
        {rechazado && (
          <div id="aviso-pago-rechazado" className="aviso-pago-rechazado" role="alert">
            <img src={iconoAlerta} alt="" width="24" height="24" />
            <div className="aviso-pago-textos">
              <strong>No pudimos procesar tu pago</strong>
              <p>Tu banco rechazó la transacción. Revisa los datos de tu tarjeta o elige otro método de pago. No se realizó ningún cobro.</p>
            </div>
            <button type="button" className="boton boton-secundario boton-reintentar" onClick={reintentar}>
              Reintentar pago
            </button>
            <button type="button" className="cerrar-aviso-pago" aria-label="Cerrar aviso" onClick={() => setRechazado(false)}>
              <img src={iconoCerrar} alt="" width="20" height="20" />
            </button>
          </div>
        )}

        {/* Los 4 métodos. <fieldset> agrupa los radios; <legend> lo nombra para el lector de pantalla. */}
        <fieldset className="metodos-pago">
          <legend className="sr-only">Elige cómo pagar</legend>
          {METODOS_PAGO.map((opcion) => (
            <div key={opcion.id} className="grupo-metodo-pago">
              <label className="opcion-metodo-pago">
                <input
                  type="radio"
                  name="metodo-pago"
                  className="radio-checkout"
                  checked={metodo === opcion.id}
                  onChange={() => setMetodo(opcion.id)}
                />
                <span className="opcion-metodo-texto">{opcion.nombre}</span>
                {opcion.conIcono && <img src={iconoTarjeta} alt="" width="24" height="24" />}
              </label>

              {/* Los datos de la tarjeta aparecen justo debajo de su opción, solo si está elegida */}
              {opcion.id === "tarjeta" && esTarjeta && (
                <div className="datos-tarjeta">
                  {/* Las marcas: la que detectamos se marca en verde */}
                  <ul className="marcas-tarjeta" aria-label="Tarjetas aceptadas">
                    {MARCAS.map((nombreMarca) => (
                      <li key={nombreMarca} className={nombreMarca === marca ? "marca-tarjeta marca-detectada" : "marca-tarjeta"}>
                        {nombreMarca}
                      </li>
                    ))}
                  </ul>

                  <CampoTexto
                    id="pago-numero"
                    etiqueta="Número de tarjeta *"
                    tipo="text"
                    valor={tarjeta.numero}
                    onCambiar={(valor) => setTarjeta({ ...tarjeta, numero: formatearNumeroTarjeta(valor) })}
                    placeholder="0000 0000 0000 0000"
                    autoComplete="cc-number"
                    error={errores.numero}
                    iconoError={false}
                  />
                  <p className="nota-marca">
                    {marca === "" ? "Detectamos la marca de tu tarjeta automáticamente." : "Tarjeta " + marca + "."}
                  </p>

                  <div className="fila-vencimiento-cvv">
                    <CampoTexto
                      id="pago-vencimiento"
                      etiqueta="Vencimiento *"
                      tipo="text"
                      valor={tarjeta.vencimiento}
                      onCambiar={(valor) => setTarjeta({ ...tarjeta, vencimiento: formatearVencimiento(valor) })}
                      placeholder="MM / AA"
                      autoComplete="cc-exp"
                      error={errores.vencimiento}
                      iconoError={false}
                    />
                    <CampoTexto
                      id="pago-cvv"
                      etiqueta="CVV *"
                      tipo="text"
                      valor={tarjeta.cvv}
                      onCambiar={(valor) => setTarjeta({ ...tarjeta, cvv: valor.replace(/\D/g, "").slice(0, 4) })}
                      placeholder="000"
                      autoComplete="cc-csc"
                      error={errores.cvv}
                      iconoError={false}
                    />
                  </div>

                  <CampoTexto
                    id="pago-nombre"
                    etiqueta="Nombre en la tarjeta *"
                    tipo="text"
                    valor={tarjeta.nombre}
                    onCambiar={(valor) => setTarjeta({ ...tarjeta, nombre: valor })}
                    placeholder="Como aparece en la tarjeta"
                    autoComplete="cc-name"
                    error={errores.nombre}
                    iconoError={false}
                  />
                </div>
              )}
            </div>
          ))}
        </fieldset>

        <p className="pago-seguro">
          <img src={iconoCandado} alt="" width="16" height="16" />
          Pago seguro: tus datos viajan cifrados.
        </p>

        <button
          type="submit"
          className="boton boton-primario boton-continuar-checkout"
          disabled={metodo === "" || procesando}
        >
          {procesando ? "Procesando pago…" : "Pagar " + formatoPrecio(total)}
        </button>
      </form>
    )
}

export { FormularioPago }
