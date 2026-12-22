// RESUMEN: "Pedidos recientes" del Resumen de Mi cuenta (Figma C1): las 2 últimas compras
// (cada una con TarjetaPedido) y el botón "Ver todos mis pedidos".
// Los pedidos vienen de la API (la página Resumen los pide). Sin compras muestra un mensaje y un botón al catálogo.
import { Link } from "react-router"
import type { PedidoResumenApi } from "../../datos/pedidos_api"
import { TarjetaPedido } from "./tarjeta_pedido"
import "../estilos/estilos.css"
import "./cuenta.css"

type PedidosRecientesProps = {
    pedidos: PedidoResumenApi[]  // las últimas compras, la más nueva primero
    token: string                // cada tarjeta pide sus productos a la API
}

function PedidosRecientes({ pedidos, token }: PedidosRecientesProps) {
    return (
      <section className="pedidos-recientes">
        <div className="encabezado-pedidos-recientes">
          <h2>Pedidos recientes</h2>
          <p>Tus últimas compras</p>
        </div>

        {/* Sin compras: mensaje y botón para ir a comprar */}
        {pedidos.length === 0 && (
          <div className="tarjeta-pedido sin-pedidos">
            <p>Aún no tienes pedidos.</p>
            <Link to="/catalogo" className="boton boton-secundario boton-mis-datos">Explorar productos</Link>
          </div>
        )}

        {pedidos.map((pedido) => (
          <TarjetaPedido key={pedido.id} pedido={pedido} token={token}></TarjetaPedido>
        ))}

        {pedidos.length > 0 && (
          <Link to="/cuenta/pedidos" className="boton boton-secundario boton-mis-datos">Ver todos mis pedidos</Link>
        )}
      </section>
    )
}

export {PedidosRecientes}
