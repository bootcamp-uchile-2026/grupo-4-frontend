// RESUMEN: menú de la izquierda en "Mi cuenta" (Figma: "Menú Mi cuenta desktop").
// Arriba saluda al usuario ("Hola, Camila" + su email). Marca en verde la página en que está
// el usuario y, si es ADMIN, agrega "Panel de administración".
import { Link } from "react-router"
import "../estilos/estilos.css"
import "./cuenta.css"
import type { Usuario } from "../../datos/usuario"
// Íconos descargados del Figma
import iconoResumen from "../../assets/iconos/resumen.svg"
import iconoPedidos from "../../assets/iconos/pedidos.svg"
import iconoSuscripcion from "../../assets/iconos/suscripcion-activo.svg"
import iconoMisDatos from "../../assets/iconos/mis-datos.svg"
import iconoFavoritos from "../../assets/iconos/favoritos.svg"
import iconoAdministracion from "../../assets/iconos/administracion.svg"
import iconoCerrarSesion from "../../assets/iconos/cerrar-sesion.svg"

// Opciones del menú, en el orden del Figma.
// "pagina" es el nombre que usamos para saber cuál marcar como activa.
// Las que aún no tienen página apuntan a un ancla (#) y no tienen "pagina".
// (Direcciones y Métodos de pago ya no están: en el Figma nuevo van dentro de "Mis datos".
//  Ayuda tampoco: está en el footer.)
const opciones = [
    { icono: iconoResumen, texto: "Resumen", enlace: "/cuenta", pagina: "resumen" },
    { icono: iconoPedidos, texto: "Mis pedidos", enlace: "#mis-pedidos", pagina: "" },
    { icono: iconoSuscripcion, texto: "Mi suscripción", enlace: "/cuenta/suscripcion", pagina: "suscripcion" },
    { icono: iconoMisDatos, texto: "Mis datos", enlace: "/cuenta/mis-datos", pagina: "datos" },
    { icono: iconoFavoritos, texto: "Favoritos", enlace: "/cuenta/favoritos", pagina: "favoritos" },
]

// Dibuja un ícono que toma el color del texto que lo rodea.
// Usamos el SVG como "máscara" (como un molde): el color lo pone el CSS (.icono-menu).
// Así el mismo ícono se ve café en reposo y verde cuando la opción está activa.
function IconoMenu({ icono }: { icono: string }) {
    // Las comillas dentro de url("...") son necesarias: Vite convierte los SVG chicos en texto
    // con espacios y paréntesis, y sin comillas el navegador no lo entiende (se ve un cuadrado).
    const mascara = 'url("' + icono + '")'
    return (
        <span
            className="icono-menu"
            aria-hidden="true"   // es decorativo: el lector de pantalla ya lee el texto
            style={{ maskImage: mascara, WebkitMaskImage: mascara }}
        ></span>
    )
}

type MenuLateralProps = {
    paginaActual: string        // "resumen", "suscripcion", "datos" o "favoritos": cuál opción marcar como activa
    usuario: Usuario            // quien inició sesión: para el saludo y para saber si es ADMIN
    onCerrarSesion: () => void  // se llama al apretar "Cerrar sesión"
}

function MenuLateral({ paginaActual, usuario, onCerrarSesion }: MenuLateralProps) {
    // true solo si el rol del usuario es ADMIN (para mostrar el enlace al panel).
    const esAdmin = usuario.rol === "ADMIN"

    return(
    <aside className="menu-lateral">
      {/* Saludo de arriba del menú (Figma: "Hola, Camila" y debajo el email) */}
      <div className="saludo-menu-lateral">
        <p className="saludo-nombre">Hola, {usuario.nombre}</p>
        <p className="saludo-email">{usuario.email}</p>
      </div>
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
                    <IconoMenu icono={opcion.icono}></IconoMenu>
                    <span>{opcion.texto}</span>
                  </Link>
                )
            }

            // Las demás todavía son anclas (#): un <a> normal.
            return (
              <a key={opcion.texto} href={opcion.enlace} className="item-menu-lateral">
                <IconoMenu icono={opcion.icono}></IconoMenu>
                <span>{opcion.texto}</span>
              </a>
            )
        })}

        {/* Solo los ADMIN ven este enlace (&& = "si lo de la izquierda es true, dibuja lo de la derecha") */}
        {esAdmin && (
          <Link to="/admin/productos" className="item-menu-lateral">
            <IconoMenu icono={iconoAdministracion}></IconoMenu>
            <span>Panel de administración</span>
          </Link>
        )}

        <Link to="/" className="item-menu-lateral" onClick={onCerrarSesion}>
          <IconoMenu icono={iconoCerrarSesion}></IconoMenu>
          <span>Cerrar sesión</span>
        </Link>
      </nav>
    </aside>
    )
}

export {MenuLateral}
