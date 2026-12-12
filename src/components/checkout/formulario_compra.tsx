// RESUMEN (PROVISORIO): paso 3 del checkout mientras no está el paso "Pago" del Figma (PR C del Flujo 7).
// Muestra lo que se va a comprar, la dirección y el despacho elegidos en el paso 2, y confirma la compra.
// El pedido guarda la dirección completa, cuándo llega, el total con envío y la fecha de la compra.
import { useState } from "react"
import { Link } from "react-router"
import type { Pedido, Producto } from "../../datos/carrito"
import { fechaDeHoy, llegadaCorta } from "../../datos/fechas"
import { direccionCompleta } from "../../datos/checkout"
import type { BorradorCheckout, Despacho } from "../../datos/checkout"
import { formatoPrecio } from "../carrito/formato_precio"
import "../estilos/estilos.css"
import "./checkout.css"

type FormularioCompraProps = {
    productos: Producto[]           // lo que hay en el carrito
    datos: BorradorCheckout         // datos de contacto (paso 1) y dirección (paso 2)
    despacho: Despacho              // Estándar o Express (paso 2)
    onCompraFinalizada: (pedido: Pedido) => void  // le entrega el pedido a App (lo guarda y vacía el carrito)
}

// Devuelve un número al azar entre 10000 y 99999 (para el número de pedido).
function numeroAlAzar() {
    return Math.floor(Math.random() * 90000) + 10000
}

function FormularioCompra({ productos, datos, despacho, onCompraFinalizada }: FormularioCompraProps) {
    // Guardamos el total pagado. Mientras sea 0, todavía no se ha comprado.
    // (Lo guardamos aparte porque al vaciar el carrito el total pasa a 0).
    const [totalPagado, setTotalPagado] = useState(0)
    const [numeroPedido, setNumeroPedido] = useState(0)

    // Subtotal del carrito + el costo del despacho elegido.
    let subtotal = 0
    for (const producto of productos) {
        subtotal += producto.precio * producto.cantidad
    }
    const total = subtotal + despacho.costo
    const direccion = direccionCompleta(datos)

    // Se ejecuta al apretar "Confirmar compra".
    function confirmarCompra() {
        // Armamos el pedido con todo lo necesario para mostrarlo en "Mi cuenta".
        const pedido: Pedido = {
            numero: numeroAlAzar(),                                  // número de pedido de 5 dígitos
            entrega: llegadaCorta(despacho.desde, despacho.hasta),   // ej: "mar 1 – mié 2 dic"
            productos: productos,
            total: total,
            nombre: datos.nombre.trim(),
            email: datos.email.trim(),
            direccion: direccion,
            fecha: fechaDeHoy(),                                     // día de la compra, ej: "22 ago 2026"
        }

        setNumeroPedido(pedido.numero)  // para mostrarlo en el mensaje de éxito
        setTotalPagado(total)           // recordamos cuánto se pagó
        onCompraFinalizada(pedido)      // App guarda el pedido y vacía el carrito
    }

    // CASO 1: la compra ya se hizo → mostramos el mensaje de éxito.
    if (totalPagado > 0) {
        return (
          <div className="tarjeta-base seccion-registro mensaje-compra">
            <h2>¡Gracias por tu compra, {datos.nombre}! 🎉</h2>
            <p>Pedido <strong>#{numeroPedido}</strong> · Pagaste <strong>{formatoPrecio(totalPagado)}</strong>.</p>
            <p>Te enviamos el detalle a <strong>{datos.email}</strong>.</p>
            <p>Lo despacharemos a: {direccion}</p>
            {/* Este botón lleva a "Mi cuenta", donde aparece el pedido recién hecho */}
            <Link to="/cuenta" className="boton boton-primario boton-bloque">Ver mi pedido en Mi cuenta</Link>
            <Link to="/" className="boton boton-terciario boton-bloque">Volver al inicio</Link>
          </div>
        )
    }

    // CASO 2: el carrito está vacío → no hay nada que comprar.
    if (productos.length === 0) {
        return (
          <div className="tarjeta-base seccion-registro mensaje-compra">
            <h2>Tu carrito está vacío</h2>
            <p>Agrega productos antes de comprar.</p>
            <Link to="/" className="boton boton-primario boton-bloque">Ver productos</Link>
          </div>
        )
    }

    // CASO 3: hay productos → mostramos el resumen y el botón para confirmar.
    return(
      <div className="tarjeta-base seccion-registro">
        <h2>Confirma tu compra</h2>

        {/* Resumen de lo que se va a comprar */}
        <ul className="resumen-invitado">
          {productos.map((producto) => (
            <li key={producto.id}>
              <span>{producto.nombre} × {producto.cantidad}</span>
              <span>{formatoPrecio(producto.precio * producto.cantidad)}</span>
            </li>
          ))}
          <li>
            <span>Envío {despacho.nombre} · llega {llegadaCorta(despacho.desde, despacho.hasta)}</span>
            <span>{formatoPrecio(despacho.costo)}</span>
          </li>
          <li className="resumen-invitado-total">
            <span>Total</span>
            <span>{formatoPrecio(total)}</span>
          </li>
        </ul>

        <p className="direccion-confirmar">Lo despacharemos a: {direccion}</p>

        <button type="button" className="boton boton-primario boton-lg boton-bloque" onClick={confirmarCompra}>
          Confirmar compra · {formatoPrecio(total)}
        </button>
        <div className="footer-volver-carrito">
          <Link to="/checkout/entrega" className="boton boton-terciario">Volver a la entrega</Link>
        </div>
      </div>
    )
}

export {FormularioCompra}
