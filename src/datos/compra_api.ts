// RESUMEN: todo lo que el checkout le pide a la API para comprar de verdad (desde dic 2026):
// - cotizarEntrega:    POST /metodos-entrega/cotizar → los métodos de envío con su costo para esos productos y esa comuna
//                      (no pide sesión).
// - pedirMetodosEntrega: GET /metodos-entrega → los despachos activos (para el Detalle del pedido).
// - pedirMetodosPago:  GET /metodos-pago → las tarjetas guardadas en la cuenta.
// - agregarTarjeta:    POST /tarjetas (pasarela SIMULADA de backend: valida el número y el CVV, los descarta
//                      y devuelve un token) y después POST /metodos-pago con ese token (la tarjeta queda guardada
//                      en la cuenta, solo con su marca y sus últimos 4 números).
//                      El front NUNCA guarda el número ni el CVV: viven solo en la pantalla de pago.
// - borrarTarjeta:     DELETE /metodos-pago/{id} (responde 204, sin contenido). Desde dic 2026 el checkout la usa
//                      para quitar de la cuenta una tarjeta NUEVA que el banco rechazó (la API la guarda antes de cobrar).
// - pedirResumenCompra: POST /checkout/resumen → total real, descuento de la suscripción y problemas (ej: sin stock).
// - confirmarCompra:   POST /checkout → crea el pedido y cobra. Usa el carrito guardado en la cuenta.
//                      402 = pago rechazado (en la simulación, las tarjetas terminadas en 0002).
import { URL_BASE, fetchConLimite, leerMensajeError, MENSAJE_SESION_EXPIRADA } from "./api"
import type { Producto } from "./carrito"
import type { DatosTarjeta } from "./pago"
import type { PedidoApi } from "./pedidos_api"

// ---------- Tipos (copiados de Swagger) ----------

// Un método de envío ya cotizado (MetodoEntregaCotizadoDto).
type MetodoEntregaApi = {
    id: number
    nombre: string              // ej: "Despacho estándar"
    tipo: string                // "DOMICILIO" o "RETIRO_EN_TIENDA"
    costo: number               // 0 si es gratis
    gratis: boolean             // true = gratis por el monto de la compra
    diasEstimadosMin: number    // días hábiles
    diasEstimadosMax: number
    disponible: boolean         // false = no sirve para estos productos o esta comuna
    motivoNoDisponible: string | null
}

// Una tarjeta guardada en la cuenta (MetodoPagoResponseDto).
type MetodoPagoApi = {
    id: number
    alias: string | null
    marca: string               // "VISA", "MASTERCARD", "MERCADO PAGO" u "OTRA"
    ultimosCuatro: string       // ej: "4242"
    mesExpiracion: number
    anioExpiracion: number
    titular: string | null
    esPredeterminado: boolean
    vencida: boolean
}

// El resumen previo de la compra (ResumenCheckoutResponseDto). Solo lo que usamos.
type ResumenCompraApi = {
    totalItems: number          // unidades del carrito guardado en la cuenta
    subtotal: number
    costoEnvio: number | null
    descuentoDespacho: number   // descuento de la suscripción en el envío
    total: number | null
    problemas: string[]         // ej: ["\"Mermelada\": stock insuficiente (disponible 1, solicitado 3)."]
    puedeConfirmar: boolean
}

// Lo que devuelve la compra (CheckoutResponseDto). Solo lo que usamos.
type CompraApi = {
    pedido: PedidoApi
}

// Un método de entrega tal como lo lista GET /metodos-entrega (MetodoEntregaResponseDto). Solo lo que usamos.
type MetodoEntregaListaApi = {
    id: number
    nombre: string
    diasEstimadosMin: number
    diasEstimadosMax: number
}

// ---------- Mensajes ----------

// Texto cuando el banco (simulado) rechaza el pago: la página muestra el aviso "Pago rechazado".
const MENSAJE_PAGO_RECHAZADO = "Tu banco rechazó la transacción."

// ---------- Funciones ----------

// Si la API respondió con error, lanza un Error con un texto claro.
async function revisarRespuesta(respuesta: Response) {
    if (respuesta.status === 401) {
        throw new Error(MENSAJE_SESION_EXPIRADA)
    }
    if (!respuesta.ok) {
        throw new Error(await leerMensajeError(respuesta))
    }
}

// Cotiza el envío para los productos del carrito y la comuna elegida. No necesita sesión.
async function cotizarEntrega(productos: Producto[], comuna: string) {
    // La API pide cada producto con su id y su cantidad.
    const items = productos.map((producto) => ({ productoId: producto.id, cantidad: producto.cantidad }))
    const respuesta = await fetchConLimite(URL_BASE + "/metodos-entrega/cotizar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: items, comuna: comuna }),
    })
    await revisarRespuesta(respuesta)
    const cotizacion: { metodos: MetodoEntregaApi[] } = await respuesta.json()
    return cotizacion.metodos
}

