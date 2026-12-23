// RESUMEN: ruta protegida del panel de administración (/admin y sus páginas).
// Si no hay sesión, o el rol no es ADMIN, manda a "Mi cuenta". Si es ADMIN, muestra el panel
// DENTRO de Mi cuenta (Figma Flujo 9 "A1"): el menú lateral a la izquierda, con "Panel de administración"
// marcado y sus subsecciones, y a la derecha la página del panel que corresponda.
// Dic 2026: se agregó /admin/pedidos (no está en el Figma) para marcar "Pedidos" en el menú.

// Navigate: redirige a otra página. Outlet: el "hueco" donde se dibuja la ruta hija.
// useLocation: nos dice en qué dirección está el usuario (ej: "/admin/productos").
import { Navigate, Outlet, useLocation } from "react-router"
import { MenuLateral } from "../cuenta/menu_lateral"
import { Footer } from "../footer/footer"
import type { Usuario } from "../../datos/usuario"
import "../cuenta/cuenta.css"
import "./admin.css"

type RutaAdminProps = {
    usuario: Usuario | null     // el usuario que inició sesión (o null)
    onCerrarSesion: () => void
}

function RutaAdmin({ usuario, onCerrarSesion }: RutaAdminProps) {
    // pathname = la dirección sin el dominio. Ej: "/admin/categorias"
    const direccion = useLocation().pathname

    // Sin sesión, o con sesión pero sin rol ADMIN → a "Mi cuenta" (ahí está el ingreso).
    if (usuario === null || usuario.rol !== "ADMIN") {
        return <Navigate to="/cuenta" />
    }

    // Qué subsección marcar en el menú. Por defecto, el Resumen del panel (/admin).
    let paginaActual = "admin-resumen"
    if (direccion.startsWith("/admin/productos")) {
        paginaActual = "admin-productos"
    }
    if (direccion.startsWith("/admin/categorias")) {
        paginaActual = "admin-categorias"
    }
    if (direccion.startsWith("/admin/proveedores")) {
        paginaActual = "admin-proveedores"
    }
    if (direccion.startsWith("/admin/usuarios")) {
        paginaActual = "admin-usuarios"
    }
    if (direccion.startsWith("/admin/pedidos")) {
        paginaActual = "admin-pedidos"
    }

    return (
        <>
        <main className="contenedor contenedor-perfil">
            <MenuLateral paginaActual={paginaActual} usuario={usuario} onCerrarSesion={onCerrarSesion}></MenuLateral>

            {/* Aquí React Router dibuja el Resumen, Productos, Categorías, Productores, Usuarios o Pedidos */}
            <section className="panel-contenido panel-admin">
                <Outlet />
            </section>
        </main>
        <Footer></Footer>
        </>
    )
}

export {RutaAdmin}
