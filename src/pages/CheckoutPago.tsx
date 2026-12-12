// RESUMEN (PROVISORIO): página /checkout/pago, paso 3 del checkout.
// Por ahora solo confirma la compra (con la dirección y el despacho del paso 2) para que el flujo funcione.
// En el PR C del Flujo 7 se reemplaza por "Método de pago", "Pago rechazado" y la "Confirmación" del Figma.
import { Navigate } from "react-router"

import { PasosCheckout } from "../components/checkout/pasos_checkout"
import { FormularioCompra } from "../components/checkout/formulario_compra"
import { Footer } from "../components/footer/footer"
import { buscarDespacho, validarDatosContacto, validarDireccion } from "../datos/checkout"
import type { BorradorCheckout } from "../datos/checkout"
import type { Pedido, Producto } from "../datos/carrito"

type CheckoutPagoProps = {
    productos: Producto[]
    borrador: BorradorCheckout                     // los datos de los pasos 1 y 2
    onCompraFinalizada: (pedido: Pedido) => void   // App guarda el pedido y vacía el carrito
}

function CheckoutPago({ productos, borrador, onCompraFinalizada }: CheckoutPagoProps) {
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

    return (
        <>
        <main className="contenedor contenedor-principal-centrado">
          <section className="columna-checkout">
            <PasosCheckout pasoActual={3}></PasosCheckout>

            <FormularioCompra
              productos={productos}
              datos={borrador}
              despacho={despacho}
              onCompraFinalizada={onCompraFinalizada}
            ></FormularioCompra>
          </section>
        </main>

        <Footer></Footer>
        </>
    )
}

export { CheckoutPago }
