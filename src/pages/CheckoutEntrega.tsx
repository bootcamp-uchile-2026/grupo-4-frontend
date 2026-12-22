// RESUMEN: página /checkout/entrega, paso 2 "Entrega" del checkout (Figma Flujo 7: "8. Checkout: Entrega").
// Izquierda: indicador de pasos y el formulario de dirección y tipo de despacho.
// Derecha: "Resumen del pedido". El envío dice "Calculando" hasta que elige un tipo de despacho;
// después muestra su costo y lo suma al total.
// Los tipos de despacho y sus costos los cotiza la API (POST /metodos-entrega/cotizar) cada vez que
// cambia la comuna o el carrito.
// Si la cuenta tiene direcciones guardadas (Mis datos, vienen de la API), el formulario deja elegir una
// para no escribirla, y la predeterminada sale elegida.
// Al continuar: si la dirección escrita no está guardada en la cuenta, la guardamos (POST /direcciones),
// porque la compra en la API pide una dirección guardada. Quién recibe y el teléfono salen del paso 1.
// Sin sesión no se puede comprar: vuelve al paso 1 (ahí está el ingreso).
import { useEffect, useState } from "react"
import { Navigate, useNavigate } from "react-router"

import { PasosCheckout } from "../components/checkout/pasos_checkout"
import { FormularioEntrega } from "../components/checkout/formulario_entrega"
import { ResumenCompra } from "../components/carrito/resumen_compra"
import { Footer } from "../components/footer/footer"
import { validarDatosContacto } from "../datos/checkout"
import type { BorradorCheckout } from "../datos/checkout"
import type { Producto } from "../datos/carrito"
import { conGuardada, mismaDireccion } from "../datos/direcciones"
import type { DireccionGuardada, FormularioDireccionCuenta } from "../datos/direcciones"
import { cotizarEntrega } from "../datos/compra_api"
import type { MetodoEntregaApi } from "../datos/compra_api"
import type { Usuario } from "../datos/usuario"

type CheckoutEntregaProps = {
    productos: Producto[]
    usuario: Usuario | null
    direcciones: DireccionGuardada[]                         // las guardadas en Mis datos
    borrador: BorradorCheckout                              // lo que lleva escrito en el checkout
    onCambiarBorrador: (borrador: BorradorCheckout) => void
    onGuardarDireccion: (datos: FormularioDireccionCuenta, id: number) => Promise<void>   // id 0 = nueva
}

// La última cotización que llegó, con la "clave" (comuna + carrito) con que se pidió:
// si la clave ya no es la actual, la cotización quedó vieja y estamos esperando la nueva.
type Cotizacion = {
    clave: string
    metodos: MetodoEntregaApi[]
    error: string
}

function CheckoutEntrega({ productos, usuario, direcciones, borrador, onCambiarBorrador, onGuardarDireccion }: CheckoutEntregaProps) {
    const navegar = useNavigate()
    // true = eligió "Escribir otra dirección": ya no le proponemos la predeterminada.
    const [sinPredeterminada, setSinPredeterminada] = useState(false)
    const [cotizacion, setCotizacion] = useState<Cotizacion>({ clave: "", metodos: [], error: "" })

    // Si todavía no escribe una dirección y tiene una predeterminada, la mostramos ya elegida
    // (igual que el paso 1 llena nombre y email con los de la cuenta). No se guarda aún:
    // se guarda en el borrador apenas cambie cualquier campo o al apretar "Continuar al pago".
    let datos = borrador
    if (!sinPredeterminada && borrador.region === "" && borrador.calle === "") {
        for (const direccion of direcciones) {
            if (direccion.esPredeterminado) {
                datos = conGuardada(borrador, direccion)
            }
        }
    }

    // La clave de la cotización: la comuna y cada producto con su cantidad. Ej: "Ñuñoa|2x1,5x3"
    const clave = datos.comuna + "|" + productos.map((producto) => producto.id + "x" + producto.cantidad).join(",")
    const comuna = datos.comuna

    // Cada vez que cambia la clave, pedimos la cotización a la API.
    // "vigente" pasa a false si la clave cambia antes de que llegue la respuesta: así no mostramos una vieja.
    useEffect(() => {
        if (comuna === "" || productos.length === 0) {
            return
        }
        let vigente = true
        async function cotizar() {
            try {
                const metodos = await cotizarEntrega(productos, comuna)
                if (vigente) {
                    setCotizacion({ clave: clave, metodos: metodos, error: "" })
                }
            } catch (error) {
                console.error("Error al cotizar el despacho:", error)
                if (vigente) {
                    const mensaje = error instanceof Error ? error.message : "No pudimos calcular el despacho."
                    setCotizacion({ clave: clave, metodos: [], error: mensaje })
                }
            }
        }
        cotizar()
        return () => {
            vigente = false
        }
    }, [clave, comuna, productos])

    // Sin sesión no se puede comprar: al paso 1 (muestra el ingreso).
    if (!usuario) {
        return <Navigate to="/checkout" replace />
    }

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

    // La cotización sirve solo si es de la comuna y el carrito actuales.
    let metodos: MetodoEntregaApi[] = []
    let errorMetodos = ""
    let cargandoMetodos = false
    if (comuna !== "") {
        if (cotizacion.clave === clave) {
            metodos = cotizacion.metodos
            errorMetodos = cotizacion.error
        } else {
            cargandoMetodos = true
        }
    }

    // El costo del envío: solo se sabe cuando eligió un tipo de despacho disponible.
    let costoEnvio: number | undefined = undefined
    for (const metodo of metodos) {
        if (String(metodo.id) === datos.despacho && metodo.disponible) {
            costoEnvio = metodo.costo
        }
    }

    // "Continuar al pago": guarda el borrador y, si la dirección no está guardada en la cuenta, la guarda.
    // Si la API falla, el error sigue hacia el formulario (que lo muestra) y no avanzamos.
    async function continuar() {
        onCambiarBorrador(datos)   // por si era la predeterminada que mostramos sin guardar
        let yaGuardada = false
        for (const direccion of direcciones) {
            if (mismaDireccion(direccion, datos)) {
                yaGuardada = true
            }
        }
        if (!yaGuardada) {
            await onGuardarDireccion({
                region: datos.region,
                comuna: datos.comuna,
                calle: datos.calle,
                numero: datos.numero,
                depto: datos.depto,
                alias: "",
                nombreReceptor: datos.nombre,
                telefono: datos.telefono,
                instrucciones: datos.indicaciones,
                esPredeterminado: direcciones.length === 0,   // la primera queda como predeterminada
            }, 0)
        }
        navegar("/checkout/pago")
    }

    return (
        <>
        <main className="contenedor pagina-checkout">
          <section className="columna-checkout">
            <PasosCheckout pasoActual={2}></PasosCheckout>

            <FormularioEntrega
              productos={productos}
              direcciones={direcciones}
              datos={datos}
              onCambiarDatos={onCambiarBorrador}
              onElegirOtra={() => setSinPredeterminada(true)}
              metodos={metodos}
              cargandoMetodos={cargandoMetodos}
              errorMetodos={errorMetodos}
              onContinuar={continuar}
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
