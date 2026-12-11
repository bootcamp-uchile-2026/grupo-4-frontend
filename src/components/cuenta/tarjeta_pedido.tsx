// RESUMEN: tarjeta de un pedido (Figma "Card de pedido desktop"): número, estado, fecha, productos,
// 2 fotos, total y "Ver detalle". La usan el Resumen de Mi cuenta y la página "Mis pedidos".
import { Link } from "react-router"
import type { Pedido } from "../../datos/carrito"
import { formatoPrecio } from "../carrito/formato_precio"
import "../estilos/estilos.css"
import "./cuenta.css"
// Ícono descargado del Figma
import iconoChevron from "../../assets/iconos/chevron-derecha-verde.svg"

type TarjetaPedidoProps = {
    pedido: Pedido
}

function TarjetaPedido({ pedido }: TarjetaPedidoProps) {
    // Los productos separados por coma. Si compró más de 1 unidad, agregamos "×2", "×3"...
    // Ej: "Queso maduro, Mermelada de frutillas ×2"
    const nombres: string[] = []
    for (const producto of pedido.productos) {
        if (producto.cantidad > 1) {
            nombres.push(producto.nombre + " ×" + producto.cantidad)
        } else {
            nombres.push(producto.nombre)
        }
    }
    let descripcion = nombres.join(", ")
    // Los pedidos viejos no tienen fecha: en ese caso solo mostramos los productos.
    if (pedido.fecha) {
        descripcion = pedido.fecha + " · " + descripcion
    }

    // Solo las 2 primeras fotos (slice(0, 2) = los elementos 0 y 1).
    const fotos = pedido.productos.slice(0, 2)

    return (
      <article className="tarjeta-pedido">
        <div className="textos-pedido">
          <div className="encabezado-pedido">
            <h3>Pedido #{pedido.numero}</h3>
            {/* Los pedidos se guardan en el navegador y no tienen estado:
                todos se muestran "En preparación" (badge Neutro del Figma).
                badge-estado: la misma etiqueta con punto que usa "Mi suscripción". */}
            <span className="badge-estado badge-preparacion">En preparación</span>
          </div>
          <p className="descripcion-pedido">{descripcion}</p>
        </div>

        <div className="fotos-pedido">
          {fotos.map((producto) => (
            // alt="" porque los nombres ya están escritos al lado
            <div key={producto.id} className="foto-pedido">
              {producto.imagen && <img src={producto.imagen} alt="" />}
            </div>
          ))}
        </div>

        <div className="total-pedido">
          <span>Total</span>
          <strong>{formatoPrecio(pedido.total)}</strong>
        </div>

        {/* Lleva al detalle: /cuenta/pedidos/48201 */}
        <Link to={"/cuenta/pedidos/" + pedido.numero} className="ver-detalle-pedido">
          Ver detalle
          <img src={iconoChevron} alt="" width="16" height="16" />
        </Link>
      </article>
    )
}

export {TarjetaPedido}
