// RESUMEN: tarjeta de un pedido (Figma "Card de pedido desktop"): número, estado, fecha, productos,
// 2 fotos, total y "Ver detalle". La usan el Resumen de Mi cuenta y la página "Mis pedidos".
// Desde dic 2026 los pedidos vienen de la API: la lista trae número, estado, fecha y total;
// los nombres de los productos los pide esta tarjeta (GET /historial-pedidos/{id}/detalle)
// y las 2 fotos, con GET /productos/{id}. Mientras llegan, se ven "N productos" y los cuadros grises.
import { useEffect, useState } from "react"
import { Link } from "react-router"
import { formatoPrecio } from "../carrito/formato_precio"
import { pedirDetallePedido, completarProductos, textoEstado, claseEstado, fechaPedido } from "../../datos/pedidos_api"
import type { PedidoResumenApi, ItemPedidoApi } from "../../datos/pedidos_api"
import "../estilos/estilos.css"
import "./cuenta.css"
// Ícono descargado del Figma
import iconoChevron from "../../assets/iconos/chevron-derecha-verde.svg"

type TarjetaPedidoProps = {
    pedido: PedidoResumenApi
    token: string
}

// Lo que pide la tarjeta: los productos (con nombre y cantidad) y las fotos de los 2 primeros.
type DetalleTarjeta = {
    items: ItemPedidoApi[]
    fotos: string[]
}

function TarjetaPedido({ pedido, token }: TarjetaPedidoProps) {
    // null = todavía no llega (o falló: en ese caso la tarjeta se queda con lo de la lista).
    const [detalle, setDetalle] = useState<DetalleTarjeta | null>(null)

    useEffect(() => {
        async function cargar() {
            try {
                const completo = await pedirDetallePedido(token, pedido.id)
                // Solo los 2 primeros productos: son las fotos que se muestran.
                const primeros = await completarProductos(completo.items.slice(0, 2), false)
                const fotos = primeros.map((producto) => producto.imagen)
                setDetalle({ items: completo.items, fotos: fotos })
            } catch (error) {
                console.error("No se pudo cargar el detalle del pedido " + pedido.id + ":", error)
            }
        }
        cargar()
    }, [token, pedido.id])

    // Los productos separados por coma. Si compró más de 1 unidad, agregamos "×2", "×3"...
    // Ej: "22 ago 2026 · Queso maduro, Mermelada de frutillas ×2". Mientras no llegan: "3 productos".
    let textoProductos = pedido.totalItems + (pedido.totalItems === 1 ? " producto" : " productos")
    if (detalle) {
        const nombres: string[] = []
        for (const item of detalle.items) {
            if (item.cantidad > 1) {
                nombres.push(item.productoNombre + " ×" + item.cantidad)
            } else {
                nombres.push(item.productoNombre)
            }
        }
        textoProductos = nombres.join(", ")
    }
    const descripcion = fechaPedido(pedido.fechaCreacion) + " · " + textoProductos

    // Las 2 fotos: mientras no llegan, 2 cuadros grises (la clase foto-pedido ya tiene fondo gris).
    let fotos = ["", ""]
    if (detalle) {
        fotos = detalle.fotos
    }

    return (
      <article className="tarjeta-pedido">
        <div className="textos-pedido">
          <div className="encabezado-pedido">
            <h3>Pedido #{pedido.id}</h3>
            {/* badge-estado: la misma etiqueta con punto que usa "Mi suscripción". El color depende del estado. */}
            <span className={claseEstado(pedido.estado)}>{textoEstado(pedido.estado)}</span>
          </div>
          <p className="descripcion-pedido">{descripcion}</p>
        </div>

        <div className="fotos-pedido">
          {fotos.map((foto, indice) => (
            // alt="" porque los nombres ya están escritos al lado. key = posición (las fotos no tienen id).
            <div key={indice} className="foto-pedido">
              {foto !== "" && <img src={foto} alt="" />}
            </div>
          ))}
        </div>

        <div className="total-pedido">
          <span>Total</span>
          <strong>{formatoPrecio(pedido.totalPrice)}</strong>
        </div>

        {/* Lleva al detalle: /cuenta/pedidos/12 */}
        <Link to={"/cuenta/pedidos/" + pedido.id} className="ver-detalle-pedido">
          Ver detalle
          <img src={iconoChevron} alt="" width="16" height="16" />
        </Link>
      </article>
    )
}

export {TarjetaPedido}
