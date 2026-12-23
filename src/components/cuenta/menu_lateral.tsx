// RESUMEN: menú de la izquierda en "Mi cuenta" (Figma: "Menú Mi cuenta desktop").
// Arriba saluda al usuario ("Hola, Camila" + su email). Marca en verde la página en que está
// el usuario y, si es ADMIN, agrega "Panel de administración". Dentro del panel, debajo aparecen
// sus subsecciones (Resumen, Productos, Categorías, Productores y Usuarios), como en el Figma A1,
// más "Pedidos" (dic 2026, no está en el Figma: sirve para cambiar el estado de los pedidos).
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
import iconoCategorias from "../../assets/iconos/categorias.svg"
import iconoProductores from "../../assets/iconos/productores.svg"
import iconoUsuarios from "../../assets/iconos/usuarios.svg"
import iconoBolsa from "../../assets/iconos/bolsa-verde.svg"

// Opciones del menú, en el orden del Figma.
// "pagina" es el nombre que usamos para saber cuál marcar como activa.
// (Direcciones y Métodos de pago ya no están: en el Figma nuevo van dentro de "Mis datos".
//  Ayuda tampoco: está en el footer.)
const opciones = [
    { icono: iconoResumen, texto: "Resumen", enlace: "/cuenta", pagina: "resumen" },
    { icono: iconoPedidos, texto: "Mis pedidos", enlace: "/cuenta/pedidos", pagina: "pedidos" },
    { icono: iconoSuscripcion, texto: "Mi suscripción", enlace: "/cuenta/suscripcion", pagina: "suscripcion" },
    { icono: iconoMisDatos, texto: "Mis datos", enlace: "/cuenta/mis-datos", pagina: "datos" },
    { icono: iconoFavoritos, texto: "Favoritos", enlace: "/cuenta/favoritos", pagina: "favoritos" },
]

// Subsecciones del panel de administración (solo se ven cuando el ADMIN está dentro del panel).
// Sus "pagina" empiezan con "admin-" para distinguirlas de las de arriba.
const opcionesAdmin = [
    { icono: iconoResumen, texto: "Resumen", enlace: "/admin", pagina: "admin-resumen" },
    { icono: iconoPedidos, texto: "Productos", enlace: "/admin/productos", pagina: "admin-productos" },
    { icono: iconoCategorias, texto: "Categorías", enlace: "/admin/categorias", pagina: "admin-categorias" },
    { icono: iconoProductores, texto: "Productores", enlace: "/admin/proveedores", pagina: "admin-proveedores" },
    { icono: iconoUsuarios, texto: "Usuarios", enlace: "/admin/usuarios", pagina: "admin-usuarios" },
    // Pedidos no está en el Figma (dic 2026): va al final para no cambiar el orden del diseño.
    { icono: iconoBolsa, texto: "Pedidos", enlace: "/admin/pedidos", pagina: "admin-pedidos" },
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

// Una opción del menú: ícono + texto. Si es la página actual, se pinta verde ("activo").
type ItemMenuProps = {
    icono: string
    texto: string
    enlace: string
    activo: boolean
}

function ItemMenu({ icono, texto, enlace, activo }: ItemMenuProps) {
    return (
      <Link
        to={enlace}
        className={activo ? "item-menu-lateral activo" : "item-menu-lateral"}
        // aria-current="page" le avisa al lector de pantalla que esta es la página actual
        aria-current={activo ? "page" : undefined}
      >
        <IconoMenu icono={icono}></IconoMenu>
        <span>{texto}</span>
      </Link>
    )
}

type MenuLateralProps = {
    // Cuál opción marcar como activa: "resumen", "pedidos", "suscripcion", "datos", "favoritos"
    // o, dentro del panel, "admin-resumen", "admin-productos", "admin-categorias", "admin-proveedores", "admin-usuarios" o "admin-pedidos".
    paginaActual: string
    usuario: Usuario            // quien inició sesión: para el saludo y para saber si es ADMIN
    onCerrarSesion: () => void  // se llama al apretar "Cerrar sesión"
}

function MenuLateral({ paginaActual, usuario, onCerrarSesion }: MenuLateralProps) {
    // true solo si el rol del usuario es ADMIN (para mostrar el enlace al panel).
    const esAdmin = usuario.rol === "ADMIN"
    // true si está dentro del panel: las páginas del panel empiezan con "admin-".
    // startsWith revisa si un texto EMPIEZA con otro: "admin-productos".startsWith("admin-") → true
    const enPanel = paginaActual.startsWith("admin-")

    return(
    <aside className="menu-lateral">
      {/* Saludo de arriba del menú (Figma: "Hola, Camila" y debajo el email) */}
      <div className="saludo-menu-lateral">
        <p className="saludo-nombre">Hola, {usuario.nombre}</p>
        <p className="saludo-email">{usuario.email}</p>
      </div>
      <nav className="lista-menu-lateral" aria-label="Mi cuenta">
        {opciones.map((opcion) => (
          <ItemMenu
            key={opcion.texto}
            icono={opcion.icono}
            texto={opcion.texto}
            enlace={opcion.enlace}
            activo={opcion.pagina === paginaActual}
          ></ItemMenu>
        ))}

        {/* Solo los ADMIN ven el panel (&& = "si lo de la izquierda es true, dibuja lo de la derecha").
            Queda marcado mientras está en cualquier página del panel. */}
        {esAdmin && (
          <ItemMenu icono={iconoAdministracion} texto="Panel de administración" enlace="/admin" activo={enPanel}></ItemMenu>
        )}

        {/* Dentro del panel, sus subsecciones aparecen debajo, con sangría */}
        {esAdmin && enPanel && (
          <div className="subsecciones-panel">
            {opcionesAdmin.map((opcion) => (
              <ItemMenu
                key={opcion.texto}
                icono={opcion.icono}
                texto={opcion.texto}
                enlace={opcion.enlace}
                activo={opcion.pagina === paginaActual}
              ></ItemMenu>
            ))}
          </div>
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
