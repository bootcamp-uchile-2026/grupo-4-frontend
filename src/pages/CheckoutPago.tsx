// RESUMEN: página /checkout/pago, paso 3 "Pago" del checkout (Figma Flujo 7: "Método de pago").
// Izquierda: indicador de pasos y el formulario de pago. Derecha: "Resumen del pedido" con el envío.
// Cuando el pago (simulado) se aprueba: arma el pedido, App lo guarda y vacía el carrito,
// se borran la dirección y el despacho del borrador, y vamos a la Confirmación de la compra.
// (La API no tiene POST /pedidos: el pedido queda guardado en el navegador, como antes.)
import { useState } from "react"
import { Navigate, useNavigate } from "react-router"

import { PasosCheckout } from "../components/checkout/pasos_checkout"
import { FormularioPago } from "../components/checkout/formulario_pago"
import { ResumenCompra } from "../components/carrito/resumen_compra"
import { Footer } from "../components/footer/footer"
import { buscarDespacho, direccionCompleta, validarDatosContacto, validarDireccion } from "../datos/checkout"
import type { BorradorCheckout } from "../datos/checkout"
import { fechaDeHoy, llegadaCorta } from "../datos/fechas"
import type { Pedido, Producto } from "../datos/carrito"

type CheckoutPagoProps = {
    productos: Producto[]
    borrador: BorradorCheckout                              // los datos de los pasos 1 y 2
    onCambiarBorrador: (borrador: BorradorCheckout) => void
    onCompraFinalizada: (pedido: Pedido) => void            // App guarda el pedido y vacía el carrito
}

// Devuelve un número al azar entre 10000 y 99999 (para el número de pedido).
function numeroAlAzar() {
    return Math.floor(Math.random() * 90000) + 10000
}

function CheckoutPago({ productos, borrador, onCambiarBorrador, onCompraFinalizada }: CheckoutPagoProps) {
    const navegar = useNavigate()
    // true = ya pagó. Al pagar se vacía el carrito y la página se vuelve a dibujar un instante
    // antes de ir a la Confirmación: sin esto, el "carrito vacío" de abajo nos mandaría al carrito.
    const [pagado, setPagado] = useState(false)
    if (pagado) {
        return null   // null = no dibujar nada (dura solo un instante)
    }

    // Con el carrito vacío no hay nada que pagar: volvemos al carrito.
    if (productos.length === 0) {
        return <Navigate to="/carrito" replace />
    }

    // Si le faltan datos del paso 1, vuelve al paso 1.
    const erroresDatos = validarDatosContacto(borrador.nombre, borrador.email, borrador.telefono)
    if (Object.keys(erroresDatos).length > 0) {
        return <Navigate to="/checkout" replace />
    }

    // Si le falta la dirección o el tipo de despacho, vuelve al paso 2.
    const erroresDireccion = validarDireccion(borrador)
    const despacho = buscarDespacho(borrador.despacho)
    if (Object.keys(erroresDireccion).length > 0 || despacho === undefined) {
        return <Navigate to="/checkout/entrega" replace />
    }

    // Lo guardamos en otra constante: aquí TypeScript ya sabe que existe (lo revisamos arriba),
    // y así también lo sabe dentro de la función pagoAprobado.
    const despachoElegido = despacho

    // Total a pagar: productos + envío.
    let subtotal = 0
    for (const producto of productos) {
        subtotal += producto.precio * producto.cantidad
    }
    const total = subtotal + despacho.costo

    // El "banco" aprobó el pago: guardamos el pedido y vamos a la confirmación.
    function pagoAprobado(metodoPago: string) {
        const pedido: Pedido = {
            numero: numeroAlAzar(),
            entrega: llegadaCorta(despachoElegido.desde, despachoElegido.hasta),   // ej: "mar 1 – mié 2 dic"
            productos: productos,
            total: total,
            nombre: borrador.nombre.trim(),
            email: borrador.email.trim(),
            direccion: direccionCompleta(borrador),   // ej: "Av. El Bosque 123, Ñuñoa"
            region: borrador.region,
            fecha: fechaDeHoy(),
            despacho: despachoElegido.id,
            metodoPago: metodoPago,
        }
        setPagado(true)
        onCompraFinalizada(pedido)

        // Borramos la dirección y el despacho. Dejamos nombre, email y teléfono (sirven para la próxima compra)
        // y "crearCuenta", que la Confirmación usa para ofrecerle crear su cuenta.
        onCambiarBorrador({
            ...borrador,
            region: "",
            comuna: "",
            calle: "",
            numero: "",
            depto: "",
            indicaciones: "",
            despacho: "",
        })

        // replace: el botón "atrás" no vuelve al pago (ya está pagado).
        navegar("/checkout/confirmacion/" + pedido.numero, { replace: true })
    }

    return (
        <>
        <main className="contenedor pagina-checkout">
          <section className="columna-checkout">
            <PasosCheckout pasoActual={3}></PasosCheckout>
            <FormularioPago total={total} onPagoAprobado={pagoAprobado}></FormularioPago>
          </section>

          <ResumenCompra
            productos={productos}
            titulo="Resumen del pedido"
            costoEnvio={despacho.costo}
            mostrarBoton={false}
          ></ResumenCompra>
        </main>

        <Footer></Footer>
        </>
    )
}

export { CheckoutPago }
