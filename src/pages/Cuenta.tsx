// RESUMEN: página "Mi cuenta" → Resumen (/cuenta), según Figma Flujo 9 "C1. Mi cuenta (Cliente)".
// Sin sesión muestra el ingreso (crear cuenta o iniciar sesión). Con sesión muestra:
// la caja de la suscripción, 3 tarjetas con números (pedidos, favoritos, direcciones)
// y los pedidos recientes. Si el rol es ADMIN, el menú agrega el enlace al panel de administración.
// (No tiene esqueleto "C1.0 cargando": todo viene guardado en el navegador y aparece al instante.)

// Componentes que arman la página. Cada uno es una parte de la pantalla.
import { MenuLateral } from "../components/cuenta/menu_lateral"                // menú de la izquierda
import { AccesoCuenta } from "../components/cuenta/acceso_cuenta"              // "Crear cuenta" o "Iniciar sesión"
import { TarjetaSuscripcion } from "../components/cuenta/tarjeta_suscripcion" // caja verde "Próxima caja"
import { AccesosRapidos } from "../components/cuenta/accesos_rapidos"          // 3 tarjetas con números
import { PedidosRecientes } from "../components/cuenta/pedidos_recientes"      // las 2 últimas compras
import { Footer } from "../components/footer/footer"                            // pie de página
import type { Pedido } from "../datos/carrito"                                  // forma de un pedido
import type { Suscripcion } from "../datos/suscripcion"                         // forma de una suscripción
import type { Usuario } from "../datos/usuario"                                 // forma del usuario

// La página recibe desde App.tsx todo lo que necesita mostrar.
type CuentaPageProps = {
    usuario: Usuario | null
    pedidos: Pedido[]
    suscripcion: Suscripcion | null
    favoritos: number[]        // ids de los productos favoritos (solo usamos cuántos son)
    onCuentaCreada: (usuario: Usuario) => void
    onCerrarSesion: () => void
}

function CuentaPage({ usuario, pedidos, suscripcion, favoritos, onCuentaCreada, onCerrarSesion }: CuentaPageProps){
    // Si nadie ha iniciado sesión, en vez del panel mostramos el ingreso.
    if (!usuario) {
        return (
            <>
            {/* Reusamos el estilo centrado del checkout */}
            <main className="contenedor contenedor-principal-centrado">
              <AccesoCuenta titulo="Crea tu cuenta para ver tus pedidos" modoInicial="ingresar" onCuentaCreada={onCuentaCreada}></AccesoCuenta>
            </main>
            <Footer></Footer>
            </>
        )
    }

    // Direcciones distintas que ha usado en sus compras (la API todavía no guarda direcciones).
    // Si dos pedidos van a la misma dirección, la contamos una sola vez.
    const direcciones: string[] = []
    for (const pedido of pedidos) {
        if (!direcciones.includes(pedido.direccion)) {
            direcciones.push(pedido.direccion)
        }
    }

    return(
        <>

        <main className="contenedor contenedor-perfil">
          {/* El menú recibe el usuario: muestra su nombre y email, y si es ADMIN, el enlace al panel */}
          <MenuLateral paginaActual="resumen" usuario={usuario} onCerrarSesion={onCerrarSesion}></MenuLateral>

          <section className="panel-contenido panel-resumen">
            <h1>Hola, {usuario.nombre}</h1>

            <TarjetaSuscripcion suscripcion={suscripcion}></TarjetaSuscripcion>

            <AccesosRapidos
              cantidadPedidos={pedidos.length}
              cantidadFavoritos={favoritos.length}
              cantidadDirecciones={direcciones.length}
            ></AccesosRapidos>

            <PedidosRecientes pedidos={pedidos}></PedidosRecientes>
          </section>
        </main>

        <Footer></Footer>
        </>
    )
}

export {CuentaPage}
