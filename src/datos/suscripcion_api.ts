// RESUMEN: todo lo que la suscripción le pide a la API (desde dic 2026):
// - pedirPlanes:          GET /suscripciones → los planes (no pide sesión).
// - pedirMiSuscripcion:   GET /usuarios/me/suscripcion → la suscripción de la cuenta (404 = no tiene).
// - contratarSuscripcion: POST /usuarios/me/suscripcion → la registra. OJO: la API NO cobra ni crea pedidos.
// - editarSuscripcion:    PATCH /usuarios/me/suscripcion → cambiar plan o preferencias, pausar o reactivar.
// - cancelarSuscripcion:  DELETE /usuarios/me/suscripcion.
// Además convierte lo que responde la API a las formas del front (Plan y Suscripcion de suscripcion.ts).
import { URL_BASE, fetchConLimite, leerMensajeError, MENSAJE_SESION_EXPIRADA } from "./api"
import { buscarPlanLocal } from "./suscripcion"
import type { Estilo, EstadoSuscripcion, Plan, Suscripcion } from "./suscripcion"

// ---------- Tipos (copiados de Swagger) ----------

// Un plan tal como lo manda la API (SuscripcionResponseDTO).
type PlanApi = {
    id: number
    nombre: string
    descripcion: string
    precio: number
    activa: boolean             // false = plan deshabilitado (no se muestra)
    productosMes: number
    regalosKit: number          // cuántos regalos del kit se eligen
    maxEntregas: number         // 1 o 2 entregas al mes
    topeDespachoExtra: number   // tope en pesos del despacho gratis extra. 0 = el plan no lo tiene
}

// La suscripción de la cuenta (MiSuscripcionDto).
type MiSuscripcionApi = {
    id: number
    plan: PlanApi
    estado: EstadoSuscripcion       // "activa" o "pausada"
    fechaInicio: string             // "2026-12-22"
    pausaHasta: string | null       // primer día en que vuelve a estar activa
    direccionId: number | null
    metodoPagoId: number | null
    estiloKit: string | null        // "picnic" o "casa"
    regalos: string[]
    diasEntrega: number[]           // días del mes
    proximaEntrega: string | null   // fecha estimada
    proximoCobro: string | null     // fecha estimada (la API no cobra de verdad)
}

// Lo que se manda al contratar o al cambiar el plan y las preferencias (ContratarDto).
type DatosSuscripcion = {
    planId: number
    direccionId: number
    metodoPagoId: number
    estiloKit: Estilo
    regalos: string[]
    diasEntrega: number[]
}

// Lo que se puede cambiar con PATCH. El "?" = el campo es opcional: se manda solo lo que cambia.
type CambiosSuscripcion = {
    planId?: number
    direccionId?: number
    metodoPagoId?: number
    estiloKit?: Estilo
    regalos?: string[]
    diasEntrega?: number[]
    estado?: EstadoSuscripcion
    pausaHasta?: string         // "2027-03-01". Se pide al pausar
}

// ---------- Conversiones ----------

// Arma un Plan del front a partir de un plan de la API.
// Si es uno de los 3 del Figma (mismo nombre), usamos sus textos y su foto, y de la API el id,
// el precio y las reglas (productos, regalos y entregas), porque la API revisa esas reglas al contratar.
// Si no es del Figma (ej: un plan nuevo de backend), armamos uno sencillo sin foto.
function planDesdeApi(api: PlanApi) {
    const local = buscarPlanLocal(api.nombre)
    if (local) {
        const plan: Plan = {
            ...local,                               // copia todo lo del Figma...
            idApi: api.id,                          // ...y cambia lo que manda la API
            precio: api.precio,
            productosMes: api.productosMes,
            regalosIncluidos: api.regalosKit,
            entregasMaximas: api.maxEntregas,
        }
        return plan
    }

    const plan: Plan = {
        id: "api-" + api.id,
        idApi: api.id,
        nombre: api.nombre,
        descripcion: api.descripcion,
        precio: api.precio,
        productosMes: api.productosMes,
        beneficios: [api.productosMes + " productos artesanales seleccionados por nosotros cada mes."],
        imagen: "",
        regalosIncluidos: api.regalosKit,
        nombreKit: "Kit de bienvenida",
        entregasMaximas: api.maxEntregas,
        beneficioExclusivo: api.topeDespachoExtra > 0 ? "1 despacho gratis adicional al mes" : "",
    }
    return plan
}

