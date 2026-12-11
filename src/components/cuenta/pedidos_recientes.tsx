// RESUMEN: "Pedidos recientes" del Resumen de Mi cuenta (Figma C1, "Card de pedido desktop"):
// las 2 últimas compras con su número, estado, fecha, productos, 2 fotos y el total.
// Sin compras muestra un mensaje y un botón al catálogo.
import { Link } from "react-router"
import type { Pedido } from "../../datos/carrito"
import { formatoPrecio } from "../carrito/formato_precio"
import "../estilos/estilos.css"
import "./cuenta.css"
// Ícono descargado del Figma
import iconoChevron from "../../assets/iconos/chevron-derecha-verde.svg"

type PedidosRecientesProps = {
    pedidos: Pedido[]  // todas las compras, la más nueva al final
}

// Cuántos pedidos mostrar en el Resumen (el Figma muestra 2).
const CANTIDAD_RECIENTES = 2

function PedidosRecientes({ pedidos }: PedidosRecientesProps) {
    // Armamos la lista de los más nuevos primero.
    // Recorremos desde el último pedido hacia atrás, hasta juntar 2.
    const recientes: Pedido[] = []
    for (let i = pedidos.length - 1; i >= 0; i--) {
        if (recientes.length < CANTIDAD_RECIENTES) {
            recientes.push(pedidos[i])
        }
    }

    return (
      <section className="pedidos-recientes">
        <div className="encabezado-pedidos-recientes">
          <h2>Pedidos recientes</h2>
          <p>Tus últimas compras</p>
        </div>

        {/* Sin compras: mensaje y botón para ir a comprar */}
        {recientes.length === 0 && (
          <div className="tarjeta-pedido sin-pedidos">
            <p>Aún no tienes pedidos.</p>
            <Link to="/catalogo" className="boton boton-secundario boton-mis-datos">Explorar productos</Link>
          </div>
        )}

        {recientes.map((pedido) => {
            // Los nombres de los productos separados por coma: "Queso maduro, Mermelada..."
            const nombres: string[] = []
            for (const producto of pedido.productos) {
                nombres.push(producto.nombre)
            }
            let descripcion = nombres.join(", ")
            // Los pedidos viejos no tienen fecha: en ese caso solo mostramos los productos.
            if (pedido.fecha) {
                descripcion = pedido.fecha + " · " + descripcion
            }

            // Solo las 2 primeras fotos (slice(0, 2) = los elementos 0 y 1).
            const fotos = pedido.productos.slice(0, 2)

            return (
              <article key={pedido.numero} className="tarjeta-pedido">
                <div className="textos-pedido">
                  <div className="encabezado-pedido">
                    <h3>Pedido #{pedido.numero}</h3>
                    {/* Los pedidos se guardan en el navegador y no tienen estado:
                        todos se muestran "En preparación" (badge Neutro del Figma). */}
                    {/* badge-estado: la misma etiqueta con punto que usa "Mi suscripción" */}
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

                {/* Pendiente: la página "Detalle del pedido" (Figma C3) todavía no existe */}
                <a href="#mis-pedidos" className="ver-detalle-pedido">
                  Ver detalle
                  <img src={iconoChevron} alt="" width="16" height="16" />
                </a>
              </article>
            )
        })}

        {/* Pendiente: la página "Mis pedidos" (Figma C2) todavía no existe */}
        {recientes.length > 0 && (
          <a href="#mis-pedidos" className="boton boton-secundario boton-mis-datos">Ver todos mis pedidos</a>
        )}
      </section>
    )
}

export {PedidosRecientes}
