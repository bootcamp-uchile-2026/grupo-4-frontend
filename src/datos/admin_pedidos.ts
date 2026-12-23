// RESUMEN: los pedidos de TODA la tienda para la página Pedidos del panel de administración (/admin/pedidos).
// Esta página NO está en el Figma: se agregó en dic 2026 (con visto bueno del equipo) porque sin ella
// ningún pedido llega a "Entregado", y la API solo deja reseñar productos de pedidos entregados.
// - pedirTodosLosPedidos: GET /pedidos (solo ADMIN) → todos los pedidos.
// - pedirEstadoPedido:    GET /pedidos/{id}/estado → el estado actual y a cuáles puede pasar.
// - cambiarEstadoPedido:  PATCH /pedidos/{id}/estado { estado, comentario? } (solo ADMIN).
// El orden que exige la API: PENDIENTE → CONFIRMADO → EN_PREPARACION → EN_DESPACHO → ENTREGADO,
// y se puede cancelar hasta antes del despacho. Por eso el modal solo ofrece los estados que la API permite.
import { URL_PEDIDOS, fetchConLimite, leerMensajeError, MENSAJE_SESION_EXPIRADA } from "./api"
import type { PedidoApi } from "./api"

// Lo que responde GET (y PATCH) /pedidos/{id}/estado (Swagger: EstadoPedidoResponseDto).
type EstadoPedidoApi = {
    pedidoId: number
    estado: string                     // ej: "PENDIENTE"
    transicionesPermitidas: string[]   // ej: ["CONFIRMADO", "CANCELADO"]; [] = ya no puede cambiar
}

// Todos los estados, en el orden del pedido (para el filtro "Estado" de la tabla).
const ESTADOS_PEDIDO = ["PENDIENTE", "CONFIRMADO", "EN_PREPARACION", "EN_DESPACHO", "ENTREGADO", "CANCELADO"]

// Arma los encabezados con el token del ADMIN.
function conToken(token: string) {
    return { "Authorization": "Bearer " + token }
}

// GET /pedidos: la lista de todos los pedidos de la tienda.
async function pedirTodosLosPedidos(token: string): Promise<PedidoApi[]> {
    const respuesta = await fetchConLimite(URL_PEDIDOS, { headers: conToken(token) })
    if (respuesta.status === 401) {
        throw new Error(MENSAJE_SESION_EXPIRADA)
    }
    if (!respuesta.ok) {
        throw new Error("No pudimos cargar los pedidos. Intenta de nuevo en unos minutos.")
    }
    return await respuesta.json()
}

// GET /pedidos/{id}/estado: para saber a qué estados puede pasar ESE pedido.
async function pedirEstadoPedido(token: string, pedidoId: number): Promise<EstadoPedidoApi> {
    const respuesta = await fetchConLimite(URL_PEDIDOS + "/" + pedidoId + "/estado", { headers: conToken(token) })
    if (respuesta.status === 401) {
        throw new Error(MENSAJE_SESION_EXPIRADA)
    }
    if (respuesta.status === 404) {
        throw new Error("No encontramos el pedido #" + pedidoId + ". Puede que lo hayan borrado.")
    }
    if (!respuesta.ok) {
        throw new Error(await leerMensajeError(respuesta))
    }
    return await respuesta.json()
}

// PATCH /pedidos/{id}/estado: cambia el estado. El comentario es opcional ("" = no se envía).
async function cambiarEstadoPedido(token: string, pedidoId: number, estado: string, comentario: string): Promise<EstadoPedidoApi> {
    // Solo mandamos "comentario" si escribió algo (la API acepta hasta 255 letras).
    let cuerpo: { estado: string, comentario?: string } = { estado: estado }
    if (comentario.trim() !== "") {
        cuerpo = { estado: estado, comentario: comentario.trim() }
    }
    const respuesta = await fetchConLimite(URL_PEDIDOS + "/" + pedidoId + "/estado", {
        method: "PATCH",
        headers: { ...conToken(token), "Content-Type": "application/json" },
        body: JSON.stringify(cuerpo),
    })
    if (respuesta.status === 401) {
        throw new Error(MENSAJE_SESION_EXPIRADA)
    }
    if (respuesta.status === 403) {
        throw new Error("Solo una cuenta de administrador puede cambiar el estado de un pedido.")
    }
    // 409 = otra persona ya lo cambió, o ese paso no está permitido.
    if (respuesta.status === 409) {
        throw new Error("El pedido ya no puede pasar a ese estado. Cierra esta ventana y vuelve a intentarlo.")
    }
    if (!respuesta.ok) {
        throw new Error(await leerMensajeError(respuesta))
    }
    return await respuesta.json()
}

export { ESTADOS_PEDIDO, pedirTodosLosPedidos, pedirEstadoPedido, cambiarEstadoPedido }
export type { EstadoPedidoApi }
