// RESUMEN: previsualización del carrito (Figma "5.1 Carrito · Previsualización" y "5.2 ... vacía").
// Panel que se abre al apretar el 🛒 del header, con el fondo oscurecido.
// Con productos: la lista (foto, nombre, cantidad, precio), el subtotal y los botones
// "Ir al checkout" y "Ver carrito". Vacío: "Tu carrito está vacío" y "Explorar productos".
import { useEffect, useRef } from "react"
import { Link } from "react-router"
import { formatoPrecio } from "./formato_precio"
import type { Producto } from "../../datos/carrito"
import iconoCerrar from "../../assets/iconos/cerrar-verde.svg"
import iconoCarritoVacio from "../../assets/iconos/carrito-vacio.svg"
import "./previsualizacion_carrito.css"

type PrevisualizacionCarritoProps = {
    productos: Producto[]   // lo que hay en el carrito (viene de App)
    onCerrar: () => void    // se llama con la X, la tecla Esc, al hacer clic afuera o al ir a otra página
}

function PrevisualizacionCarrito({ productos, onCerrar }: PrevisualizacionCarritoProps) {
    // useRef nos da acceso directo al <dialog> para poder llamar a showModal() (igual que en los otros modales).
    const refDialogo = useRef<HTMLDialogElement>(null)

    // Al aparecer, abrimos el <dialog> como "modal": queda encima de todo y oscurece el fondo.
    useEffect(() => {
        const dialogo = refDialogo.current
        // "!dialogo.open": en modo desarrollo React corre esto 2 veces; abrirlo 2 veces da error.
        if (dialogo && !dialogo.open) {
            dialogo.showModal()
        }
    }, [])

    // Clic en el fondo oscuro: el clic "cae" en el <dialog> mismo (no en el panel), entonces cerramos.
    function clicEnDialogo(evento: React.MouseEvent<HTMLDialogElement>) {
        if (evento.target === evento.currentTarget) {
            onCerrar()
        }
    }

    // Cuántas unidades hay en total y cuánto suman. Ej: 2 quesos + 1 vino = 3 unidades.
    let unidades = 0
    let subtotal = 0
    for (const producto of productos) {
        unidades = unidades + producto.cantidad
        subtotal = subtotal + producto.precio * producto.cantidad
    }

    return (
        <dialog
            ref={refDialogo}
            className="previsualizacion-carrito"
            aria-labelledby="previsualizacion-titulo"
            onClose={onCerrar}
            onClick={clicEnDialogo}
        >
          <div className="previsualizacion-interior">
            <div className="previsualizacion-encabezado">
              {/* Con productos: "Tu carrito (3)". Vacío: solo "Tu carrito". */}
              <h2 id="previsualizacion-titulo">{unidades > 0 ? "Tu carrito (" + unidades + ")" : "Tu carrito"}</h2>
              <button type="button" className="previsualizacion-cerrar" aria-label="Cerrar" onClick={onCerrar}>
                <img src={iconoCerrar} alt="" />
              </button>
            </div>

            {productos.length === 0 ? (
              // ---------- Carrito vacío ----------
              <>
                <div className="previsualizacion-vacia">
                  <span className="previsualizacion-icono-vacio">
                    <img src={iconoCarritoVacio} alt="" />
                  </span>
                  <p className="previsualizacion-vacia-titulo">Tu carrito está vacío</p>
                  <p className="previsualizacion-vacia-texto">Descubre productos artesanales de nuestros productores.</p>
                </div>
                <Link to="/catalogo" className="previsualizacion-boton primario" onClick={onCerrar}>Explorar productos</Link>
              </>
            ) : (
              // ---------- Carrito con productos ----------
              <>
                <ul className="previsualizacion-lista">
                  {productos.map((producto) => (
                    <li key={producto.id} className="previsualizacion-item">
                      {/* Si no tiene foto, queda el cuadro gris */}
                      <span className="imagen-placeholder previsualizacion-foto">
                        {producto.imagen && <img src={producto.imagen} alt="" />}
                      </span>
                      <div className="previsualizacion-info">
                        <p className="previsualizacion-nombre">{producto.nombre}</p>
                        <p className="previsualizacion-cantidad">Cantidad: {producto.cantidad}</p>
                      </div>
                      {/* Precio de esa fila: precio de 1 unidad × cantidad */}
                      <p className="previsualizacion-precio">{formatoPrecio(producto.precio * producto.cantidad)}</p>
                    </li>
                  ))}
                </ul>

                <hr className="previsualizacion-divisor" />

                <div className="previsualizacion-subtotal">
                  <span>Subtotal</span>
                  <strong>{formatoPrecio(subtotal)}</strong>
                </div>
                <p className="previsualizacion-nota">El envío se calcula en el checkout.</p>

                <Link to="/checkout" className="previsualizacion-boton primario" onClick={onCerrar}>Ir al checkout</Link>
                <Link to="/carrito" className="previsualizacion-boton secundario" onClick={onCerrar}>Ver carrito</Link>
              </>
            )}
          </div>
        </dialog>
    )
}

export { PrevisualizacionCarrito }
