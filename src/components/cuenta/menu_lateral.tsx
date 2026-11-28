// RESUMEN: menú de la izquierda en "Mi cuenta".
// Marca en verde la página en que está el usuario y, si es ADMIN, agrega "Panel de administración".
import { Link } from "react-router"
import "../estilos/estilos.css"
import "./cuenta.css"

// Opciones del menú. "pagina" es el nombre que usamos para saber cuál marcar como activa.
// Las que aún no tienen página apuntan a un ancla (#) y no tienen "pagina".
const opciones = [
    { icono: "📋", texto: "Resumen", enlace: "/cuenta", pagina: "resumen" },
    { icono: "📦", texto: "Mis pedidos", enlace: "#mis-pedidos", pagina: "" },
    { icono: "🧺", texto: "Mi suscripción", enlace: "/cuenta/suscripcion", pagina: "suscripcion" },
    { icono: "♡", texto: "Favoritos", enlace: "#favoritos", pagina: "" },
    { icono: "📍", texto: "Direcciones", enlace: "#direcciones", pagina: "" },
    { icono: "💳", texto: "Métodos de pago", enlace: "#metodos-pago", pagina: "" },
    { icono: "👤", texto: "Mis datos", enlace: "#mis-datos", pagina: "" },
    { icono: "❓", texto: "Ayuda", enlace: "#ayuda", pagina: "" },
]

type MenuLateralProps = {
    paginaActual: string        // "resumen" o "suscripcion": cuál opción marcar como activa
    esAdmin: boolean            // true = mostrar el enlace al panel de administración
    onCerrarSesion: () => void  // se llama al apretar "Cerrar sesión"
}

function MenuLateral({ paginaActual, esAdmin, onCerrarSesion }: MenuLateralProps) {
    return(
    <aside className="menu-lateral">
      <nav className="lista-menu-lateral" aria-label="Mi cuenta">
        {opciones.map((opcion) => {
            const esActiva = opcion.pagina !== "" && opcion.pagina === paginaActual

            // Las que tienen "pagina" son páginas de verdad: usamos <Link> (cambia sin recargar).
            if (opcion.pagina !== "") {
                return (
                  <Link
                    key={opcion.texto}
                    to={opcion.enlace}
                    className={esActiva ? "item-menu-lateral activo" : "item-menu-lateral"}
                    // aria-current="page" le avisa al lector de pantalla que esta es la página actual
                    aria-current={esActiva ? "page" : undefined}
                  >
                    <span className="icono-menu" aria-hidden="true">{opcion.icono}</span>
                    <span>{opcion.texto}</span>
                  </Link>
                )
            }

            // Las demás todavía son anclas (#): un <a> normal.
            return (
              <a key={opcion.texto} href={opcion.enlace} className="item-menu-lateral">
                <span className="icono-menu" aria-hidden="true">{opcion.icono}</span>
                <span>{opcion.texto}</span>
              </a>
            )
        })}

        {/* Solo los ADMIN ven este enlace (&& = "si lo de la izquierda es true, dibuja lo de la derecha") */}
        {esAdmin && (
          <Link to="/admin/productos" className="item-menu-lateral">
            <span className="icono-menu" aria-hidden="true">🔐</span>
            <span>Panel de administración</span>
          </Link>
        )}

        <Link to="/" className="item-menu-lateral cerrar-sesion" onClick={onCerrarSesion}>
          <span className="icono-menu" aria-hidden="true">↩</span>
          <span>Cerrar sesión</span>
        </Link>
      </nav>
    </aside>
    )
}

export {MenuLateral}
