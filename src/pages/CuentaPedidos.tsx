// RESUMEN: página "Mi cuenta → Mis pedidos" (/cuenta/pedidos), según el Figma "C2. Mi cuenta: Mis pedidos".
// Muestra todas las compras, la más nueva primero, de a 3 por página (con "Anterior / Siguiente").
// Desde dic 2026 los pedidos vienen de la API (GET /historial-pedidos), que también hace la paginación:
// le pedimos solo la página que se está viendo.
// Mientras carga muestra el esqueleto "C2.0". Sin sesión muestra el ingreso.

// useState: para recordar la página y lo que llega de la API. useEffect: para pedirlo.
import { useEffect, useState } from "react"
import { Link } from "react-router"
import { MenuLateral } from "../components/cuenta/menu_lateral"       // menú de la izquierda
import { AccesoCuenta } from "../components/cuenta/acceso_cuenta"     // "Crear cuenta" o "Iniciar sesión"
import { TarjetaPedido } from "../components/cuenta/tarjeta_pedido"   // la tarjeta de cada pedido
import { EsqueletoMisPedidos } from "../components/cuenta/esqueletos_pedidos" // piezas grises mientras carga
import { Paginacion } from "../components/catalogo/paginacion"        // "Anterior · Página 1 de 3 · Siguiente" (la misma del catálogo)
import { Footer } from "../components/footer/footer"                   // pie de página
import "../components/cuenta/cuenta.css"
import { pedirHistorial } from "../datos/pedidos_api"
import type { HistorialApi } from "../datos/pedidos_api"
import type { Usuario } from "../datos/usuario"

// Cuántos pedidos se ven por página (el Figma muestra 3).
const PEDIDOS_POR_PAGINA = 3

type CuentaPedidosProps = {
    usuario: Usuario | null                    // null = nadie ha iniciado sesión
    onCuentaCreada: (usuario: Usuario) => void // guarda el usuario en App al ingresar
    onCerrarSesion: () => void
}

// Lo que llegó de la API, con la "clave" (token + página) con que se pidió.
type HistorialCargado = {
    clave: string
    historial: HistorialApi | null
    error: string
}

function CuentaPedidos({ usuario, onCuentaCreada, onCerrarSesion }: CuentaPedidosProps) {
    // La página de la lista que se está viendo. Empieza en 1.
    const [pagina, setPagina] = useState(1)
    const [cargado, setCargado] = useState<HistorialCargado>({ clave: "", historial: null, error: "" })

    const token = usuario ? usuario.token : ""
    const clave = token + "|" + pagina

    // Pedimos la página a la API cada vez que cambia la página (o la sesión).
    useEffect(() => {
        if (token === "") {
            return
        }
        async function cargar() {
            try {
                const historial = await pedirHistorial(token, pagina, PEDIDOS_POR_PAGINA)
                setCargado({ clave: token + "|" + pagina, historial: historial, error: "" })
            } catch (error) {
                console.error("Error al cargar los pedidos:", error)
                const mensaje = error instanceof Error ? error.message : "No pudimos cargar tus pedidos."
                setCargado({ clave: token + "|" + pagina, historial: null, error: mensaje })
            }
        }
        cargar()
    }, [token, pagina])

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

    // Lo que llegó sirve solo si es de esta página y esta sesión.
    const cargando = cargado.clave !== clave
    const historial = cargando ? null : cargado.historial

    return (
        <>
        <main className="contenedor contenedor-perfil">
          <MenuLateral paginaActual="pedidos" usuario={usuario} onCerrarSesion={onCerrarSesion}></MenuLateral>

          <section className="panel-contenido panel-pedidos">
            <div className="encabezado-mis-pedidos">
              <h1>Mis pedidos</h1>
              <p>Historial completo de tus compras</p>
            </div>

            {cargando && <EsqueletoMisPedidos></EsqueletoMisPedidos>}

            {!cargando && cargado.error !== "" && <p className="texto-muted" role="alert">{cargado.error}</p>}

            {/* Sin compras: mensaje y botón para ir a comprar */}
            {historial && historial.data.length === 0 && (
              <div className="tarjeta-pedido sin-pedidos">
                <p>Aún no tienes pedidos.</p>
                <Link to="/catalogo" className="boton boton-secundario boton-mis-datos">Explorar productos</Link>
              </div>
            )}

            {historial && historial.data.map((pedido) => (
              <TarjetaPedido key={pedido.id} pedido={pedido} token={token}></TarjetaPedido>
            ))}

            {/* La paginación solo aparece si hay más de una página */}
            {historial && historial.totalPages > 1 && (
              <Paginacion pagina={pagina} totalPaginas={historial.totalPages} onCambiarPagina={setPagina}></Paginacion>
            )}
          </section>
        </main>

        <Footer></Footer>
        </>
    )
}

export {CuentaPedidos}
