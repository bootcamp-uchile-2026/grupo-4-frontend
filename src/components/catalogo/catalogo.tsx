// RESUMEN: piezas del catálogo según el Figma "2. Productos: todos":
// - CabeceraCatalogo: la barra de arriba ("11 productos" y el selector "Ordenar").
// - TarjetaProductoApi: la tarjeta de cada producto (foto, nombre, productor, estrellas, precio, ♡ y 🛒).
//   El 🛒 agrega 1 unidad sin cambiar de página y se ve relleno si el producto ya está en el carrito (Flujo 5).
//   Si el producto no tiene stock ("disponible": false en la API), el 🛒 queda desactivado (gris):
//   la API no deja guardarlo en el carrito de la cuenta. Este estado no está en el Figma.
// No piden nada a la API: solo muestran lo que les pasa la página.
import { fotoPrincipal } from "../../datos/api"      // dirección completa de la foto principal
import type { ProductoApi } from "../../datos/api"  // forma de un producto de la API
import type { AgregarAlCarrito } from "../../datos/carrito"
import type { MarcarFavorito } from "../../datos/favoritos"
import { Link } from "react-router"
import { Estrellas } from "./estrellas"
import iconoCorazon from "../../assets/iconos/corazon.svg"
import iconoCarrito from "../../assets/iconos/carrito.svg"
import iconoCarritoLleno from "../../assets/iconos/carrito-lleno.svg"
import "../estilosPLP/estilosPLP.css"
import "./tarjeta_producto.css"
import { formatoPrecio } from "../carrito/formato_precio"  // convierte 5000 en "$5.000"

type CabeceraCatalogoProps = {
    cantidad: number                          // cuántos productos pasaron los filtros
    orden: string                             // el orden elegido, ej: "precio-menor"
    onCambiarOrden: (orden: string) => void   // se llama al elegir otra opción del selector
    cargando?: boolean                        // true = aún no llegan los productos: barra gris en vez de "0 productos"
}

// Opciones del selector "Ordenar": valor (lo que va en la URL) y texto (lo que se ve).
// "Mejor evaluados" va primero porque es el orden por defecto del Figma.
const opcionesOrden = [
    { valor: "mejor-evaluados", texto: "Mejor evaluados" },
    { valor: "precio-menor", texto: "Precio: menor a mayor" },
    { valor: "precio-mayor", texto: "Precio: mayor a menor" },
    { valor: "nombre", texto: "Nombre: A a Z" },
]

function CabeceraCatalogo({ cantidad, orden, onCambiarOrden, cargando = false }: CabeceraCatalogoProps) {
    return(
        <div className="cabecera-catalogo">
      {/* Mientras carga: barra gris (Figma "2.0 Productos: cargando"). Si no, "11 productos". */}
      {cargando
        ? <span className="esqueleto esqueleto-cantidad" aria-hidden="true"></span>
        : <p className="cantidad-productos">{cantidad} {cantidad === 1 ? "producto" : "productos"}</p>}

      <label className="selector-orden">
        {/* sr-only: el texto "Ordenar por" no se ve, pero lo leen los lectores de pantalla */}
        <span className="sr-only">Ordenar por</span>
        {/* evento.target.value = el "value" de la opción elegida */}
        <select className="campo-select" value={orden} onChange={(evento) => onCambiarOrden(evento.target.value)}>
          {opcionesOrden.map((opcion) => (
            <option key={opcion.valor} value={opcion.valor}>{opcion.texto}</option>
          ))}
        </select>
      </label>
    </div>
    )
}

type TarjetaProductoApiProps = {
    producto: ProductoApi      // el producto (de la API) que muestra esta tarjeta
    nombreProveedor: string    // el nombre de quien lo hace, ej: "Mermeladas del Valle"
    esFavorito: boolean        // true = el ♡ sale marcado
    enCarrito: boolean         // true = ya está en el carrito: el 🛒 sale relleno
    onFavorito: MarcarFavorito            // viene de App: se llama al apretar el ♡
    onAgregarAlCarrito: AgregarAlCarrito  // viene de App: se llama al apretar el 🛒
}

// Tarjeta de un producto que viene de la API (Figma "Card productos desktop").
function TarjetaProductoApi({ producto, nombreProveedor, esFavorito, enCarrito, onFavorito, onAgregarAlCarrito }: TarjetaProductoApiProps) {
    // La foto principal del producto ("" si todavía no tiene fotos).
    const foto = fotoPrincipal(producto)
    // Si tiene descuento (mayor a 0) se cobra el precio rebajado; si no, el normal.
    const tieneDescuento = producto.descuento > 0
    const precio = tieneDescuento ? producto.precioDescuento : producto.precio

    return (
        <article className="tarjeta-producto">
            {/* `/producto/${producto.id}` arma la dirección con el id. Ej: "/producto/8" */}
            <Link to={`/producto/${producto.id}`} className="imagen-placeholder foto-producto">
                {/* Si tiene foto la mostramos; si no, el cuadro gris con un aviso */}
                {foto ? <img src={foto} alt={producto.nombre} /> : "Sin foto"}
            </Link>
            <div className="tarjeta-producto-cuerpo">
                <h3><Link to={`/producto/${producto.id}`}>{producto.nombre}</Link></h3>
                <p className="productor">{nombreProveedor}</p>
                <Estrellas valoracion={producto.valoracion}></Estrellas>
                <div className="pie-tarjeta-producto">
                    <p className="precio">
                        {formatoPrecio(precio)}
                        {/* Con descuento mostramos también el precio de antes, tachado (<s>) */}
                        {tieneDescuento && <s className="precio-anterior">{formatoPrecio(producto.precio)}</s>}
                    </p>
                    <div className="acciones-tarjeta">
                        {/* ♡ Favorito. aria-pressed le dice al lector de pantalla si está marcado o no.
                            La clase "activo" lo pinta con un círculo verde cuando ya es favorito. */}
                        <button
                            type="button"
                            className={esFavorito ? "boton-accion-tarjeta activo" : "boton-accion-tarjeta"}
                            aria-label={esFavorito ? "Quitar de favoritos" : "Agregar a favoritos"}
                            aria-pressed={esFavorito}
                            onClick={() => onFavorito(producto.id)}
                        >
                            <img src={iconoCorazon} alt="" />
                        </button>
                        {/* 🛒 Carrito: agrega 1 unidad y nos quedamos en la página (App muestra el aviso).
                            Si ya está en el carrito, el ícono sale relleno; apretarlo suma 1 más.
                            Sin stock: desactivado, y "title" muestra "Sin stock" al pasar el mouse. */}
                        <button
                            type="button"
                            className="boton-accion-tarjeta"
                            aria-label={producto.disponible
                                ? (enCarrito ? "Agregar otra unidad de " : "Agregar ") + producto.nombre + " al carrito"
                                : producto.nombre + " sin stock"}
                            title={producto.disponible ? undefined : "Sin stock"}
                            disabled={!producto.disponible}
                            onClick={() => onAgregarAlCarrito(producto, nombreProveedor, 1)}
                        >
                            <img src={enCarrito ? iconoCarritoLleno : iconoCarrito} alt="" />
                        </button>
                    </div>
                </div>
            </div>
        </article>
    )
}

export {CabeceraCatalogo, TarjetaProductoApi}
