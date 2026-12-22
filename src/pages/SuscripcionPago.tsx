// RESUMEN: paso 3 de 3 de la suscripción (/suscripcion/pago).
// Muestra el resumen de todo lo elegido, el cobro mensual y el método de pago.
// Desde dic 2026 la suscripción se guarda en la API:
// - las tarjetas son las guardadas en la cuenta (GET /metodos-pago) o una nueva, que primero se guarda
//   en la cuenta (POST /tarjetas + POST /metodos-pago, igual que en el checkout);
// - "Pagar y suscribirme" registra la suscripción (POST /usuarios/me/suscripcion). Si ya tenía una,
//   el botón dice "Cambiar mi plan" y la cambia (PATCH) con el plan y las preferencias nuevas.
// OJO: la API NO cobra al suscribirse (solo registra la suscripción y calcula el próximo cobro),
// por eso aquí ya no aparece el aviso de "Pago rechazado": solo fallaría una tarjeta nueva inválida.
// Si algo falla, el mensaje se ve arriba de los botones.

import { useEffect, useState } from "react"
import { Navigate, useNavigate } from "react-router"
import { PasosSuscripcion } from "../components/suscripcion/pasos_suscripcion"
import { EncabezadoPaso } from "../components/suscripcion/encabezado_paso"
import { MetodoPago } from "../components/suscripcion/metodo_pago"
import { BotonesPaso } from "../components/suscripcion/botones_paso"
import { formatoPrecio } from "../components/carrito/formato_precio"
import { Footer } from "../components/footer/footer"
import "../components/suscripcion/suscripcion.css"
import { detalleBeneficio, estilos, textoEntrega } from "../datos/suscripcion"
import type { BorradorSuscripcion, Suscripcion } from "../datos/suscripcion"
import { contratarSuscripcion, editarSuscripcion } from "../datos/suscripcion_api"
import type { DatosSuscripcion } from "../datos/suscripcion_api"
import { agregarTarjeta, pedirMetodosPago } from "../datos/compra_api"
import type { MetodoPagoApi } from "../datos/compra_api"
import { OPCION_NUEVA, tarjetaVacia, validarTarjeta } from "../datos/pago"
import type { DatosTarjeta } from "../datos/pago"
import { direccionCompleta } from "../datos/checkout"
import type { DireccionGuardada } from "../datos/direcciones"
import { fechaDentroDe, fechaDesdeApi, fechaLarga } from "../datos/fechas"
import type { Usuario } from "../datos/usuario"

type PagoProps = {
    usuario: Usuario | null
    borrador: BorradorSuscripcion
    suscripcion: Suscripcion | null           // la que ya tiene (null = es su primera suscripción)
    direcciones: DireccionGuardada[]          // para escribir la dirección elegida
    onSuscribirse: (suscripcion: Suscripcion) => void
}

// Las tarjetas que trajo la API, con el token de la sesión que las pidió.
type TarjetasCargadas = {
    token: string
    lista: MetodoPagoApi[]
}

