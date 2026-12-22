// RESUMEN: el paso 3 "Pago" del checkout (Figma "Selección método de pago", "Método de pago seleccionado",
// su "Error de validación" y "Pago rechazado").
// Desde dic 2026 el pago es con la API (pasarela simulada de backend), que solo acepta tarjetas:
// - Arriba, las tarjetas guardadas en la cuenta ("Visa terminada en 4242"); la predeterminada sale elegida.
//   Las vencidas se ven pero no se pueden elegir.
// - Abajo, "Nueva tarjeta de crédito o débito": abre número (con la marca detectada), vencimiento, CVV y nombre.
// Por eso ya no aparecen Webpay, Mercado Pago ni PayPal (están en el Figma, pero la API no los tiene).
// El botón "Pagar $..." queda gris hasta elegir una tarjeta y mientras no sepamos el total.
// La página hace el pago (onPagar). Si el banco lo rechaza, se ve el aviso "No pudimos procesar tu pago"
// y se borran los datos de la tarjeta nueva. Otros errores se muestran arriba del botón.
// Los datos de la tarjeta viven solo en esta pantalla: NO se guardan en el navegador.
// Se envían una sola vez a la pasarela de la API (POST /tarjetas), que los descarta y devuelve un token.
import { useState } from "react"
import { CampoTexto } from "../cuenta/campos_modal"
import { formatoPrecio } from "../carrito/formato_precio"
import {
    MARCAS, detectarMarca, formatearNumeroTarjeta, formatearVencimiento, tarjetaVacia, validarTarjeta,
} from "../../datos/pago"
import type { DatosTarjeta } from "../../datos/pago"
import { textoTarjeta, MENSAJE_PAGO_RECHAZADO } from "../../datos/compra_api"
import type { MetodoPagoApi } from "../../datos/compra_api"
import iconoTarjeta from "../../assets/iconos/pago-tarjeta.svg"
import iconoCandado from "../../assets/iconos/pago-candado.svg"
import { AvisoPagoRechazado, ID_AVISO_PAGO_RECHAZADO } from "./aviso_pago_rechazado"
import "../estilos/estilos.css"
import "./checkout.css"

type FormularioPagoProps = {
    total: number | null                     // lo que se va a pagar (null = todavía no lo sabemos)
    tarjetas: MetodoPagoApi[]                // las guardadas en la cuenta
    cargandoTarjetas: boolean
    puedePagar: boolean                      // false = la API avisó un problema (ej: sin stock)
    // Paga con la tarjeta guardada "metodoPagoId", o con la nueva si metodoPagoId es 0.
    // Si falla lanza un Error (MENSAJE_PAGO_RECHAZADO = el banco la rechazó).
    onPagar: (metodoPagoId: number, tarjetaNueva: DatosTarjeta) => Promise<void>
}

// El valor de la opción "Nueva tarjeta" (las guardadas usan "guardada-" + id).
const OPCION_NUEVA = "nueva"

