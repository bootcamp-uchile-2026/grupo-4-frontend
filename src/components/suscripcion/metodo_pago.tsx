// RESUMEN: tarjeta "Método de pago" del paso Pago de la suscripción (Figma: "Método de pago").
// Desde dic 2026 usa las tarjetas guardadas en la cuenta (API GET /metodos-pago), igual que el checkout:
// - las guardadas ("Visa terminada en 4242 · Vence 08/28"); las vencidas se ven pero no se pueden elegir;
// - "Ingresar nueva tarjeta": abre número, vencimiento, CVV y nombre (la API pide el nombre).
// Este componente solo MUESTRA: lo elegido y lo escrito viven en la página (SuscripcionPago),
// que es la que guarda la tarjeta nueva en la cuenta y registra la suscripción.
// Los datos de la tarjeta nueva no se guardan en el navegador: viajan una sola vez a la pasarela simulada.
import { CampoTexto } from "../cuenta/campos_modal"
import { formatearNumeroTarjeta, formatearVencimiento, OPCION_NUEVA } from "../../datos/pago"
import type { DatosTarjeta, ErroresTarjeta } from "../../datos/pago"
import { textoTarjeta } from "../../datos/compra_api"
import type { MetodoPagoApi } from "../../datos/compra_api"
import iconoTarjeta from "../../assets/suscripcion/tarjeta-credito.svg"
import iconoInfo from "../../assets/suscripcion/info.svg"
import "../estilos/estilos.css"
import "./suscripcion.css"

type MetodoPagoProps = {
    tarjetas: MetodoPagoApi[]          // las guardadas en la cuenta
    cargando: boolean                  // true = todavía llegan de la API
    elegido: string                    // "guardada-7", "nueva" o "" (ninguna)
    onElegir: (valor: string) => void
    tarjeta: DatosTarjeta              // lo escrito en "Ingresar nueva tarjeta"
    onCambiarTarjeta: (tarjeta: DatosTarjeta) => void
    errores: ErroresTarjeta            // errores de la tarjeta nueva ({} = sin errores)
}

// "Vence 08/28". padStart(2, "0") pone un 0 adelante: 8 → "08". % 100 deja los 2 últimos números del año.
function textoVencimiento(metodo: MetodoPagoApi) {
    return "Vence " + String(metodo.mesExpiracion).padStart(2, "0") + "/" + String(metodo.anioExpiracion % 100).padStart(2, "0")
}

function MetodoPago({ tarjetas, cargando, elegido, onElegir, tarjeta, onCambiarTarjeta, errores }: MetodoPagoProps) {
    return (
        <section className="tarjeta-base tarjeta-paso">
            <div className="encabezado-tarjeta-paso">
                <h2>Método de pago</h2>
                <p>Elige una tarjeta guardada o ingresa una nueva.</p>
            </div>

            {cargando && <p className="opcion-detalle">Cargando tus tarjetas...</p>}

            <div className="opciones-lista" role="radiogroup" aria-label="Método de pago">
                {tarjetas.map((metodo) => {
                    const valor = "guardada-" + metodo.id
                    return (
                        <label key={metodo.id} className={elegido === valor ? "opcion-fila opcion-elegida" : "opcion-fila"}>
                            {/* Las tarjetas vencidas no se pueden elegir (disabled) */}
                            <input
                                type="radio"
                                name="metodo-pago"
                                className="radio"
                                checked={elegido === valor}
                                disabled={metodo.vencida}
                                onChange={() => onElegir(valor)}
                            />
                            <span>
                                <span className="opcion-titulo">{textoTarjeta(metodo)}</span>
                                <span className="opcion-detalle">{metodo.vencida ? "Vencida" : textoVencimiento(metodo)}</span>
                            </span>
                            <img src={iconoTarjeta} alt="" width={24} height={24} className="opcion-icono" />
                        </label>
                    )
                })}

                <label className={elegido === OPCION_NUEVA ? "opcion-fila opcion-elegida" : "opcion-fila"}>
                    <input type="radio" name="metodo-pago" className="radio" checked={elegido === OPCION_NUEVA} onChange={() => onElegir(OPCION_NUEVA)} />
                    <span className="opcion-titulo">Ingresar nueva tarjeta</span>
                </label>
            </div>

            {/* El formulario solo aparece si eligió "Ingresar nueva tarjeta".
                OJO: este estado no está dibujado en el Figma. */}
            {elegido === OPCION_NUEVA && (
                <div className="tarjeta-nueva">
                    <div className="tarjeta-nueva-numero">
                        <CampoTexto
                            id="tarjeta-numero"
                            etiqueta="Número de tarjeta"
                            tipo="text"
                            valor={tarjeta.numero}
                            onCambiar={(valor) => onCambiarTarjeta({ ...tarjeta, numero: formatearNumeroTarjeta(valor) })}
                            placeholder="1234 5678 9012 3456"
                            autoComplete="cc-number"
                            error={errores.numero}
                        />
                    </div>
                    <CampoTexto
                        id="tarjeta-vencimiento"
                        etiqueta="Vencimiento"
                        tipo="text"
                        valor={tarjeta.vencimiento}
                        onCambiar={(valor) => onCambiarTarjeta({ ...tarjeta, vencimiento: formatearVencimiento(valor) })}
                        placeholder="MM / AA"
                        autoComplete="cc-exp"
                        error={errores.vencimiento}
                    />
                    <CampoTexto
                        id="tarjeta-cvv"
                        etiqueta="CVV"
                        tipo="text"
                        valor={tarjeta.cvv}
                        // replace(/\D/g, "") borra lo que no sea número; slice(0, 4) deja máximo 4
                        onCambiar={(valor) => onCambiarTarjeta({ ...tarjeta, cvv: valor.replace(/\D/g, "").slice(0, 4) })}
                        placeholder="123"
                        autoComplete="cc-csc"
                        error={errores.cvv}
                    />
                    <div className="tarjeta-nueva-numero">
                        <CampoTexto
                            id="tarjeta-nombre"
                            etiqueta="Nombre en la tarjeta"
                            tipo="text"
                            valor={tarjeta.nombre}
                            onCambiar={(valor) => onCambiarTarjeta({ ...tarjeta, nombre: valor })}
                            placeholder="Como aparece en la tarjeta"
                            autoComplete="cc-name"
                            error={errores.nombre}
                        />
                    </div>
                </div>
            )}

            <p className="nota-simple">
                <img src={iconoInfo} alt="" width={20} height={20} />
                Pago simulado: la tarjeta nueva queda guardada en tu cuenta solo con su marca y sus últimos 4 números.
            </p>
        </section>
    )
}

export {MetodoPago}
