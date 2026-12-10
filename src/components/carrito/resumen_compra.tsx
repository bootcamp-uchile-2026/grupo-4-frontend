// RESUMEN: caja "Resumen" a la derecha del carrito (Figma "Resumen del pedido/Desktop").
// Muestra cada producto con su miniatura, el subtotal, el envío, el total y el botón "Ir al checkout".
// Recibe la lista completa de productos para que el Checkout (Flujo 7) también pueda usarla:
// ahí se llama "Resumen del pedido", no lleva botón y el envío cambia según el paso.
import "../estilos/estilos.css"
import "./carrito.css"
import { formatoPrecio } from "./formato_precio"
import { Link } from "react-router"
import type { Producto } from "../../datos/carrito"

// Los props con "?" son opcionales. Si no se pasan, se usa el valor después del "=" (ver la función).
type ResumenCompraProps = {
    productos: Producto[]   // lo que hay en el carrito
    titulo?: string         // "Resumen" en el carrito, "Resumen del pedido" en el checkout
    costoEnvio?: number     // sin pasar = todavía no se sabe (se muestra textoEnvio)
    textoEnvio?: string     // lo que dice al lado de "Envío" mientras no hay costo
    mostrarBoton?: boolean  // true = botón "Ir al checkout" (solo en el carrito)
}

function ResumenCompra({
    productos,
    titulo = "Resumen",
    costoEnvio,
    textoEnvio = "Se calcula en el siguiente paso",
    mostrarBoton = true,
}: ResumenCompraProps) {
    // Sumamos precio × cantidad de cada producto.
    let subtotal = 0
    for (const producto of productos) {
        subtotal += producto.precio * producto.cantidad
    }

    // Si ya sabemos el costo del envío, lo sumamos al total. Si no (undefined), el total es el subtotal.
    const total = costoEnvio === undefined ? subtotal : subtotal + costoEnvio

    return(
      <aside className="resumen-carrito" aria-labelledby="titulo-resumen-carrito">
        <h2 id="titulo-resumen-carrito" className="titulo-resumen-carrito">{titulo}</h2>

        {/* Una fila por producto: miniatura | nombre y cantidad | precio */}
        <ul className="lista-resumen-carrito">
          {productos.map((producto) => (
            <li key={producto.id} className="fila-producto-resumen">
              <span className="miniatura-resumen">
                {/* alt="": la foto es decorativa, el nombre ya está escrito al lado */}
                {producto.imagen && <img src={producto.imagen} alt="" />}
              </span>
              <span className="detalle-resumen">
                <span className="nombre-resumen">{producto.nombre}</span>
                <span className="cantidad-resumen">Cantidad: {producto.cantidad}</span>
              </span>
              <span className="precio-resumen">{formatoPrecio(producto.precio * producto.cantidad)}</span>
            </li>
          ))}
        </ul>

        <hr className="divisor-resumen-carrito" />

        <div className="linea-resumen-carrito">
          <span>Subtotal</span>
          <span>{formatoPrecio(subtotal)}</span>
        </div>
        <div className="linea-resumen-carrito">
          <span>Envío</span>
          <span>{costoEnvio === undefined ? textoEnvio : formatoPrecio(costoEnvio)}</span>
        </div>

        <hr className="divisor-resumen-carrito" />

        <div className="total-resumen-carrito">
          <span>Total</span>
          <strong>{formatoPrecio(total)}</strong>
        </div>
        <p className="nota-impuestos">Impuestos incluidos</p>

        {mostrarBoton && (
          <Link to="/checkout" className="boton boton-primario boton-bloque boton-checkout">Ir al checkout</Link>
        )}
      </aside>
    )
}

export {ResumenCompra}