// Convierte la suscripción de la API a la forma del front.
// Los "null" de la API pasan a "" o 0, que son más fáciles de revisar en las páginas.
function suscripcionDesdeApi(api: MiSuscripcionApi) {
    // El estilo solo puede ser "picnic" o "casa"; cualquier otra cosa la tomamos como "sin estilo".
    let estilo: Estilo | null = null
    if (api.estiloKit === "picnic" || api.estiloKit === "casa") {
        estilo = api.estiloKit
    }

    const suscripcion: Suscripcion = {
        plan: planDesdeApi(api.plan),
        estado: api.estado,
        pausaHasta: api.pausaHasta || "",      // "||" = si es null, usa ""
        estilo: estilo,
        regalos: api.regalos,
        entregas: api.diasEntrega,
        direccionId: api.direccionId || 0,
        metodoPagoId: api.metodoPagoId || 0,
        proximaEntrega: api.proximaEntrega || "",
        proximoCobro: api.proximoCobro || "",
    }
    return suscripcion
}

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

// Los planes de suscripción (no necesita sesión).
async function pedirPlanes() {
    const respuesta = await fetchConLimite(URL_BASE + "/suscripciones")
    await revisarRespuesta(respuesta)
    const lista: PlanApi[] = await respuesta.json()
    return lista
}

// La suscripción de la cuenta. Devuelve null si no tiene ninguna.
async function pedirMiSuscripcion(token: string) {
    const respuesta = await fetchConLimite(URL_BASE + "/usuarios/me/suscripcion", {
        headers: { "Authorization": "Bearer " + token },
    })
    // 404 = no tiene suscripción. 403 = la cuenta no es de cliente (ej: ADMIN): tampoco tiene.
    if (respuesta.status === 404 || respuesta.status === 403) {
        return null
    }
    await revisarRespuesta(respuesta)
    const datos: MiSuscripcionApi = await respuesta.json()
    return suscripcionDesdeApi(datos)
}

// Registra la suscripción nueva y la devuelve ya convertida.
async function contratarSuscripcion(token: string, datos: DatosSuscripcion) {
    const respuesta = await fetchConLimite(URL_BASE + "/usuarios/me/suscripcion", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
        body: JSON.stringify(datos),
    })
    await revisarRespuesta(respuesta)
    const guardada: MiSuscripcionApi = await respuesta.json()
    return suscripcionDesdeApi(guardada)
}

// Cambia la suscripción. Se manda SOLO lo que cambia, por ejemplo:
// { estado: "pausada", pausaHasta: "2027-03-01" } para pausar, { estado: "activa" } para reactivar,
// o todos los DatosSuscripcion para cambiar de plan.
async function editarSuscripcion(token: string, cambios: CambiosSuscripcion) {
    const respuesta = await fetchConLimite(URL_BASE + "/usuarios/me/suscripcion", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
        body: JSON.stringify(cambios),
    })
    await revisarRespuesta(respuesta)
    const guardada: MiSuscripcionApi = await respuesta.json()
    return suscripcionDesdeApi(guardada)
}

// Cancela la suscripción (la API responde 204, sin datos).
async function cancelarSuscripcion(token: string) {
    const respuesta = await fetchConLimite(URL_BASE + "/usuarios/me/suscripcion", {
        method: "DELETE",
        headers: { "Authorization": "Bearer " + token },
    })
    await revisarRespuesta(respuesta)
}

export { pedirPlanes, pedirMiSuscripcion, contratarSuscripcion, editarSuscripcion, cancelarSuscripcion, planDesdeApi }
export type { PlanApi, DatosSuscripcion }
