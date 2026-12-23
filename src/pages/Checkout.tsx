// RESUMEN: página /checkout, paso 1 "Datos" (Figma Flujo 7: "7. Checkout: Datos").
// Izquierda: indicador de pasos y el formulario de datos de contacto.
// Derecha: "Resumen del pedido" (la misma caja del carrito, sin el botón).
// Desde dic 2026 la API solo acepta compras con sesión iniciada: sin sesión, en vez del formulario
// se muestra "Inicia sesión o crea tu cuenta para comprar" (el mismo ingreso de Mi cuenta).
// Al iniciar sesión, nombre y email se llenan con los de la cuenta.
// Dic 2026: se quitó el modal "Iniciar sesión" del aviso de invitado (ese aviso ya no existe).

// Navigate cambia de página apenas se dibuja. useNavigate da una función para cambiar de página.
import { Navigate, useNavigate } from "react-router"

import { PasosCheckout } from "../components/checkout/pasos_checkout"           // 1 Datos — 2 Entrega — 3 Pago
import { FormularioDatos } from "../components/checkout/formulario_datos"       // nombre, email y teléfono
import { ResumenCompra } from "../components/carrito/resumen_compra"           // caja "Resumen del pedido"
import { AccesoCuenta } from "../components/cuenta/acceso_cuenta"              // "Crear cuenta" o "Iniciar sesión"
import { Footer } from "../components/footer/footer"                           // pie de página
import type { Producto } from "../datos/carrito"
import type { BorradorCheckout } from "../datos/checkout"
import type { Usuario } from "../datos/usuario"

// La página recibe desde App.tsx el carrito, el usuario, el borrador y las funciones para cambiarlos.
type CheckoutPageProps = {
    productos: Producto[]
    usuario: Usuario | null                                // null = nadie ha iniciado sesión
    onSesionIniciada: (usuario: Usuario) => void           // guarda el usuario en App
    borrador: BorradorCheckout                             // lo que lleva escrito en el checkout
    onCambiarBorrador: (borrador: BorradorCheckout) => void
}

function CheckoutPage({ productos, usuario, onSesionIniciada, borrador, onCambiarBorrador }: CheckoutPageProps){
    const navegar = useNavigate()

    // Con el carrito vacío no hay nada que comprar: volvemos al carrito (ahí se ve "Tu carrito aún está vacío").
    // "replace" = esta página no queda en el historial (el botón "atrás" no vuelve a ella).
    if (productos.length === 0) {
        return <Navigate to="/carrito" replace />
    }

    // Se llama cuando inicia sesión (desde el ingreso de abajo).
    function sesionIniciada(nuevoUsuario: Usuario) {
        onSesionIniciada(nuevoUsuario)
        // Completamos con los datos de su cuenta solo los campos que dejó vacíos (no borramos lo que escribió).
        onCambiarBorrador({
            ...borrador,
            nombre: borrador.nombre !== "" ? borrador.nombre : nuevoUsuario.nombre + " " + nuevoUsuario.apellido,
            email: borrador.email !== "" ? borrador.email : nuevoUsuario.email,
        })
    }

    // Sin sesión no se puede comprar: mostramos el ingreso en vez del formulario.
    if (!usuario) {
        return (
            <>
            <main className="contenedor contenedor-principal-centrado">
              <AccesoCuenta titulo="Inicia sesión o crea tu cuenta para comprar" modoInicial="ingresar" onCuentaCreada={sesionIniciada}></AccesoCuenta>
            </main>
            <Footer></Footer>
            </>
        )
    }

    // Si tiene sesión y todavía no escribe nada, llenamos nombre y email con los de su cuenta.
    // (No lo guardamos aún: se guarda en el borrador apenas cambie cualquier campo.)
    let datos = borrador
    if (borrador.nombre === "" && borrador.email === "") {
        datos = { ...borrador, nombre: usuario.nombre + " " + usuario.apellido, email: usuario.email }
    }

    return(
        <>
        <main className="contenedor pagina-checkout">
          <section className="columna-checkout">
            {/* Le decimos al componente que estamos en el paso 1 (Datos) */}
            <PasosCheckout pasoActual={1}></PasosCheckout>

            <FormularioDatos
              datos={datos}
              onCambiarDatos={onCambiarBorrador}
              onContinuar={() => {
                  onCambiarBorrador(datos)        // por si eran los datos sacados de su cuenta
                  navegar("/checkout/entrega")
              }}
            ></FormularioDatos>
          </section>

          <ResumenCompra productos={productos} titulo="Resumen del pedido" mostrarBoton={false}></ResumenCompra>
        </main>

        <Footer></Footer>
        </>
    )
}

export {CheckoutPage}
