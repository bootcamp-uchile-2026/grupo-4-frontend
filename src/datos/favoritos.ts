// RESUMEN: los favoritos de cada usuario, guardados en la API (desde dic 2026 cada cuenta tiene su lista).
// - MarcarFavorito: la forma de la función "marcar favorito" que App pasa a las páginas y tarjetas.
// - pedirFavoritos, agregarFavorito y quitarFavorito: hablan con /usuarios/me/favoritos (necesitan el token).
// - leerFavoritosViejos y borrarFavoritosViejos: los favoritos que antes se guardaban en el navegador,
//   para subirlos a la API la primera vez que alguien inicia sesión (así no se pierden).
// Sin sesión no hay favoritos: al apretar el ♡, App abre el modal "Inicia sesión para guardar tus favoritos".
import { URL_BASE, fetchConLimite, leerMensajeError, MENSAJE_SESION_EXPIRADA } from "./api"

// Recibe el id del producto al que le apretaron el ♡.
type MarcarFavorito = (idProducto: number) => void

// Dirección de los favoritos de quien inició sesión ("me" = "yo", la API sabe quién es por el token).
const URL_FAVORITOS = URL_BASE + "/usuarios/me/favoritos"

// Pide la lista de favoritos. Devuelve los ids de los productos. Ej: [3, 8]
async function pedirFavoritos(token: string) {
    const respuesta = await fetchConLimite(URL_FAVORITOS, {
        headers: { "Authorization": "Bearer " + token },
    })
    if (respuesta.status === 401) {
        throw new Error(MENSAJE_SESION_EXPIRADA)
    }
    if (!respuesta.ok) {
        throw new Error(await leerMensajeError(respuesta))
    }
    const ids: number[] = await respuesta.json()
    return ids
}

// Agrega un producto a favoritos.
async function agregarFavorito(token: string, idProducto: number) {
    const respuesta = await fetchConLimite(URL_FAVORITOS, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
        body: JSON.stringify({ productoId: idProducto }),
    })
    // 409 = "ya está en tus favoritos": para nosotros está bien, quedó como queríamos.
    if (respuesta.ok || respuesta.status === 409) {
        return
    }
    if (respuesta.status === 401) {
        throw new Error(MENSAJE_SESION_EXPIRADA)
    }
    throw new Error(await leerMensajeError(respuesta))
}

// Saca un producto de favoritos.
async function quitarFavorito(token: string, idProducto: number) {
    const respuesta = await fetchConLimite(URL_FAVORITOS + "/" + idProducto, {
        method: "DELETE",
        headers: { "Authorization": "Bearer " + token },
    })
    // 404 = "no está en tus favoritos": también está bien, ya no está.
    if (respuesta.ok || respuesta.status === 404) {
        return
    }
    if (respuesta.status === 401) {
        throw new Error(MENSAJE_SESION_EXPIRADA)
    }
    throw new Error(await leerMensajeError(respuesta))
}

// ---------- Favoritos guardados antes en el navegador ----------

// Antes de que la API tuviera favoritos, se guardaban en el navegador con este nombre.
const CLAVE_FAVORITOS_VIEJOS = "sobremesa-favoritos"

// Devuelve los ids que habían quedado guardados en el navegador ([] si no hay o si están dañados).
function leerFavoritosViejos() {
    const texto = localStorage.getItem(CLAVE_FAVORITOS_VIEJOS)
    if (texto === null) {
        return []
    }
    try {
        const lista = JSON.parse(texto)
        // Array.isArray revisa que sea una lista (por si alguien guardó otra cosa).
        if (Array.isArray(lista)) {
            return lista.filter((id) => typeof id === "number")
        }
    } catch (error) {
        console.error("Favoritos guardados dañados:", error)
    }
    return []
}

// Borra los favoritos viejos del navegador (una vez que ya se subieron a la API).
function borrarFavoritosViejos() {
    localStorage.removeItem(CLAVE_FAVORITOS_VIEJOS)
}

export type { MarcarFavorito }
export { pedirFavoritos, agregarFavorito, quitarFavorito, leerFavoritosViejos, borrarFavoritosViejos }
