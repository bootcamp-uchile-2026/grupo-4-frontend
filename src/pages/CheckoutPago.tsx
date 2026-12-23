// RESUMEN: página /checkout/pago, paso 3 "Pago" del checkout (Figma Flujo 7: "Método de pago").
// Izquierda: indicador de pasos y el formulario de pago. Derecha: "Resumen del pedido" con el envío.
// Desde dic 2026 la compra es de verdad, con la API (y con sesión iniciada):
// 1) Al entrar pedimos el resumen (POST /checkout/resumen) con la dirección guardada y el despacho elegidos:
//    trae el total real, el descuento de la suscripción en el envío y los problemas (ej: falta stock).
//    Si hay problemas, los mostramos y no se puede pagar.
//    Junto con el resumen pedimos el carrito guardado en la cuenta (GET /carrito), porque la API cobra ESE carrito:
//    si no calza con el de la pantalla, decimos qué producto es (ej: "Merlot 3 años no está en el carrito de
//    tu cuenta, puede que ya no tenga stock") y dejamos un enlace para volver al carrito.
// 2) También pedimos las tarjetas guardadas en la cuenta (GET /metodos-pago).
// 3) Al pagar: si es una tarjeta nueva, primero se agrega a la cuenta (POST /tarjetas + POST /metodos-pago);
//    después se confirma la compra (POST /checkout). La API usa el carrito guardado en la cuenta.
//    Si el banco RECHAZA esa tarjeta nueva (402), la borramos de la cuenta (DELETE /metodos-pago/{id}):
//    la API la guarda antes de cobrar, y no queremos que aparezca como guardada una tarjeta que nunca pagó.
//    Con otros errores (ej: falta stock) la tarjeta sí sirve, así que se queda en la lista.
// 4) Si sale bien: App vacía el carrito, borramos la dirección y el despacho del borrador
//    y vamos a la Confirmación (/checkout/confirmacion/:id, que pide los datos a la API).
import { useEffect, useState } from "react"
import { Link, Navigate, useNavigate } from "react-router"

import { PasosCheckout } from "../components/checkout/pasos_checkout"
import { FormularioPago } from "../components/checkout/formulario_pago"
import { ResumenCompra } from "../components/carrito/resumen_compra"
import { Footer } from "../components/footer/footer"
import { validarDatosContacto, validarDireccion } from "../datos/checkout"
import type { BorradorCheckout } from "../datos/checkout"
import type { Producto } from "../datos/carrito"
import { mismaDireccion } from "../datos/direcciones"
import type { DireccionGuardada } from "../datos/direcciones"
import { pedirResumenCompra, pedirMetodosPago, agregarTarjeta, borrarTarjeta, confirmarCompra, MENSAJE_PAGO_RECHAZADO } from "../datos/compra_api"
import type { ResumenCompraApi, MetodoPagoApi } from "../datos/compra_api"
import { pedirCarrito } from "../datos/carrito_api"
import type { ItemCarritoApi } from "../datos/carrito_api"
import type { DatosTarjeta } from "../datos/pago"
import type { Usuario } from "../datos/usuario"

type CheckoutPagoProps = {
    productos: Producto[]
    usuario: Usuario | null
    direcciones: DireccionGuardada[]                        // las de la cuenta (la del paso 2 ya está guardada)
    cargandoDirecciones: boolean
    borrador: BorradorCheckout                              // los datos de los pasos 1 y 2
    onCambiarBorrador: (borrador: BorradorCheckout) => void
    onCompraFinalizada: () => void                          // App vacía el carrito
}

// El resumen que llegó, con la "clave" (dirección + despacho + carrito) con que se pidió.
type ResumenCargado = {
    clave: string
    resumen: ResumenCompraApi | null
    cuenta: ItemCarritoApi[]        // el carrito guardado en la cuenta (el que cobra la API)
    error: string
}

// Las tarjetas guardadas, con el token de la sesión que las pidió.
type TarjetasCargadas = {
    token: string
    lista: MetodoPagoApi[]
}

