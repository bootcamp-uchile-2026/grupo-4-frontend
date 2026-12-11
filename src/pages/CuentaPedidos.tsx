// RESUMEN: página "Mi cuenta → Mis pedidos" (/cuenta/pedidos), según el Figma "C2. Mi cuenta: Mis pedidos".
// Muestra todas las compras, la más nueva primero, de a 3 por página (con "Anterior / Siguiente").
// Los pedidos se guardan en el navegador (la API todavía no recibe los pedidos del checkout).
// No tiene esqueleto "C2.0 cargando": los pedidos ya están guardados y aparecen al instante.
// Sin sesión muestra el ingreso.

// useState: para recordar en qué página de la lista está el usuario.
import { useState } from "react"
import { Link } from "react-router"
import { MenuLateral } from "../components/cuenta/menu_lateral"       // menú de la izquierda
import { AccesoCuenta } from "../components/cuenta/acceso_cuenta"     // "Crear cuenta" o "Iniciar sesión"
import { TarjetaPedido } from "../components/cuenta/tarjeta_pedido"   // la tarjeta de cada pedido
import { Paginacion } from "../components/catalogo/paginacion"        // "Anterior · Página 1 de 3 · Siguiente" (la misma del catálogo)
import { Footer } from "../components/footer/footer"                   // pie de página
import "../components/cuenta/cuenta.css"
import type { Pedido } from "../datos/carrito"
import type { Usuario } from "../datos/usuario"

// Cuántos pedidos se ven por página (el Figma muestra 3).
const PEDIDOS_POR_PAGINA = 3

type CuentaPedidosProps = {
    usuario: Usuario | null                    // null = nadie ha iniciado sesión
    pedidos: Pedido[]                          // todas las compras, la más nueva al final
    onCuentaCreada: (usuario: Usuario) => void // guarda el usuario en App al ingresar
    onCerrarSesion: () => void
}

function CuentaPedidos({ usuario, pedidos, onCuentaCreada, onCerrarSesion }: CuentaPedidosProps) {
    // La página de la lista que se está viendo. Empieza en 1.
    const [pagina, setPagina] = useState(1)

    // Sin sesión: en vez de los pedidos mostramos el ingreso.
    if (!usuario) {
        return (
            <>
            <main className="contenedor contenedor-principal-centrado">
              <AccesoCuenta titulo="Inicia sesión para ver tus pedidos" modoInicial="ingresar" onCuentaCreada={onCuentaCreada}></AccesoCuenta>
            </main>
            <Footer></Footer>
            </>
        )
    }

    // Damos vuelta la lista: el pedido más nuevo (el último guardado) queda primero.
    const ordenados: Pedido[] = []
    for (let i = pedidos.length - 1; i >= 0; i--) {
        ordenados.push(pedidos[i])
    }

    // Cuántas páginas hay. Math.ceil redondea hacia arriba: 7 pedidos / 3 = 2,33 → 3 páginas.
    const totalPaginas = Math.ceil(ordenados.length / PEDIDOS_POR_PAGINA)

    // Los pedidos de la página actual. Ej: página 2 → del pedido 3 al 5 (slice(3, 6)).
    const desde = (pagina - 1) * PEDIDOS_POR_PAGINA
    const pedidosDeLaPagina = ordenados.slice(desde, desde + PEDIDOS_POR_PAGINA)

    return (
        <>
        <main className="contenedor contenedor-perfil">
          <MenuLateral paginaActual="pedidos" usuario={usuario} onCerrarSesion={onCerrarSesion}></MenuLateral>

          <section className="panel-contenido panel-pedidos">
            <div className="encabezado-mis-pedidos">
              <h1>Mis pedidos</h1>
              <p>Historial completo de tus compras</p>
            </div>

            {/* Sin compras: mensaje y botón para ir a comprar */}
            {ordenados.length === 0 && (
              <div className="tarjeta-pedido sin-pedidos">
                <p>Aún no tienes pedidos.</p>
                <Link to="/catalogo" className="boton boton-secundario boton-mis-datos">Explorar productos</Link>
              </div>
            )}

            {pedidosDeLaPagina.map((pedido) => (
              <TarjetaPedido key={pedido.numero} pedido={pedido}></TarjetaPedido>
            ))}

            {/* La paginación solo aparece si hay más de una página */}
            {totalPaginas > 1 && (
              <Paginacion pagina={pagina} totalPaginas={totalPaginas} onCambiarPagina={setPagina}></Paginacion>
            )}
          </section>
        </main>

        <Footer></Footer>
        </>
    )
}

export {CuentaPedidos}
