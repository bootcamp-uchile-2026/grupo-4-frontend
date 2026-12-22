// RESUMEN: página /checkout/entrega, paso 2 "Entrega" del checkout (Figma Flujo 7: "8. Checkout: Entrega").
// Izquierda: indicador de pasos y el formulario de dirección y tipo de despacho.
// Derecha: "Resumen del pedido". El envío dice "Calculando" hasta que elige Estándar o Express;
// después muestra su costo y lo suma al total.
// Si la cuenta tiene direcciones guardadas (Mis datos, vienen de la API), el formulario deja elegir una
// para no escribirla, y la predeterminada sale elegida.
import { Navigate, useNavigate } from "react-router"

import { PasosCheckout } from "../components/checkout/pasos_checkout"
import { FormularioEntrega } from "../components/checkout/formulario_entrega"
import { ResumenCompra } from "../components/carrito/resumen_compra"
import { Footer } from "../components/footer/footer"
import { buscarDespacho, validarDatosContacto } from "../datos/checkout"
import type { BorradorCheckout } from "../datos/checkout"
import type { Producto } from "../datos/carrito"
import type { DireccionGuardada } from "../datos/direcciones"

type CheckoutEntregaProps = {
    productos: Producto[]
    direcciones: DireccionGuardada[]                         // las guardadas en Mis datos (vacía sin sesión)
    borrador: BorradorCheckout                              // lo que lleva escrito en el checkout
    onCambiarBorrador: (borrador: BorradorCheckout) => void
}

function CheckoutEntrega({ productos, direcciones, borrador, onCambiarBorrador }: CheckoutEntregaProps) {
    const navegar = useNavigate()

    // Con el carrito vacío no hay nada que comprar: volvemos al carrito.
    if (productos.length === 0) {
        return <Navigate to="/carrito" replace />
    }

    // Si llegó escribiendo la dirección a mano, sin pasar por el paso 1, lo mandamos de vuelta.
    // Object.keys(...).length > 0 = hay al menos un dato con error.
    const errores = validarDatosContacto(borrador.nombre, borrador.email, borrador.telefono)
    if (Object.keys(errores).length > 0) {
        return <Navigate to="/checkout" replace />
    }

    // El costo del envío: solo se sabe cuando eligió el tipo de despacho.
    const despacho = buscarDespacho(borrador.despacho)
    let costoEnvio: number | undefined = undefined
    if (despacho) {
        costoEnvio = despacho.costo
    }

    return (
        <>
        <main className="contenedor pagina-checkout">
          <section className="columna-checkout">
            <PasosCheckout pasoActual={2}></PasosCheckout>

            <FormularioEntrega
              productos={productos}
              direcciones={direcciones}
              borrador={borrador}
              onCambiarDatos={onCambiarBorrador}
              onContinuar={() => navegar("/checkout/pago")}
            ></FormularioEntrega>
          </section>

          <ResumenCompra
            productos={productos}
            titulo="Resumen del pedido"
            costoEnvio={costoEnvio}
            textoEnvio="Calculando"
            mostrarBoton={false}
          ></ResumenCompra>
        </main>

        <Footer></Footer>
        </>
    )
}

export { CheckoutEntrega }
