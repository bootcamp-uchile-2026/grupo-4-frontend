// RESUMEN: el carrito guardado en la API (/carrito), para quien inició sesión.
// En pantalla se sigue usando la lista del navegador (trae foto, productor y conservación, que la API no guarda);
// la API es una copia para que el carrito quede en la cuenta y aparezca al entrar desde otro computador.
// - pedirCarrito: lo que la cuenta tiene guardado.
// - sincronizarCarrito: compara la lista de antes con la nueva y manda a la API solo lo que cambió.
//   Si la API rechaza un producto (ej: 409 sin stock), sigue con los demás y al final lanza UN error
//   que dice qué productos fallaron y por qué (ej: "Merlot 3 años: no hay stock suficiente").
// - unirCarritos: al iniciar sesión, junta el carrito del navegador con el de la cuenta.
// Cada petición lleva el token: backend confirmó que cada usuario tiene su propio carrito.
// Desde diciembre de 2026 la cantidad se llama "cantidad" (antes "quantity").
import { URL_BASE, URL_PRODUCTOS, URL_PROVEEDORES, fetchConLimite, leerMensajeError, MENSAJE_SESION_EXPIRADA } from "./api"
import type { ProductoApi, ProveedorApi } from "./api"
import { aProductoCarrito } from "./carrito"
import type { Producto } from "./carrito"

const URL_CARRITO = URL_BASE + "/carrito"

// Forma de cada producto del carrito en la API (copiada de Swagger: CartItemResponseDto).
type ItemCarritoApi = {
    itemId: number       // el id del producto
    itemName: string
    unitPrice: number
    cantidad: number     // antes se llamaba "quantity" (backend lo cambió en diciembre de 2026)
    subtotal: number
}

// Revisa la respuesta: si salió bien no hace nada; si no, lanza un error con un mensaje claro.
// "aceptar" = otro código que para nosotros también está bien (ej: 404 al borrar algo que ya no está).
async function revisar(respuesta: Response, aceptar: number) {
    if (respuesta.ok || respuesta.status === aceptar) {
        return
    }
    if (respuesta.status === 401) {
        throw new Error(MENSAJE_SESION_EXPIRADA)
    }
    throw new Error(await leerMensajeError(respuesta))
}

// Pide el carrito de la cuenta. Devuelve la lista de productos (vacía si no tiene).
async function pedirCarrito(token: string) {
    const respuesta = await fetchConLimite(URL_CARRITO, {
        headers: { "Authorization": "Bearer " + token },
    })
    await revisar(respuesta, 404)   // 404 = todavía no tiene carrito: lo tomamos como vacío
    if (respuesta.status === 404) {
        return []
    }
    const datos = await respuesta.json()
    // Si la respuesta no trae "items" (ej: la API devuelve {}), el carrito está vacío.
    if (!datos || !Array.isArray(datos.items)) {
        return []
    }
    const items: ItemCarritoApi[] = datos.items
    return items
}

// Agrega un producto nuevo al carrito de la cuenta.
async function agregarItem(token: string, idProducto: number, cantidad: number) {
    const respuesta = await fetchConLimite(URL_CARRITO + "/items", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
        body: JSON.stringify({ itemId: idProducto, cantidad: cantidad }),
    })
    await revisar(respuesta, 0)
}

// Cambia la cantidad de un producto que ya está en el carrito de la cuenta.
async function cambiarCantidadItem(token: string, idProducto: number, cantidad: number) {
    const respuesta = await fetchConLimite(URL_CARRITO + "/items/" + idProducto, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
        // El producto ya va en la dirección (/items/5): en el cuerpo solo va la cantidad nueva.
        body: JSON.stringify({ cantidad: cantidad }),
    })
    await revisar(respuesta, 0)
}

// Saca un producto del carrito de la cuenta. 404 = ya no estaba: está bien.
async function quitarItem(token: string, idProducto: number) {
    const respuesta = await fetchConLimite(URL_CARRITO + "/items/" + idProducto, {
        method: "DELETE",
        headers: { "Authorization": "Bearer " + token },
    })
    await revisar(respuesta, 404)
}

// Vacía todo el carrito de la cuenta (ej: después de pagar). 404 = no tenía carrito: está bien.
async function vaciarCarrito(token: string) {
    const respuesta = await fetchConLimite(URL_CARRITO, {
        method: "DELETE",
        headers: { "Authorization": "Bearer " + token },
    })
    await revisar(respuesta, 404)
}

// Busca un producto por id en una lista. Si no está, devuelve null.
function buscarEnLista(lista: Producto[], id: number) {
    const encontrado = lista.find((producto) => producto.id === id)
    if (encontrado) {
        return encontrado
    }
    return null
}

