// RESUMEN: página /checkout/confirmacion/:numero, la "Confirmación compra" del checkout (Figma Flujo 7: "12. Confirmación compra").
// Muestra "¡Bacán! Tu compra ya va camino a tu mesa", el número de pedido, en cuántos días llega
// y el detalle (entrega estimada, dirección, despacho y total pagado).
// "Volver al inicio" va en café, como en el Figma. Lleva a /tienda (el Inicio de la tienda; "/" es la portada).
// Si compró como invitado y marcó "Crear una cuenta con estos datos" en el paso 1, le ofrecemos crearla aquí.
// El pedido se busca por su número en la lista de pedidos guardados, así la página funciona aunque se recargue.
import { useState } from "react"
import { Link, useParams } from "react-router"

import { ModalAcceso } from "../components/cuenta/modal_acceso"
import { Footer } from "../components/footer/footer"
import { formatoPrecio } from "../components/carrito/formato_precio"
import { buscarDespacho, textoDiasDespacho } from "../datos/checkout"
import type { BorradorCheckout } from "../datos/checkout"
import type { Pedido } from "../datos/carrito"
import type { Usuario } from "../datos/usuario"
import iconoExito from "../assets/iconos/compra-exitosa.svg"
import "../components/checkout/checkout.css"

type CheckoutConfirmacionProps = {
    pedidos: Pedido[]
    usuario: Usuario | null                       // null = compró como invitado
    borrador: BorradorCheckout                    // para saber si marcó "Crear una cuenta con estos datos"
    onSesionIniciada: (usuario: Usuario) => void  // si crea su cuenta desde aquí
}

function CheckoutConfirmacion({ pedidos, usuario, borrador, onSesionIniciada }: CheckoutConfirmacionProps) {
    // useParams lee la parte variable de la dirección. En "/checkout/confirmacion/48201" nos da { numero: "48201" }.
    const { numero } = useParams()
    // true = se ve el modal "Crear cuenta".
    const [modalAbierto, setModalAbierto] = useState(false)

    // Buscamos el pedido. Number("48201") convierte el texto en número.
    const pedido = pedidos.find((p) => p.numero === Number(numero))

    // Si no existe (ej: escribieron un número a mano), avisamos.
    if (!pedido) {
        return (
            <>
            <main className="contenedor confirmacion-compra">
              <h1>No encontramos esta compra</h1>
              <p className="confirmacion-detalle-texto">Revisa el número del pedido o vuelve a la tienda.</p>
              <Link to="/catalogo" className="boton boton-primario boton-bloque boton-confirmacion">Ver productos</Link>
            </main>
            <Footer></Footer>
            </>
        )
    }

    // En cuántos días llega y cómo se llama el despacho. Los pedidos viejos no guardan el despacho.
    const despacho = buscarDespacho(pedido.despacho || "")
    let textoDias = "Muy pronto tienes que tener la mesa puesta."
    let textoDespacho = ""
    if (despacho && despacho.desde === despacho.hasta) {
        // Un solo día (Express, que llega mañana)
        textoDias = "Mañana tienes que tener la mesa puesta."
        textoDespacho = despacho.nombre + " (" + textoDiasDespacho(despacho) + ")"
    } else if (despacho) {
        textoDias = "En " + despacho.desde + " a " + despacho.hasta + " días tienes que tener la mesa puesta."
        textoDespacho = despacho.nombre + " (" + textoDiasDespacho(despacho) + ")"
    }

    // Le ofrecemos crear la cuenta solo si compró como invitado y marcó la casilla en el paso 1.
    const ofrecerCuenta = usuario === null && borrador.crearCuenta

    return (
        <>
        <main className="contenedor confirmacion-compra">
          <div className="icono-confirmacion">
            <img src={iconoExito} alt="" width="44" height="44" />
          </div>

          <h1>¡Bacán! Tu compra ya va camino a tu mesa</h1>
          <p className="numero-confirmacion">Pedido #{pedido.numero}</p>

          <div className="mensaje-confirmacion">
            <p>{textoDias}</p>
            <p>Te avisaremos por correo cuando tu pedido salga en camino.</p>
          </div>

          {/* Detalle: "nombre → valor" en filas (dt = el nombre, dd = el valor) */}
          <dl className="detalle-confirmacion">
            <div className="fila-confirmacion">
              <dt>Entrega estimada</dt>
              <dd>{pedido.entrega}</dd>
            </div>
            <div className="fila-confirmacion">
              <dt>Dirección</dt>
              <dd>{pedido.direccion}</dd>
            </div>
            {textoDespacho !== "" && (
              <div className="fila-confirmacion">
                <dt>Despacho</dt>
                <dd>{textoDespacho}</dd>
              </div>
            )}
            <div className="fila-confirmacion">
              <dt>Total pagado</dt>
              <dd>{formatoPrecio(pedido.total)}</dd>
            </div>
          </dl>

          {/* Oferta de crear cuenta (solo invitados que marcaron la casilla) */}
          {ofrecerCuenta && (
            <div className="oferta-cuenta">
              <strong>Crea tu cuenta y sigue tu pedido</strong>
              <p>Con una cuenta puedes ver el estado de tus compras y comprar más rápido la próxima vez.</p>
              <button type="button" className="boton boton-secundario" onClick={() => setModalAbierto(true)}>
                Crear mi cuenta
              </button>
            </div>
          )}

          <Link to={"/cuenta/pedidos/" + pedido.numero} className="boton boton-primario boton-bloque boton-confirmacion">
            Ver mi pedido
          </Link>
          <Link to="/tienda" className="boton boton-terciario boton-volver-confirmacion">Volver al inicio</Link>
        </main>

        {modalAbierto && (
          <ModalAcceso
            pantallaInicial="crear"
            onCerrar={() => setModalAbierto(false)}
            onSesionIniciada={(nuevoUsuario) => {
                onSesionIniciada(nuevoUsuario)
                setModalAbierto(false)
            }}
          ></ModalAcceso>
        )}

        <Footer></Footer>
        </>
    )
}

export { CheckoutConfirmacion }
