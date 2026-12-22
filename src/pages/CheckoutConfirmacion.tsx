// RESUMEN: página /checkout/confirmacion/:id, la "Confirmación compra" del checkout (Figma Flujo 7: "12. Confirmación compra").
// Muestra "¡Bacán! Tu compra ya va camino a tu mesa", el número de pedido, cuándo llega
// y el detalle (entrega estimada, dirección, código de seguimiento y total pagado).
// "Volver al inicio" va en café, como en el Figma. Lleva a /tienda (el Inicio de la tienda; "/" es la portada).
// Desde dic 2026 los datos vienen de la API (la compra es de verdad y necesita sesión):
// GET /confirmacion-compra/{id} (entrega estimada, dirección, seguimiento) y GET /historial-pedidos/{id}/detalle
// (total pagado). Así la página funciona aunque se recargue.
// Ya no se ofrece "Crear mi cuenta": para comprar hay que haber iniciado sesión.
import { useEffect, useState } from "react"
import { Link, useParams } from "react-router"

import { Footer } from "../components/footer/footer"
import { formatoPrecio } from "../components/carrito/formato_precio"
import { pedirConfirmacion, pedirDetallePedido } from "../datos/pedidos_api"
import type { ConfirmacionApi } from "../datos/pedidos_api"
import type { Usuario } from "../datos/usuario"
import iconoExito from "../assets/iconos/compra-exitosa.svg"
import "../components/checkout/checkout.css"

type CheckoutConfirmacionProps = {
    usuario: Usuario | null
}

// Lo que llegó de la API, con el id del pedido que se pidió (para saber si es el de esta página).
type ConfirmacionCargada = {
    id: number
    confirmacion: ConfirmacionApi | null
    total: number
    error: string
}

function CheckoutConfirmacion({ usuario }: CheckoutConfirmacionProps) {
    // useParams lee la parte variable de la dirección. En "/checkout/confirmacion/12" nos da { id: "12" }.
    const { id } = useParams()
    const idPedido = Number(id) || 0
    const token = usuario ? usuario.token : ""
    const [cargada, setCargada] = useState<ConfirmacionCargada>({ id: 0, confirmacion: null, total: 0, error: "" })

    // Pedimos la confirmación y el total del pedido.
    useEffect(() => {
        if (token === "" || idPedido === 0) {
            return
        }
        async function cargar() {
            try {
                const confirmacion = await pedirConfirmacion(token, idPedido)
                const pedido = await pedirDetallePedido(token, idPedido)
                setCargada({ id: idPedido, confirmacion: confirmacion, total: pedido.totalPrice, error: "" })
            } catch (error) {
                console.error("Error al cargar la confirmación:", error)
                const mensaje = error instanceof Error ? error.message : "No pudimos cargar tu compra."
                setCargada({ id: idPedido, confirmacion: null, total: 0, error: mensaje })
            }
        }
        cargar()
    }, [token, idPedido])

    // Sin sesión, o con un número que no sirve, o si la API falló: avisamos.
    const cargando = token !== "" && idPedido !== 0 && cargada.id !== idPedido
    const confirmacion = cargada.id === idPedido ? cargada.confirmacion : null
    if (cargando) {
        return (
            <>
            <main className="contenedor confirmacion-compra" aria-busy="true">
              <p className="confirmacion-detalle-texto">Cargando tu compra...</p>
            </main>
            <Footer></Footer>
            </>
        )
    }
    if (!confirmacion) {
        return (
            <>
            <main className="contenedor confirmacion-compra">
              <h1>No encontramos esta compra</h1>
              <p className="confirmacion-detalle-texto">
                {token === "" ? "Inicia sesión para ver tus compras." : cargada.error || "Revisa el número del pedido o vuelve a la tienda."}
              </p>
              <Link to="/catalogo" className="boton boton-primario boton-bloque boton-confirmacion">Ver productos</Link>
            </main>
            <Footer></Footer>
            </>
        )
    }

    return (
        <>
        <main className="contenedor confirmacion-compra">
          <div className="icono-confirmacion">
            <img src={iconoExito} alt="" width="44" height="44" />
          </div>

          <h1>¡Bacán! Tu compra ya va camino a tu mesa</h1>
          <p className="numero-confirmacion">Pedido #{confirmacion.numeroPedido}</p>

          <div className="mensaje-confirmacion">
            <p>{confirmacion.mensaje}</p>
            <p>{confirmacion.detalleEmail}</p>
          </div>

          {/* Detalle: "nombre → valor" en filas (dt = el nombre, dd = el valor) */}
          <dl className="detalle-confirmacion">
            <div className="fila-confirmacion">
              <dt>Entrega estimada</dt>
              <dd>{confirmacion.entregaEstimada}</dd>
            </div>
            <div className="fila-confirmacion">
              <dt>Dirección</dt>
              <dd>{confirmacion.direccion}</dd>
            </div>
            {/* El código de seguimiento no existe en retiro en tienda (null) */}
            {confirmacion.codigoSeguimiento && (
              <div className="fila-confirmacion">
                <dt>Código de seguimiento</dt>
                <dd>{confirmacion.codigoSeguimiento}</dd>
              </div>
            )}
            {confirmacion.descuentoDespacho > 0 && (
              <div className="fila-confirmacion">
                <dt>Descuento de tu suscripción</dt>
                <dd>−{formatoPrecio(confirmacion.descuentoDespacho)}</dd>
              </div>
            )}
            <div className="fila-confirmacion">
              <dt>Total pagado</dt>
              <dd>{formatoPrecio(cargada.total)}</dd>
            </div>
          </dl>

          <Link to={"/cuenta/pedidos/" + idPedido} className="boton boton-primario boton-bloque boton-confirmacion">
            Ver mi pedido
          </Link>
          <Link to="/tienda" className="boton boton-terciario boton-volver-confirmacion">Volver al inicio</Link>
        </main>

        <Footer></Footer>
        </>
    )
}

export { CheckoutConfirmacion }
