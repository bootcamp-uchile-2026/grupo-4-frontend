// RESUMEN: los pedidos de quien inició sesión, desde la API (Mi cuenta → Resumen, Mis pedidos y Detalle,
// y la Confirmación de la compra). Antes vivían en el navegador; desde dic 2026 se leen de:
// - GET /historial-pedidos?page=&limit=   → la lista (de a una página), el más nuevo primero
// - GET /historial-pedidos/{id}/detalle   → un pedido completo (productos, envío, dirección, método de entrega)
// - GET /confirmacion-compra/{id}         → los textos de la confirmación (entrega estimada, dirección, seguimiento)
// Los productos de un pedido traen solo nombre, precio y cantidad: la foto, la conservación y el productor
// los buscamos aparte con GET /productos/{id} y GET /proveedores (completarProductos).
// También: el texto y el color de cada estado ("En preparación", "Entregado"...) y la fecha corta.
import { URL_BASE, URL_PRODUCTOS, URL_PROVEEDORES, fetchConLimite, leerMensajeError, MENSAJE_SESION_EXPIRADA, fotoPrincipal } from "./api"
import type { ProductoApi, ProveedorApi } from "./api"

// ---------- Tipos (copiados de Swagger) ----------

// Un pedido en la lista del historial (HistorialPedidoResumenResponseDto).
type PedidoResumenApi = {
    id: number
    estado: string          // "PENDIENTE", "CONFIRMADO", "EN_PREPARACION", "EN_DESPACHO", "ENTREGADO" o "CANCELADO"
    fechaCreacion: string   // ej: "2026-08-28T15:30:00.000Z"
    totalItems: number      // cuántas unidades en total
    totalPrice: number      // total pagado (productos + envío)
}

// Una página del historial (HistorialPedidosPaginadoResponseDto).
type HistorialApi = {
    data: PedidoResumenApi[]
    page: number
    limit: number
    total: number           // cuántos pedidos tiene en total
    totalPages: number
}

// Un producto dentro de un pedido (PedidoItemResponseDto).
type ItemPedidoApi = {
    id: number
    productoId: number
    productoNombre: string
    precioUnitario: number  // el precio al momento de comprar
    cantidad: number
    subtotal: number
}

// Un pedido completo (PedidoResponseDto).
type PedidoApi = {
    id: number
    items: ItemPedidoApi[]
    totalItems: number
    subtotal: number
    costoEnvio: number
    descuentoDespacho: number      // descuento de la suscripción en el envío (0 si no tiene)
    totalPrice: number
    direccionId: number
    metodoEntregaId: number | null
    estado: string
    fechaCreacion: string
}

// Los textos de la confirmación de una compra (ConfirmacionCompraResponseDto).
type ConfirmacionApi = {
    numeroPedido: number
    descuentoDespacho: number
    mensaje: string                   // ej: "¡Gracias por tu compra!"
    detalleEmail: string
    entregaEstimada: string           // ej: "Jueves 22 de diciembre"
    direccion: string                 // ej: "Av. El Bosque 123, Santiago"
    codigoSeguimiento: string | null  // ej: "LS-000012-A1B2C3" (null en retiro en tienda)
}

// Un producto del pedido con lo que le agregamos para mostrarlo: foto, conservación y productor.
type ProductoDePedido = {
    productoId: number
    nombre: string
    precioUnitario: number
    cantidad: number
    imagen: string          // "" si no la encontramos
    conservacion: string    // "" si no la encontramos
    productor: string       // "" si no lo encontramos
}

// ---------- Pedir a la API ----------

const URL_HISTORIAL = URL_BASE + "/historial-pedidos"

// Si la API respondió con error, lanza un Error con un texto claro.
async function revisarRespuesta(respuesta: Response) {
    if (respuesta.status === 401) {
        throw new Error(MENSAJE_SESION_EXPIRADA)
    }
    if (!respuesta.ok) {
        throw new Error(await leerMensajeError(respuesta))
    }
}

// Una página del historial. "pagina" empieza en 1; "porPagina" = cuántos pedidos trae (máximo 50).
// order=DESC = el más nuevo primero.
async function pedirHistorial(token: string, pagina: number, porPagina: number) {
    const url = URL_HISTORIAL + "?order=DESC&page=" + pagina + "&limit=" + porPagina
    const respuesta = await fetchConLimite(url, { headers: { "Authorization": "Bearer " + token } })
    await revisarRespuesta(respuesta)
    const historial: HistorialApi = await respuesta.json()
    return historial
}