function CheckoutPago({ productos, usuario, direcciones, cargandoDirecciones, borrador, onCambiarBorrador, onCompraFinalizada }: CheckoutPagoProps) {
    const navegar = useNavigate()
    const [resumenCargado, setResumenCargado] = useState<ResumenCargado>({ clave: "", resumen: null, cuenta: [], error: "" })
    const [tarjetasCargadas, setTarjetasCargadas] = useState<TarjetasCargadas>({ token: "", lista: [] })
    // true = ya pagó. Al pagar se vacía el carrito y la página se vuelve a dibujar un instante
    // antes de ir a la Confirmación: sin esto, el "carrito vacío" de abajo nos mandaría al carrito.
    const [pagado, setPagado] = useState(false)

    const token = usuario ? usuario.token : ""

    // La dirección guardada que coincide con la del paso 2 (0 = no la encontramos).
    let direccionId = 0
    for (const direccion of direcciones) {
        if (mismaDireccion(direccion, borrador)) {
            direccionId = direccion.id
        }
    }
    // El despacho elegido en el paso 2 (su id en la API; 0 = ninguno).
    const metodoEntregaId = Number(borrador.despacho) || 0

    // Cuántas unidades hay en el carrito (para comparar con el carrito guardado en la cuenta).
    let unidades = 0
    for (const producto of productos) {
        unidades += producto.cantidad
    }

    // La clave del resumen: si cambia la dirección, el despacho o el carrito, pedimos uno nuevo.
    const clave = direccionId + "|" + metodoEntregaId + "|" + productos.map((producto) => producto.id + "x" + producto.cantidad).join(",")

    // Pedimos el resumen de la compra a la API.
    useEffect(() => {
        if (token === "" || direccionId === 0 || metodoEntregaId === 0) {
            return
        }
        let vigente = true
        async function cargarResumen() {
            try {
                const resumen = await pedirResumenCompra(token, direccionId, metodoEntregaId)
                const cuenta = await pedirCarrito(token)
                if (vigente) {
                    setResumenCargado({ clave: clave, resumen: resumen, cuenta: cuenta, error: "" })
                }
            } catch (error) {
                console.error("Error al pedir el resumen de la compra:", error)
                if (vigente) {
                    const mensaje = error instanceof Error ? error.message : "No pudimos calcular el total."
                    setResumenCargado({ clave: clave, resumen: null, cuenta: [], error: mensaje })
                }
            }
        }
        cargarResumen()
        return () => {
            vigente = false
        }
    }, [token, direccionId, metodoEntregaId, clave])

    // Pedimos las tarjetas guardadas (una vez por sesión).
    useEffect(() => {
        if (token === "") {
            return
        }
        async function cargarTarjetas() {
            try {
                const lista = await pedirMetodosPago(token)
                setTarjetasCargadas({ token: token, lista: lista })
            } catch (error) {
                // Si fallan, igual se puede pagar con una tarjeta nueva.
                console.error("Error al cargar las tarjetas:", error)
                setTarjetasCargadas({ token: token, lista: [] })
            }
        }
        cargarTarjetas()
    }, [token])

    if (pagado) {
        return null   // null = no dibujar nada (dura solo un instante)
    }

    // Sin sesión no se puede comprar: al paso 1 (muestra el ingreso).
    if (!usuario) {
        return <Navigate to="/checkout" replace />
    }

    // Con el carrito vacío no hay nada que pagar: volvemos al carrito.
    if (productos.length === 0) {
        return <Navigate to="/carrito" replace />
    }

    // Si le faltan datos del paso 1, vuelve al paso 1.
    const erroresDatos = validarDatosContacto(borrador.nombre, borrador.email, borrador.telefono)
    if (Object.keys(erroresDatos).length > 0) {
        return <Navigate to="/checkout" replace />
    }

    // Si le falta la dirección o el despacho, vuelve al paso 2. También si la dirección no está guardada
    // en la cuenta (ej: la borró en Mis datos): en el paso 2 se vuelve a guardar al continuar.
    // (Mientras llegan las direcciones de la API esperamos, para no devolverlo por error.)
    const erroresDireccion = validarDireccion(borrador)
    const faltaDireccion = !cargandoDirecciones && direccionId === 0
    if (Object.keys(erroresDireccion).length > 0 || metodoEntregaId === 0 || faltaDireccion) {
        return <Navigate to="/checkout/entrega" replace />
    }

    // El resumen sirve solo si es de la dirección, el despacho y el carrito actuales.
    let resumen: ResumenCompraApi | null = null
    let errorResumen = ""
    if (resumenCargado.clave === clave) {
        resumen = resumenCargado.resumen
        errorResumen = resumenCargado.error
    }

    // Los problemas que avisa la API (ej: falta stock). Además comparamos el carrito de la pantalla con el
    // de la cuenta (la API cobra el de la cuenta) y avisamos producto por producto lo que no calza.
    const problemas: string[] = []
    if (resumen) {
        for (const problema of resumen.problemas) {
            problemas.push(problema)
        }
        const cuenta = resumenCargado.cuenta
        for (const producto of productos) {
            const enCuenta = cuenta.find((item) => item.itemId === producto.id)
            if (!enCuenta) {
                problemas.push(producto.nombre + " no está en el carrito de tu cuenta (puede que ya no tenga stock). Quítalo del carrito para continuar.")
            } else if (enCuenta.cantidad !== producto.cantidad) {
                problemas.push(producto.nombre + ": tu cuenta tiene " + enCuenta.cantidad + " y esta pantalla " + producto.cantidad + ". Cambia la cantidad en el carrito para continuar.")
            }
        }
        for (const item of cuenta) {
            if (!productos.some((producto) => producto.id === item.itemId)) {
                problemas.push(item.itemName + " está en el carrito de tu cuenta pero no en esta pantalla. Recarga la página para verlo.")
            }
        }
        // Por si acaso: las unidades tampoco calzan y no encontramos por qué.
        if (problemas.length === 0 && resumen.totalItems !== unidades) {
            problemas.push("Tu carrito guardado en la cuenta no coincide con el de esta pantalla. Vuelve al carrito y revísalo.")
        }
    }
    const puedePagar = resumen !== null && resumen.puedeConfirmar && problemas.length === 0

    // Paga y confirma la compra. Si algo falla, el error sigue hacia el formulario (que lo muestra).
    async function pagar(metodoPagoId: number, tarjetaNueva: DatosTarjeta) {
        let idPago = metodoPagoId
        // La tarjeta nueva que agregamos en este intento (null = pagó con una ya guardada).
        let nuevaGuardada: MetodoPagoApi | null = null
        if (idPago === 0) {
            // Tarjeta nueva: se agrega a la cuenta y usamos su id.
            nuevaGuardada = await agregarTarjeta(token, tarjetaNueva)
            idPago = nuevaGuardada.id
        }

        let compra
        try {
            compra = await confirmarCompra(token, direccionId, metodoEntregaId, idPago)
        } catch (errorPago) {
            if (nuevaGuardada !== null) {
                const rechazada = errorPago instanceof Error && errorPago.message === MENSAJE_PAGO_RECHAZADO
                if (rechazada) {
                    // El banco la rechazó: la sacamos de la cuenta. Si el borrado falla, solo lo anotamos
                    // en la consola (lo importante para la persona es el aviso de pago rechazado).
                    try {
                        await borrarTarjeta(token, nuevaGuardada.id)
                    } catch (errorBorrar) {
                        console.error("No pudimos borrar la tarjeta rechazada:", errorBorrar)
                    }
                } else {
                    // Otro problema (ej: falta stock): la tarjeta sirve, la mostramos como guardada para el próximo intento.
                    setTarjetasCargadas({ token: token, lista: [...tarjetasCargadas.lista, nuevaGuardada] })
                }
            }
            throw errorPago   // el formulario muestra el aviso o el error
        }

        setPagado(true)
        onCompraFinalizada()
        // Borramos la dirección y el despacho. Dejamos nombre, email y teléfono (sirven para la próxima compra).
        onCambiarBorrador({
            ...borrador,
            region: "",
            comuna: "",
            calle: "",
            numero: "",
            depto: "",
            indicaciones: "",
            despacho: "",
        })
        // replace: el botón "atrás" no vuelve al pago (ya está pagado).
        navegar("/checkout/confirmacion/" + compra.pedido.id, { replace: true })
    }

    return (
        <>
        <main className="contenedor pagina-checkout">
          <section className="columna-checkout">
            <PasosCheckout pasoActual={3}></PasosCheckout>

            {/* Problemas que impiden pagar */}
            {problemas.length > 0 && (
              <div className="problemas-compra" role="alert">
                <strong>No podemos completar la compra todavía:</strong>
                <ul>
                  {problemas.map((problema) => (
                    <li key={problema}>{problema}</li>
                  ))}
                </ul>
                <Link to="/carrito" className="enlace-texto">Volver al carrito</Link>
              </div>
            )}
            {errorResumen !== "" && <p className="mensaje-error-modal" role="alert">{errorResumen}</p>}

            <FormularioPago
              total={resumen ? resumen.total : null}
              tarjetas={tarjetasCargadas.lista}
              cargandoTarjetas={tarjetasCargadas.token !== token}
              puedePagar={puedePagar}
              onPagar={pagar}
            ></FormularioPago>
          </section>

          <ResumenCompra
            productos={productos}
            titulo="Resumen del pedido"
            costoEnvio={resumen && resumen.costoEnvio !== null ? resumen.costoEnvio : undefined}
            textoEnvio="Calculando"
            descuentoEnvio={resumen ? resumen.descuentoDespacho : 0}
            mostrarBoton={false}
          ></ResumenCompra>
        </main>

        <Footer></Footer>
        </>
    )
}

export { CheckoutPago }
