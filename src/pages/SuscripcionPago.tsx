// RESUMEN: paso 3 de 3 de la suscripción (/suscripcion/pago).
// Muestra el resumen de todo lo elegido, el cobro mensual y el método de pago (SIMULADO).
// Al pagar: guarda la suscripción en App y lleva a la confirmación.
// Una tarjeta nueva terminada en 0002 simula un pago rechazado (Figma "S4. Suscripción: Pago rechazado"),
// igual que en el checkout: se muestra el aviso "No pudimos procesar tu pago" y no se suscribe.

import { useEffect, useState } from "react"
import { Navigate, useNavigate } from "react-router"
import { PasosSuscripcion } from "../components/suscripcion/pasos_suscripcion"
import { EncabezadoPaso } from "../components/suscripcion/encabezado_paso"
import { MetodoPago } from "../components/suscripcion/metodo_pago"
import { BotonesPaso } from "../components/suscripcion/botones_paso"
import { AvisoPagoRechazado, ID_AVISO_PAGO_RECHAZADO } from "../components/checkout/aviso_pago_rechazado"
import { formatoPrecio } from "../components/carrito/formato_precio"
import { Footer } from "../components/footer/footer"
import "../components/suscripcion/suscripcion.css"
import { detalleBeneficio, estilos, textoEntrega } from "../datos/suscripcion"
import type { BorradorSuscripcion, Suscripcion } from "../datos/suscripcion"
import { fechaDentroDe, fechaLarga, primeraEntrega } from "../datos/fechas"
import type { Usuario } from "../datos/usuario"

type PagoProps = {
    usuario: Usuario | null
    borrador: BorradorSuscripcion
    onSuscribirse: (suscripcion: Suscripcion) => void
}

