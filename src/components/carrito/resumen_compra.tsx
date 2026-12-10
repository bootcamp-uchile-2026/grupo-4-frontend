// RESUMEN: caja "Resumen" a la derecha del carrito (Figma "Resumen del pedido/Desktop").
// Muestra cada producto con su miniatura, el subtotal, el envío, el total y el botón "Ir al checkout".
// Recibe la lista completa de productos para que el Checkout (Flujo 7) también pueda usarla.
import "../estilos/estilos.css"
import "./carrito.css"
import { formatoPrecio } from "./formato_precio"
import { Link } from "react-router"
import type { Producto } from "../../datos/carrito"

type ResumenCompraProps = {
    productos: Producto[]   // lo que hay en el carrito
}

function ResumenCompra({ productos }: ResumenCompraProps) {
    // Sumamos precio × cantidad de cada producto.
    let subtotal = 0
    for (const producto of productos) {
        subtotal += producto.precio * producto.cantidad
    }

    return(
      <aside className="resumen-carrito" aria-labelledby="titulo-resumen-carrito">
        <h2 id="titulo-resumen-carrito" className="titulo-resumen-carrito">Resumen</h2>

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
          <span>Se calcula en el siguiente paso</span>
        </div>

        <hr className="divisor-resumen-carrito" />

        <div className="total-resumen-carrito">
          <span>Total</span>
          <strong>{formatoPrecio(subtotal)}</strong>
        </div>
        <p className="nota-impuestos">Impuestos incluidos</p>

        <Link to="/checkout" className="boton boton-primario boton-bloque boton-checkout">Ir al checkout</Link>
      </aside>
    )
}

export {ResumenCompra}