// Un pedido completo. 404 = no existe o no es de esta cuenta.
async function pedirDetallePedido(token: string, id: number) {
    const respuesta = await fetchConLimite(URL_HISTORIAL + "/" + id + "/detalle", {
        headers: { "Authorization": "Bearer " + token },
    })
    if (respuesta.status === 404) {
        throw new Error(MENSAJE_PEDIDO_NO_ENCONTRADO)
    }
    await revisarRespuesta(respuesta)
    const pedido: PedidoApi = await respuesta.json()
    return pedido
}

// Texto cuando el pedido no existe (la página lo reconoce para mostrar "No encontramos este pedido").
const MENSAJE_PEDIDO_NO_ENCONTRADO = "No encontramos este pedido."

// Los textos de la confirmación de una compra.
async function pedirConfirmacion(token: string, id: number) {
    const respuesta = await fetchConLimite(URL_BASE + "/confirmacion-compra/" + id, {
        headers: { "Authorization": "Bearer " + token },
    })
    if (respuesta.status === 404) {
        throw new Error(MENSAJE_PEDIDO_NO_ENCONTRADO)
    }
    await revisarRespuesta(respuesta)
    const confirmacion: ConfirmacionApi = await respuesta.json()
    return confirmacion
}

// Agrega a cada producto del pedido su foto, su conservación y el nombre del productor.
// Pide cada producto a la API (GET /productos/{id}, uno por uno) y la lista de productores una vez.
// Si algo falla (ej: el producto ya no existe), ese dato queda en "" y el pedido se muestra igual.
// "conProductor" = false para no pedir los productores cuando no se usan (la tarjeta del pedido).
async function completarProductos(items: ItemPedidoApi[], conProductor: boolean) {
    // Los productores: [{ id, nombre, ... }]. Si fallan, seguimos sin nombres.
    let proveedores: ProveedorApi[] = []
    if (conProductor) {
        try {
            const respuesta = await fetchConLimite(URL_PROVEEDORES)
            if (respuesta.ok) {
                proveedores = await respuesta.json()
            }
        } catch (error) {
            console.error("No se pudieron cargar los productores:", error)
        }
    }

    const productos: ProductoDePedido[] = []
    for (const item of items) {
        const producto: ProductoDePedido = {
            productoId: item.productoId,
            nombre: item.productoNombre,
            precioUnitario: item.precioUnitario,
            cantidad: item.cantidad,
            imagen: "",
            conservacion: "",
            productor: "",
        }
        try {
            const respuesta = await fetchConLimite(URL_PRODUCTOS + "/" + item.productoId)
            if (respuesta.ok) {
                const datos: ProductoApi = await respuesta.json()
                producto.imagen = fotoPrincipal(datos)
                producto.conservacion = datos.tipoConservacion
                for (const proveedor of proveedores) {
                    if (proveedor.id === datos.proveedorId) {
                        producto.productor = proveedor.nombre
                    }
                }
            }
        } catch (error) {
            console.error("No se pudo completar un producto del pedido:", error)
        }
        productos.push(producto)
    }
    return productos
}

// ---------- Textos ----------

// Cada estado de la API con su texto y su color (clase del badge, ver cuenta.css).
// En camino y Entregado van en verde; Cancelado en rojo; los demás en el neutro del Figma.
function textoEstado(estado: string) {
    if (estado === "PENDIENTE") {
        return "Pendiente"
    }
    if (estado === "CONFIRMADO") {
        return "Confirmado"
    }
    if (estado === "EN_PREPARACION") {
        return "En preparación"
    }
    if (estado === "EN_DESPACHO") {
        return "En camino"
    }
    if (estado === "ENTREGADO") {
        return "Entregado"
    }
    if (estado === "CANCELADO") {
        return "Cancelado"
    }
    return estado
}

function claseEstado(estado: string) {
    if (estado === "EN_DESPACHO" || estado === "ENTREGADO") {
        return "badge-estado badge-activa"
    }
    if (estado === "CANCELADO") {
        return "badge-estado badge-cancelado"
    }
    return "badge-estado badge-preparacion"
}

// La fecha de un pedido en formato corto, ej: "22 ago 2026" ("" si no viene).
function fechaPedido(fechaIso: string) {
    if (!fechaIso) {
        return ""
    }
    return new Date(fechaIso).toLocaleDateString("es-CL", { day: "2-digit", month: "short", year: "numeric" })
}

export { pedirHistorial, pedirDetallePedido, pedirConfirmacion, completarProductos, textoEstado, claseEstado, fechaPedido, MENSAJE_PEDIDO_NO_ENCONTRADO }
export type { PedidoResumenApi, HistorialApi, ItemPedidoApi, PedidoApi, ConfirmacionApi, ProductoDePedido }
