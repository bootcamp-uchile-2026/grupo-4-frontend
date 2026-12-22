// RESUMEN: forma de los productos del carrito y de los pedidos, y la función que convierte
// un producto de la API en un producto del carrito (aProductoCarrito).
import { fotoPrincipal } from "./api"
import type { ProductoApi } from "./api"
import { nombreConservacion, esConservacionFria } from "./conservacion"

// Forma de cada producto DENTRO del carrito: una copia de los datos al momento de agregarlo.
// La usan varias páginas (Carrito, Checkout y Mi cuenta), por eso vive en su propio archivo.
type Producto = {
    id: number          // el id del producto en la API (para el enlace a su página)
    nombre: string
    productor: string   // el nombre del productor, ya escrito
    precio: number      // precio final (con descuento si tiene)
    meta: string        // ej: "❄️ Refrigerado" (texto viejo con emoji; lo dejamos por los carritos ya guardados)
    // Cómo se conserva, sin emoji, tal como lo manda la API: "AMBIENTE", "REFRIGERADO" o "CONGELADO"
    // (los carritos antiguos tienen "Ambiente", "Refrigerado"...). Lo usa el chip del carrito.
    // El "?" lo hace opcional: los carritos guardados ANTES de este cambio no lo tienen (ver conservacionDe).
    conservacion?: string
    imagen: string      // dirección de la foto principal
    cantidad: number
}

// Forma que tiene un pedido: se crea al confirmar una compra
// y se muestra después en "Mi cuenta".
type Pedido = {
    numero: number          // ej: 48201
    entrega: string         // rango de fechas de entrega, ej: "22 – 24 ago"
    productos: Producto[]   // lo que se compró
    total: number
    nombre: string
    email: string
    direccion: string
    // Día de la compra, ej: "22 ago 2026". Lo muestra "Pedidos recientes" en Mi cuenta.
    // El "?" lo hace opcional: los pedidos guardados ANTES de este cambio no lo tienen.
    fecha?: string
    // Desde el checkout del Flujo 7: id del despacho ("estandar" o "express") y cómo pagó
    // (ej: "Visa terminada en 4242"). Opcionales: los pedidos más viejos no los tienen.
    despacho?: string
    metodoPago?: string
    region?: string     // ej: "Región Metropolitana" (la dirección de arriba no la incluye)
}

// Forma de la función "agregar al carrito" que App pasa a las páginas.
// Le ponemos nombre para no repetir "(producto: ProductoApi, ...) => void" en cada archivo.
type AgregarAlCarrito = (producto: ProductoApi, nombreProveedor: string, cantidad: number) => void

// Convierte un producto de la API en un producto del carrito.
// Guardamos una COPIA de los datos: así el carrito no depende de volver a preguntarle a la API.
function aProductoCarrito(producto: ProductoApi, nombreProveedor: string, cantidad: number) {
    // Si tiene descuento, se cobra el precio rebajado.
    let precio = producto.precio
    if (producto.descuento > 0) {
        precio = producto.precioDescuento
    }

    // Ícono según cómo se conserva: ambiente o frío (refrigerado / congelado).
    let icono = "🌡️"
    if (esConservacionFria(producto.tipoConservacion)) {
        icono = "❄️"
    }

    const nuevo: Producto = {
        id: producto.id,
        nombre: producto.nombre,
        productor: nombreProveedor,
        precio: Math.round(precio),       // Math.round redondea: 2327,5 → 2328 (no hay medio peso)
        meta: icono + " " + nombreConservacion(producto.tipoConservacion),   // ej: "❄️ Refrigerado"
        conservacion: producto.tipoConservacion,
        imagen: fotoPrincipal(producto),
        cantidad: cantidad,
    }
    return nuevo
}

// Devuelve cómo se conserva un producto del carrito (ej: "REFRIGERADO", o "Refrigerado" en carritos antiguos).
// Los productos agregados antes de este cambio solo tienen "meta" (ej: "❄️ Refrigerado"):
// en ese caso sacamos el emoji y nos quedamos con la palabra (la última del texto).
function conservacionDe(producto: Producto) {
    if (producto.conservacion) {
        return producto.conservacion
    }
    const palabras = producto.meta.trim().split(" ")
    return palabras[palabras.length - 1]
}

export type {Producto, Pedido, AgregarAlCarrito}
export {aProductoCarrito, conservacionDe}
