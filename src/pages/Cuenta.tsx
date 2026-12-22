// RESUMEN: página "Mi cuenta" → Resumen (/cuenta), según Figma Flujo 9 "C1. Mi cuenta (Cliente)".
// Sin sesión muestra el ingreso (crear cuenta o iniciar sesión). Con sesión muestra:
// la caja de la suscripción, 3 tarjetas con números (pedidos, favoritos y direcciones guardadas en Mis datos)
// y los pedidos recientes. Si el rol es ADMIN, el menú agrega el enlace al panel de administración.
// Los pedidos vienen de la API (GET /historial-pedidos: los 2 más nuevos y cuántos hay en total);
// la suscripción también (App la pide a /usuarios/me/suscripcion). Mientras llegan se ve el esqueleto "C1.0".

import { useEffect, useState } from "react"
// Componentes que arman la página. Cada uno es una parte de la pantalla.
import { MenuLateral } from "../components/cuenta/menu_lateral"                // menú de la izquierda
import { AccesoCuenta } from "../components/cuenta/acceso_cuenta"              // "Crear cuenta" o "Iniciar sesión"
import { TarjetaSuscripcion } from "../components/cuenta/tarjeta_suscripcion" // caja verde "Próxima caja"
import { AccesosRapidos } from "../components/cuenta/accesos_rapidos"          // 3 tarjetas con números
import { PedidosRecientes } from "../components/cuenta/pedidos_recientes"      // las 2 últimas compras
import { EsqueletoResumenCuenta } from "../components/cuenta/esqueletos_pedidos" // piezas grises mientras carga
import { Footer } from "../components/footer/footer"                            // pie de página
import { pedirHistorial } from "../datos/pedidos_api"
import type { HistorialApi } from "../datos/pedidos_api"
import type { Suscripcion } from "../datos/suscripcion"                         // forma de una suscripción
import type { Usuario } from "../datos/usuario"                                 // forma del usuario

// La página recibe desde App.tsx todo lo que necesita mostrar.
type CuentaPageProps = {
    usuario: Usuario | null
    suscripcion: Suscripcion | null
    cargandoSuscripcion: boolean     // true = la suscripción todavía llega de la API
    favoritos: number[]        // ids de los productos favoritos (solo usamos cuántos son)
    cantidadDirecciones: number  // cuántas direcciones guardó en Mis datos
    onCuentaCreada: (usuario: Usuario) => void
    onCerrarSesion: () => void
}

// Lo que llegó de la API, con el token de la sesión que lo pidió.
type PedidosCargados = {
    token: string
    historial: HistorialApi | null
    error: string
}

// Cuántos pedidos mostrar en "Pedidos recientes" (el Figma muestra 2).
const CANTIDAD_RECIENTES = 2

function CuentaPage({ usuario, suscripcion, cargandoSuscripcion, favoritos, cantidadDirecciones, onCuentaCreada, onCerrarSesion }: CuentaPageProps){
    const [cargados, setCargados] = useState<PedidosCargados>({ token: "", historial: null, error: "" })
    const token = usuario ? usuario.token : ""

    // Pedimos los pedidos más nuevos (y cuántos hay en total) al abrir la página.
    useEffect(() => {
        if (token === "") {
            return
        }
        async function cargar() {
            try {
                const historial = await pedirHistorial(token, 1, CANTIDAD_RECIENTES)
                setCargados({ token: token, historial: historial, error: "" })
            } catch (error) {
                console.error("Error al cargar los pedidos:", error)
                const mensaje = error instanceof Error ? error.message : "No pudimos cargar tus pedidos."
                setCargados({ token: token, historial: null, error: mensaje })
            }
        }
        cargar()
    }, [token])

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

    // Lo que llegó sirve solo si es de esta sesión. Esperamos los pedidos Y la suscripción.
    const cargando = cargados.token !== token || cargandoSuscripcion
    const historial = cargando ? null : cargados.historial

    return(
        <>

        <main className="contenedor contenedor-perfil">
          {/* El menú recibe el usuario: muestra su nombre y email, y si es ADMIN, el enlace al panel */}
          <MenuLateral paginaActual="resumen" usuario={usuario} onCerrarSesion={onCerrarSesion}></MenuLateral>

          <section className="panel-contenido panel-resumen">
            {/* Mientras llegan los pedidos o la suscripción: el esqueleto "C1.0" */}
            {cargando && <EsqueletoResumenCuenta></EsqueletoResumenCuenta>}

            {!cargando && (
            <>
            <h1>Hola, {usuario.nombre}</h1>

            <TarjetaSuscripcion suscripcion={suscripcion}></TarjetaSuscripcion>

            <AccesosRapidos
              cantidadPedidos={historial ? historial.total : 0}
              cantidadFavoritos={favoritos.length}
              cantidadDirecciones={cantidadDirecciones}
            ></AccesosRapidos>

            {cargados.error !== "" && <p className="texto-muted" role="alert">{cargados.error}</p>}
            <PedidosRecientes pedidos={historial ? historial.data : []} token={token}></PedidosRecientes>
            </>
            )}
          </section>
        </main>

        <Footer></Footer>
        </>
    )
}

export {CuentaPage}
