// RESUMEN (PROVISORIO): página /checkout/entrega, paso 2 del checkout.
// Por ahora usa el formulario antiguo (dirección + "Confirmar compra") para que la compra siga funcionando.
// En el PR B del Flujo 7 se reemplaza por el paso "Entrega" del Figma (región, comuna y tipo de despacho).
import { Link, Navigate } from "react-router"

import { PasosCheckout } from "../components/checkout/pasos_checkout"
import { FormularioCompra } from "../components/checkout/formulario_compra"
import { Footer } from "../components/footer/footer"
import { validarDatosContacto } from "../datos/checkout"
import type { BorradorCheckout } from "../datos/checkout"
import type { Pedido, Producto } from "../datos/carrito"

type CheckoutEntregaProps = {
    productos: Producto[]
    borrador: BorradorCheckout                     // los datos del paso 1
    onCompraFinalizada: (pedido: Pedido) => void   // App guarda el pedido y vacía el carrito
}

function CheckoutEntrega({ productos, borrador, onCompraFinalizada }: CheckoutEntregaProps) {
    // Si llegó escribiendo la dirección a mano, sin pasar por el paso 1, lo mandamos de vuelta.
    // Object.keys(...).length > 0 = hay al menos un dato con error.
    const errores = validarDatosContacto(borrador.nombre, borrador.email, borrador.telefono)
    if (Object.keys(errores).length > 0) {
        return <Navigate to="/checkout" replace />
    }

    return (
        <>
        <main className="contenedor contenedor-principal-centrado">
          <section className="columna-checkout">
            <PasosCheckout pasoActual={2}></PasosCheckout>

            <FormularioCompra productos={productos} datos={borrador} onCompraFinalizada={onCompraFinalizada}></FormularioCompra>

            <div className="footer-volver-carrito">
              <Link to="/checkout" className="boton boton-terciario">Volver a tus datos</Link>
            </div>
          </section>
        </main>

        <Footer></Footer>
        </>
    )
}

export { CheckoutEntrega }