// Todos los métodos de entrega activos (no necesita sesión). Los usa el Detalle del pedido
// para escribir el nombre del despacho y sus días.
async function pedirMetodosEntrega() {
    const respuesta = await fetchConLimite(URL_BASE + "/metodos-entrega")
    await revisarRespuesta(respuesta)
    const lista: MetodoEntregaListaApi[] = await respuesta.json()
    return lista
}

// Las tarjetas guardadas en la cuenta.
async function pedirMetodosPago(token: string) {
    const respuesta = await fetchConLimite(URL_BASE + "/metodos-pago", {
        headers: { "Authorization": "Bearer " + token },
    })
    // 404 = todavía no tiene ninguna (así responde esta API): lista vacía.
    if (respuesta.status === 404) {
        return []
    }
    await revisarRespuesta(respuesta)
    const lista: MetodoPagoApi[] = await respuesta.json()
    return lista
}

// Agrega una tarjeta nueva a la cuenta y devuelve la tarjeta guardada (con su id).
// Paso 1: POST /tarjetas con los datos (la pasarela simulada los revisa y devuelve un token).
// Paso 2: POST /metodos-pago con el token (así la API nunca recibe dos veces el número).
async function agregarTarjeta(token: string, tarjeta: DatosTarjeta) {
    // La API pide el número sin espacios y el vencimiento como "MM/AA".
    const respuestaTarjeta = await fetchConLimite(URL_BASE + "/tarjetas", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
        body: JSON.stringify({
            numero: tarjeta.numero.replace(/\D/g, ""),
            vencimiento: tarjeta.vencimiento.replace(/\s/g, ""),   // "12 / 28" → "12/28"
            cvv: tarjeta.cvv,
            nombre: tarjeta.nombre.trim(),
        }),
    })
    await revisarRespuesta(respuestaTarjeta)
    const procesada: { tokenPasarela: string } = await respuestaTarjeta.json()

    const respuestaMetodo = await fetchConLimite(URL_BASE + "/metodos-pago", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
        body: JSON.stringify({ tokenPasarela: procesada.tokenPasarela }),
    })
    await revisarRespuesta(respuestaMetodo)
    const metodo: MetodoPagoApi = await respuestaMetodo.json()
    return metodo
}

// Borra una tarjeta guardada en la cuenta. La API responde 204 (sin contenido): no leemos ningún JSON.
async function borrarTarjeta(token: string, metodoPagoId: number) {
    const respuesta = await fetchConLimite(URL_BASE + "/metodos-pago/" + metodoPagoId, {
        method: "DELETE",
        headers: { "Authorization": "Bearer " + token },
    })
    await revisarRespuesta(respuesta)
}

// El resumen previo: lo que se va a cobrar y si hay algún problema (ej: falta stock).
async function pedirResumenCompra(token: string, direccionId: number, metodoEntregaId: number) {
    const respuesta = await fetchConLimite(URL_BASE + "/checkout/resumen", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
        body: JSON.stringify({ direccionId: direccionId, metodoEntregaId: metodoEntregaId }),
    })
    await revisarRespuesta(respuesta)
    const resumen: ResumenCompraApi = await respuesta.json()
    return resumen
}

// Confirma la compra: crea el pedido con el carrito guardado en la cuenta y cobra con la tarjeta elegida.
async function confirmarCompra(token: string, direccionId: number, metodoEntregaId: number, metodoPagoId: number) {
    const respuesta = await fetchConLimite(URL_BASE + "/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
        body: JSON.stringify({ direccionId: direccionId, metodoEntregaId: metodoEntregaId, metodoPagoId: metodoPagoId }),
    })
    // 402 = "pago requerido": el banco rechazó la tarjeta.
    if (respuesta.status === 402) {
        throw new Error(MENSAJE_PAGO_RECHAZADO)
    }
    await revisarRespuesta(respuesta)
    const compra: CompraApi = await respuesta.json()
    return compra
}

// "Visa terminada en 4242" (la marca de la API viene en mayúsculas: "VISA" → "Visa").
function textoTarjeta(metodo: MetodoPagoApi) {
    const marca = metodo.marca.charAt(0) + metodo.marca.slice(1).toLowerCase()
    return marca + " terminada en " + metodo.ultimosCuatro
}

export { pedirMetodosEntrega, cotizarEntrega, pedirMetodosPago, agregarTarjeta, borrarTarjeta, pedirResumenCompra, confirmarCompra, textoTarjeta, MENSAJE_PAGO_RECHAZADO }
export type { MetodoEntregaListaApi, MetodoEntregaApi, MetodoPagoApi, ResumenCompraApi, CompraApi }