function FormularioPago({ total, tarjetas, cargandoTarjetas, puedePagar, onPagar }: FormularioPagoProps) {
    const [metodo, setMetodo] = useState("")                         // "" = todavía no elige
    const [tarjeta, setTarjeta] = useState<DatosTarjeta>(tarjetaVacia)
    const [intentoPagar, setIntentoPagar] = useState(false)          // para no mostrar errores antes de tiempo
    const [procesando, setProcesando] = useState(false)              // true = esperando a la API
    const [rechazado, setRechazado] = useState(false)                // true = se ve el aviso de pago rechazado
    const [errorApi, setErrorApi] = useState("")                     // otro error de la API ("" = ninguno)

    // Si todavía no elige, proponemos la tarjeta predeterminada (si tiene una que no esté vencida).
    let elegido = metodo
    if (elegido === "") {
        for (const guardada of tarjetas) {
            if (guardada.esPredeterminado && !guardada.vencida) {
                elegido = "guardada-" + guardada.id
            }
        }
    }

    const esNueva = elegido === OPCION_NUEVA
    const errores = intentoPagar && esNueva ? validarTarjeta(tarjeta) : {}
    const marca = detectarMarca(tarjeta.numero)

    // Se llama al apretar "Pagar $...".
    async function pagar(evento: React.FormEvent<HTMLFormElement>) {
        evento.preventDefault()  // evita que el navegador recargue la página
        if (elegido === "") {
            return
        }

        // El id de la tarjeta guardada (0 = la nueva). "guardada-12" → 12.
        let metodoPagoId = 0
        if (esNueva) {
            // Con tarjeta nueva, primero revisamos los datos.
            setIntentoPagar(true)
            const erroresAhora = validarTarjeta(tarjeta)
            const camposConError = Object.keys(erroresAhora)
            if (camposConError.length > 0) {
                document.getElementById("pago-" + camposConError[0])?.focus()
                return
            }
        } else {
            metodoPagoId = Number(elegido.replace("guardada-", ""))
        }

        setRechazado(false)
        setErrorApi("")
        setProcesando(true)
        try {
            // Si sale bien, la página nos lleva a la confirmación.
            await onPagar(metodoPagoId, tarjeta)
        } catch (error) {
            console.error("Error al pagar:", error)
            const mensaje = error instanceof Error ? error.message : String(error)
            if (mensaje === MENSAJE_PAGO_RECHAZADO) {
                setRechazado(true)
                // Como en el Figma "Pago rechazado": se borran los datos de la tarjeta para escribirlos de nuevo.
                setTarjeta(tarjetaVacia)
                setIntentoPagar(false)
                document.getElementById(ID_AVISO_PAGO_RECHAZADO)?.scrollIntoView({ behavior: "smooth", block: "center" })
            } else {
                setErrorApi(mensaje)
            }
            setProcesando(false)
        }
    }

    // "Reintentar pago": cerramos el aviso y abrimos la tarjeta nueva para escribirla otra vez.
    function reintentar() {
        setRechazado(false)
        setMetodo(OPCION_NUEVA)
        // Esperamos un instante a que se dibuje el campo antes de enfocarlo.
        setTimeout(() => document.getElementById("pago-numero")?.focus(), 0)
    }

    // Texto del botón.
    let textoBoton = "Pagar"
    if (total !== null) {
        textoBoton = "Pagar " + formatoPrecio(total)
    }
    if (procesando) {
        textoBoton = "Procesando pago…"
    }

    return (
      <form className="formulario-pago" onSubmit={pagar} noValidate>
        <div className="titulo-paso-checkout">
          <h1>Método de pago</h1>
        </div>

        {/* Aviso "Pago rechazado" (componente compartido con la suscripción) */}
        {rechazado && (
          <AvisoPagoRechazado
            texto="Tu banco rechazó la transacción. Revisa los datos de tu tarjeta o elige otra. No se realizó ningún cobro."
            onReintentar={reintentar}
            onCerrar={() => setRechazado(false)}
          ></AvisoPagoRechazado>
        )}

        {/* <fieldset> agrupa los radios; <legend> lo nombra para el lector de pantalla. */}
        <fieldset className="metodos-pago">
          <legend className="sr-only">Elige con qué tarjeta pagar</legend>

          {cargandoTarjetas && <p className="nota-despacho">Cargando tus tarjetas...</p>}

          {/* Las tarjetas guardadas en la cuenta */}
          {tarjetas.map((guardada) => (
            <div key={guardada.id} className="grupo-metodo-pago">
              <label className={guardada.vencida ? "opcion-metodo-pago opcion-no-disponible" : "opcion-metodo-pago"}>
                <input
                  type="radio"
                  name="metodo-pago"
                  className="radio-checkout"
                  checked={elegido === "guardada-" + guardada.id}
                  disabled={guardada.vencida}
                  onChange={() => setMetodo("guardada-" + guardada.id)}
                />
                <span className="opcion-metodo-texto">
                  {textoTarjeta(guardada)}
                  {guardada.vencida && <span className="motivo-despacho">Vencida</span>}
                </span>
                <img src={iconoTarjeta} alt="" width="24" height="24" />
              </label>
            </div>
          ))}

          {/* Tarjeta nueva: sus datos aparecen justo debajo, solo si está elegida */}
          <div className="grupo-metodo-pago">
            <label className="opcion-metodo-pago">
              <input
                type="radio"
                name="metodo-pago"
                className="radio-checkout"
                checked={esNueva}
                onChange={() => setMetodo(OPCION_NUEVA)}
              />
              <span className="opcion-metodo-texto">
                {tarjetas.length > 0 ? "Otra tarjeta de crédito o débito" : "Tarjeta de crédito o débito"}
              </span>
              <img src={iconoTarjeta} alt="" width="24" height="24" />
            </label>

            {esNueva && (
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
                />
                <p className="nota-marca">La tarjeta queda guardada en tu cuenta (solo la marca y los últimos 4 números).</p>
              </div>
            )}
          </div>
        </fieldset>

        <p className="pago-seguro">
          <img src={iconoCandado} alt="" width="16" height="16" />
          Pago seguro: tus datos viajan cifrados.
        </p>

        {/* role="alert": el lector de pantalla lee el error apenas aparece */}
        {errorApi !== "" && <p className="mensaje-error-modal" role="alert">{errorApi}</p>}

        <button
          type="submit"
          className="boton boton-primario boton-continuar-checkout"
          disabled={elegido === "" || procesando || total === null || !puedePagar}
        >
          {textoBoton}
        </button>
      </form>
    )
}

export { FormularioPago }