function SuscripcionPago({ usuario, borrador, suscripcion, direcciones, onSuscribirse }: PagoProps) {
    const navigate = useNavigate()
    const token = usuario ? usuario.token : ""

    const [cargadas, setCargadas] = useState<TarjetasCargadas>({ token: "", lista: [] })
    const [metodo, setMetodo] = useState("")                         // "" = todavía no elige
    // Los datos de la tarjeta nueva. No van en el borrador a propósito: no se guardan en el navegador.
    const [tarjeta, setTarjeta] = useState<DatosTarjeta>(tarjetaVacia)
    const [intento, setIntento] = useState(false)                    // para no mostrar errores antes de tiempo
    const [procesando, setProcesando] = useState(false)              // true = esperando a la API
    const [errorApi, setErrorApi] = useState("")                     // "" = sin error

    useEffect(() => {
        window.scrollTo(0, 0)
    }, [])

    // Pedimos las tarjetas guardadas en la cuenta.
    useEffect(() => {
        if (token === "") {
            return
        }
        let vigente = true   // pasa a false si la página se cierra antes de que responda la API
        async function cargarTarjetas() {
            try {
                const lista = await pedirMetodosPago(token)
                if (vigente) {
                    setCargadas({ token: token, lista: lista })
                }
            } catch (error) {
                console.error("Error al cargar las tarjetas:", error)
                // Sin tarjetas guardadas igual puede ingresar una nueva.
                if (vigente) {
                    setCargadas({ token: token, lista: [] })
                }
            }
        }
        cargarTarjetas()
        return () => { vigente = false }
    }, [token])

    // PROTECCIÓN: sin plan, sin sesión o con un plan que la API no tiene → a los planes.
    // Sin estilo → al paso 1. Sin dirección → al paso 2.
    if (!borrador.plan || !usuario || borrador.plan.idApi === 0) {
        return <Navigate to="/suscripcion" replace />
    }
    if (borrador.estilo === null) {
        return <Navigate to="/suscripcion/personaliza" replace />
    }
    if (borrador.direccionId === 0) {
        return <Navigate to="/suscripcion/entregas" replace />
    }
    const plan = borrador.plan
    const estilo = borrador.estilo

    const cargandoTarjetas = cargadas.token !== token
    const tarjetas = cargandoTarjetas ? [] : cargadas.lista

    // Si todavía no elige, proponemos la tarjeta predeterminada (si no está vencida).
    let elegido = metodo
    if (elegido === "") {
        for (const guardada of tarjetas) {
            if (guardada.esPredeterminado && !guardada.vencida) {
                elegido = "guardada-" + guardada.id
            }
        }
    }
    const esNueva = elegido === OPCION_NUEVA
    const errores = intento && esNueva ? validarTarjeta(tarjeta) : {}

    // Buscamos los textos del estilo elegido (ej: "Indoor" y "En casa") en la lista de estilos.
    let nombreEstilo = ""
    for (const opcion of estilos) {
        if (opcion.id === estilo) {
            nombreEstilo = opcion.antetitulo + " — " + opcion.titulo
        }
    }

    // La dirección elegida, en texto ("" mientras llegan las direcciones).
    let textoDireccion = ""
    for (const direccion of direcciones) {
        if (direccion.id === borrador.direccionId) {
            textoDireccion = direccionCompleta(direccion)
        }
    }

    // Las entregas en texto, en orden y separadas por " y ". Ej: "Día 5 de cada mes y Día 20 de cada mes".
    // Ordenamos una COPIA ([...lista]) para no cambiar el borrador. (a, b) => a - b ordena números de menor a mayor.
    const entregasOrdenadas = [...borrador.entregas].sort((a, b) => a - b)
    const textoEntregas = entregasOrdenadas.map((dia) => textoEntrega(dia)).join(" y ")

    // Próximo cobro: si ya tiene suscripción, el que calculó la API; si es nueva, en 30 días (estimado).
    let proximoCobro = fechaLarga(fechaDentroDe(30), false)
    if (suscripcion && suscripcion.proximoCobro !== "") {
        proximoCobro = fechaLarga(fechaDesdeApi(suscripcion.proximoCobro), false)
    }

    async function pagar() {
        if (elegido === "" || procesando) {
            return
        }
        // Con tarjeta nueva, primero revisamos los datos.
        if (esNueva) {
            setIntento(true)
            const camposConError = Object.keys(validarTarjeta(tarjeta))
            if (camposConError.length > 0) {
                document.getElementById("tarjeta-" + camposConError[0])?.focus()
                return
            }
        }

        setErrorApi("")
        setProcesando(true)
        try {
            // 1) El id de la tarjeta: la guardada ("guardada-12" → 12) o la nueva, que guardamos en la cuenta.
            let metodoPagoId = 0
            if (esNueva) {
                const nueva = await agregarTarjeta(token, tarjeta)
                metodoPagoId = nueva.id
                // La sumamos a la lista y la dejamos elegida (si algo falla después, no se guarda dos veces).
                setCargadas({ token: token, lista: [...tarjetas, nueva] })
                setMetodo("guardada-" + nueva.id)
                setTarjeta(tarjetaVacia)
                setIntento(false)
            } else {
                metodoPagoId = Number(elegido.replace("guardada-", ""))
            }

            // 2) Registramos (o cambiamos) la suscripción con todo lo elegido.
            const datos: DatosSuscripcion = {
                planId: plan.idApi,
                direccionId: borrador.direccionId,
                metodoPagoId: metodoPagoId,
                estiloKit: estilo,
                regalos: borrador.regalos,
                diasEntrega: entregasOrdenadas,
            }
            let guardada: Suscripcion
            if (suscripcion) {
                guardada = await editarSuscripcion(token, datos)
            } else {
                guardada = await contratarSuscripcion(token, datos)
            }
            onSuscribirse(guardada)      // App la guarda
            // OJO: el borrador NO se vacía aquí. Si lo vaciáramos, esta página se volvería a dibujar
            // sin plan ANTES de cambiar de página, y la "PROTECCIÓN" de arriba nos mandaría a /suscripcion.
            // Lo vacía la página de confirmación, apenas se abre.
            navigate("/suscripcion/confirmacion")
        } catch (error) {
            console.error("Error al suscribirse:", error)
            setErrorApi(error instanceof Error ? error.message : "No pudimos guardar tu suscripción. Inténtalo de nuevo.")
            setProcesando(false)
        }
    }

    // Texto del botón: nueva suscripción o cambio de plan, y mientras espera a la API.
    let textoBoton = suscripcion ? "Cambiar mi plan" : "Pagar y suscribirme"
    if (procesando) {
        textoBoton = "Guardando…"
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
                                <dd>{textoDireccion}</dd>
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

                    <MetodoPago
                        tarjetas={tarjetas}
                        cargando={cargandoTarjetas}
                        elegido={elegido}
                        onElegir={setMetodo}
                        tarjeta={tarjeta}
                        onCambiarTarjeta={setTarjeta}
                        errores={errores}
                    ></MetodoPago>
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

            {/* role="alert": el lector de pantalla lee el error apenas aparece */}
            {errorApi !== "" && <p className="error-suscripcion" role="alert">{errorApi}</p>}

            <BotonesPaso
                volverA="/suscripcion/entregas"
                textoContinuar={textoBoton}
                puedeContinuar={elegido !== "" && !procesando}
                onContinuar={pagar}
            ></BotonesPaso>
        </main>
        <Footer></Footer>
        </>
    )
}

export {SuscripcionPago}
