// RESUMEN: "Pedidos recientes" del Resumen de Mi cuenta (Figma C1): las 2 últimas compras
// (cada una con TarjetaPedido) y el botón "Ver todos mis pedidos".
// Sin compras muestra un mensaje y un botón al catálogo.
import { Link } from "react-router"
import type { Pedido } from "../../datos/carrito"
import { TarjetaPedido } from "./tarjeta_pedido"
import "../estilos/estilos.css"
import "./cuenta.css"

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

        {recientes.map((pedido) => (
          <TarjetaPedido key={pedido.numero} pedido={pedido}></TarjetaPedido>
        ))}

        {recientes.length > 0 && (
          <Link to="/cuenta/pedidos" className="boton boton-secundario boton-mis-datos">Ver todos mis pedidos</Link>
        )}
      </section>
    )
}

export {PedidosRecientes}