function SuscripcionPago({ usuario, borrador, onSuscribirse }: PagoProps) {
    const navigate = useNavigate()
    // La tarjeta elegida ("" = todavía no elige o le faltan datos).
    // No va en el borrador a propósito: los datos de pago no se guardan en el navegador.
    const [tarjeta, setTarjeta] = useState("")
    // true = se ve el aviso "No pudimos procesar tu pago".
    const [rechazado, setRechazado] = useState(false)

    useEffect(() => {
        window.scrollTo(0, 0)
    }, [])

    // PROTECCIÓN: sin plan o sin sesión → a los planes. Sin estilo → al paso 1. Sin dirección → al paso 2.
    if (!borrador.plan || !usuario) {
        return <Navigate to="/suscripcion" replace />
    }
    if (borrador.estilo === null) {
        return <Navigate to="/suscripcion/personaliza" replace />
    }
    if (borrador.direccion === "") {
        return <Navigate to="/suscripcion/entregas" replace />
    }
    const plan = borrador.plan
    const estilo = borrador.estilo

    // Buscamos los textos del estilo elegido (ej: "Indoor" y "En casa") en la lista de estilos.
    let nombreEstilo = ""
    for (const opcion of estilos) {
        if (opcion.id === estilo) {
            nombreEstilo = opcion.antetitulo + " — " + opcion.titulo
        }
    }

    // Las entregas en texto, en orden y separadas por " y ". Ej: "Primer viernes de cada mes y Tercer viernes de cada mes".
    // Ordenamos una COPIA ([...lista]) para no cambiar el borrador. (a, b) => a - b ordena números de menor a mayor.
    const entregasOrdenadas = [...borrador.entregas].sort((a, b) => a - b)
    const textoEntregas = entregasOrdenadas.map((numero) => textoEntrega(numero)).join(" y ")

    // El primer cobro es hoy (simulado); el próximo, en 30 días.
    const proximoCobro = fechaLarga(fechaDentroDe(30), false)

    function pagar() {
        // SIMULACIÓN: la tarjeta terminada en 0002 sale rechazada por el "banco" (como en el checkout).
        // endsWith revisa con qué termina un texto. Ej: "Tarjeta terminada en 0002" termina en "0002".
        if (tarjeta.endsWith("0002")) {
            setRechazado(true)
            // Esperamos un instante a que se dibuje el aviso y bajamos la pantalla hasta él.
            setTimeout(() => {
                document.getElementById(ID_AVISO_PAGO_RECHAZADO)?.scrollIntoView({ behavior: "smooth", block: "center" })
            }, 0)
            return
        }

        // Armamos la suscripción con todo lo que eligió en los 3 pasos.
        const nuevaSuscripcion: Suscripcion = {
            plan: plan,
            estado: "activa",      // recién pagada: parte activa
            pausadaHasta: "",
            estilo: estilo,
            regalos: borrador.regalos,
            entregas: borrador.entregas,
            direccion: borrador.direccion,
            tarjeta: tarjeta,
            proximaCaja: fechaLarga(primeraEntrega(borrador.entregas), true),
            proximoCobro: proximoCobro,
        }
        onSuscribirse(nuevaSuscripcion)      // App la guarda
        // OJO: el borrador NO se vacía aquí. Si lo vaciáramos, esta página se volvería a dibujar
        // sin plan ANTES de cambiar de página, y la "PROTECCIÓN" de arriba nos mandaría a /suscripcion.
        // Lo vacía la página de confirmación, apenas se abre.
        navigate("/suscripcion/confirmacion")
    }

    // "Reintentar pago": cerramos el aviso y llevamos el cursor al número de tarjeta para revisarlo.
    function reintentar() {
        setRechazado(false)
        document.getElementById("tarjeta-numero")?.focus()
    }

    return (
        <>
        <main className="contenedor flujo-suscripcion flujo-suscripcion-ancho">
            <PasosSuscripcion pasoActual={3}></PasosSuscripcion>
            <EncabezadoPaso
                paso={3}
                titulo="Pago"
                descripcion="Revisa tu configuración y simula el pago para activar la suscripción."
            ></EncabezadoPaso>

            {rechazado && (
                <AvisoPagoRechazado
                    texto="Tu banco rechazó el primer cobro de la suscripción. Revisa los datos de tu tarjeta o elige otro método de pago. No se realizó ningún cobro."
                    onReintentar={reintentar}
                    onCerrar={() => setRechazado(false)}
                ></AvisoPagoRechazado>
            )}

            <div className="pago-columnas">
                <div className="pago-principal">
                    {/* Resumen de todo lo elegido (Figma: "Resumen de la suscripción") */}
                    <section className="tarjeta-base tarjeta-paso">
                        <h2 className="titulo-tarjeta-paso">Resumen de la suscripción</h2>
                        <dl className="datos-grilla datos-grilla-2">
                            <div className="dato">
                                <dt>Plan seleccionado</dt>
                                <dd>
                                    {plan.nombre}
                                    <span className="dato-detalle">{plan.productosMes} productos al mes</span>
                                </dd>
                            </div>
                            <div className="dato">
                                <dt>Kit de bienvenida</dt>
                                <dd>
                                    {nombreEstilo}
                                    {/* join(", ") une los nombres de la lista con comas */}
                                    <span className="dato-detalle">{plan.nombreKit}: {borrador.regalos.join(", ")}</span>
                                </dd>
                            </div>
                            <div className="dato">
                                <dt>Entregas</dt>
                                <dd>{textoEntregas}</dd>
                            </div>
                            <div className="dato">
                                <dt>Dirección de despacho</dt>
                                <dd>{borrador.direccion}</dd>
                            </div>
                            {plan.beneficioExclusivo !== "" && (
                                <div className="dato">
                                    <dt>Beneficio exclusivo</dt>
                                    <dd>
                                        {plan.beneficioExclusivo}
                                        <span className="dato-detalle">{detalleBeneficio}</span>
                                    </dd>
                                </div>
                            )}
                        </dl>
                    </section>

                    <MetodoPago onCambiar={setTarjeta}></MetodoPago>
                </div>

                {/* Columna derecha: lo que se cobrará cada mes (Figma: "Cobro recurrente") */}
                <aside className="tarjeta-base tarjeta-paso cobro-recurrente">
                    <h2 className="titulo-tarjeta-paso">Cobro recurrente</h2>
                    <div className="fila-cobro">
                        <span>{plan.nombre}</span>
                        <strong>{formatoPrecio(plan.precio)}</strong>
                    </div>
                    <div className="fila-cobro">
                        <span>Despacho</span>
                        <strong>Incluido</strong>
                    </div>
                    <hr className="divisor" />
                    <div className="fila-cobro fila-cobro-total">
                        <span>Total mensual</span>
                        <strong>{formatoPrecio(plan.precio)}</strong>
                    </div>
                    <hr className="divisor" />
                    <div className="dato">
                        <span className="dato-etiqueta">Próxima fecha de cobro</span>
                        <strong>{proximoCobro}</strong>
                    </div>
                    <p className="dato-detalle">El cobro se repetirá mensualmente. Puedes pausar o cancelar tu suscripción cuando quieras.</p>
                </aside>
            </div>

            <BotonesPaso
                volverA="/suscripcion/entregas"
                textoContinuar="Pagar y suscribirme"
                puedeContinuar={tarjeta !== ""}
                onContinuar={pagar}
            ></BotonesPaso>
        </main>
        <Footer></Footer>
        </>
    )
}

export {SuscripcionPago}