// Compara el carrito de ANTES con el NUEVO y manda a la API solo los cambios:
// - lo que no estaba antes → POST (agregar)
// - lo que cambió de cantidad → PATCH
// - lo que ya no está → DELETE
// Si el carrito nuevo quedó vacío, lo vaciamos de una sola vez.
// Si la API rechaza un producto, anotamos el problema y seguimos con los demás (así uno sin stock
// no impide guardar el resto). Al final, si hubo problemas, lanzamos un error con todos juntos.
// Si la sesión expiró, cortamos altiro: los demás también fallarían.
async function sincronizarCarrito(token: string, antes: Producto[], nueva: Producto[]) {
    if (nueva.length === 0 && antes.length > 0) {
        await vaciarCarrito(token)
        return
    }
    const problemas: string[] = []

    for (const producto of nueva) {
        const anterior = buscarEnLista(antes, producto.id)
        try {
            if (anterior === null) {
                await agregarItem(token, producto.id, producto.cantidad)
            } else if (anterior.cantidad !== producto.cantidad) {
                await cambiarCantidadItem(token, producto.id, producto.cantidad)
            }
        } catch (error) {
            const mensaje = error instanceof Error ? error.message : String(error)
            if (mensaje === MENSAJE_SESION_EXPIRADA) {
                throw error
            }
            problemas.push(producto.nombre + ": " + mensaje)
        }
    }
    for (const producto of antes) {
        if (buscarEnLista(nueva, producto.id) === null) {
            try {
                await quitarItem(token, producto.id)
            } catch (error) {
                const mensaje = error instanceof Error ? error.message : String(error)
                if (mensaje === MENSAJE_SESION_EXPIRADA) {
                    throw error
                }
                problemas.push(producto.nombre + ": " + mensaje)
            }
        }
    }

    if (problemas.length > 0) {
        // join(" · ") une los problemas en un solo texto, separados por " · "
        throw new Error(problemas.join(" · "))
    }
}

// Arma un producto del carrito a partir de lo que trae la API, que solo tiene id, nombre, precio y cantidad.
// Para la foto, el productor y la conservación pedimos el producto completo; si falla, queda sin esos datos.
async function completarItem(item: ItemCarritoApi, proveedores: ProveedorApi[]) {
    try {
        const respuesta = await fetchConLimite(URL_PRODUCTOS + "/" + item.itemId)
        if (respuesta.ok) {
            const productoApi: ProductoApi = await respuesta.json()
            const proveedor = proveedores.find((p) => p.id === productoApi.proveedorId)
            const nombreProveedor = proveedor ? proveedor.nombre : ""
            return aProductoCarrito(productoApi, nombreProveedor, item.cantidad)
        }
    } catch (error) {
        console.error("No se pudo completar un producto del carrito:", error)
    }
    // Sin los datos completos: lo mostramos igual, con lo que trae la API.
    const basico: Producto = {
        id: item.itemId,
        nombre: item.itemName,
        productor: "",
        precio: item.unitPrice,
        meta: "",
        imagen: "",
        cantidad: item.cantidad,
    }
    return basico
}

// Al iniciar sesión: junta el carrito del navegador ("local") con el de la cuenta ("items" de la API).
// - Si un producto está en los dos, queda la cantidad MAYOR (para no perder unidades ni duplicarlas).
// - Si solo está en uno de los dos, se agrega.
// Devuelve dos listas: "deLaCuenta" (cómo estaba en la API) y "unida" (cómo debe quedar).
// Con esas dos, sincronizarCarrito sube a la API lo que le falta.
async function unirCarritos(local: Producto[], items: ItemCarritoApi[]) {
    // Los productores, para poner el nombre en los productos que vienen solo de la cuenta.
    let proveedores: ProveedorApi[] = []
    try {
        const respuesta = await fetchConLimite(URL_PROVEEDORES)
        if (respuesta.ok) {
            proveedores = await respuesta.json()
        }
    } catch (error) {
        console.error("No se pudieron pedir los productores:", error)
    }

    const deLaCuenta: Producto[] = []
    for (const item of items) {
        const enLocal = buscarEnLista(local, item.itemId)
        if (enLocal) {
            // Ya tenemos sus datos completos en el navegador: solo copiamos la cantidad de la cuenta.
            deLaCuenta.push({ ...enLocal, cantidad: item.cantidad })
        } else {
            deLaCuenta.push(await completarItem(item, proveedores))
        }
    }

    // Partimos de la cuenta y le sumamos lo del navegador.
    const unida: Producto[] = [...deLaCuenta]
    for (const producto of local) {
        const posicion = unida.findIndex((p) => p.id === producto.id)
        if (posicion === -1) {
            unida.push(producto)
        } else if (producto.cantidad > unida[posicion].cantidad) {
            unida[posicion] = { ...unida[posicion], cantidad: producto.cantidad }
        }
    }
    return { deLaCuenta: deLaCuenta, unida: unida }
}

export { pedirCarrito, sincronizarCarrito, unirCarritos }
export type { ItemCarritoApi }
