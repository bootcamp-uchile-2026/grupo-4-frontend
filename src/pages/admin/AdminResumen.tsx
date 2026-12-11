// RESUMEN: Resumen del panel de administración (/admin), según el Figma "A1. Mi cuenta › Panel · Resumen".
// Muestra 4 indicadores (productos, productores, usuarios y pedidos de este mes),
// el ranking de los productos más comprados y los últimos usuarios registrados.
// Todo viene de la API. Mientras carga muestra un esqueleto (Figma "A1.0 cargando").
// Las acciones Editar / Eliminar de las tablas llegan en las partes de Productos y Usuarios.

// useState: para recordar lo que llega de la API. useEffect: para pedirlo al abrir la página.
import { useEffect, useState } from "react"
import { Link } from "react-router"
import { formatoPrecio } from "../../components/carrito/formato_precio"   // convierte 5000 en "$5.000"
import "../../components/cuenta/cuenta.css"
import "../../components/esqueleto/esqueleto.css"
import "../../components/admin/admin.css"
import { URL_PRODUCTOS, URL_PROVEEDORES, URL_USUARIOS, URL_PEDIDOS, URL_TOP_VENTAS, fotoPrincipal } from "../../datos/api"
import type { ProductoApi, ProveedorApi, UsuarioApi, PedidoApi } from "../../datos/api"
// Íconos verdes de 24px descargados del Figma
import iconoPaquete from "../../assets/iconos/paquete-verde.svg"
import iconoTienda from "../../assets/iconos/tienda-verde.svg"
import iconoUsuario from "../../assets/iconos/usuario-verde.svg"
import iconoBolsa from "../../assets/iconos/bolsa-verde.svg"

// Cuántas filas mostrar en cada tabla (el Figma muestra 5 productos y 3 usuarios).
const CANTIDAD_RANKING = 5
const CANTIDAD_USUARIOS = 3

type AdminResumenProps = {
    token: string    // para pedir /usuarios (solo lo puede ver un ADMIN)
    nombre: string   // nombre del ADMIN, para el saludo
}

// Nombre del rol para mostrar en la etiqueta. Ej: "ADMIN" → "Administrador"
function textoRol(rol: string) {
    if (rol === "ADMIN") {
        return "Administrador"
    }
    if (rol === "PROVEEDOR") {
        return "Productor"
    }
    return "Cliente"
}

function AdminResumen({ token, nombre }: AdminResumenProps) {
    const [productos, setProductos] = useState<ProductoApi[]>([])
    const [proveedores, setProveedores] = useState<ProveedorApi[]>([])
    const [usuarios, setUsuarios] = useState<UsuarioApi[]>([])
    const [pedidos, setPedidos] = useState<PedidoApi[]>([])
    const [masVendidos, setMasVendidos] = useState<ProductoApi[]>([])
    const [cargando, setCargando] = useState(true)
    const [error, setError] = useState("")

    // Al abrir la página pedimos todo a la API, uno después del otro.
    useEffect(() => {
        async function cargarResumen() {
            try {
                const respuestaProductos = await fetch(URL_PRODUCTOS)
                const respuestaProveedores = await fetch(URL_PROVEEDORES)
                const respuestaPedidos = await fetch(URL_PEDIDOS)
                const respuestaRanking = await fetch(URL_TOP_VENTAS + "?limite=" + CANTIDAD_RANKING)
                // /usuarios está protegida: va con el token del ADMIN.
                const respuestaUsuarios = await fetch(URL_USUARIOS, {
                    headers: { "Authorization": "Bearer " + token },
                })

                // 401 = el token venció (dura 15 minutos).
                if (respuestaUsuarios.status === 401) {
                    throw new Error("Tu sesión expiró. Cierra sesión y vuelve a ingresar para ver el panel.")
                }
                if (!respuestaProductos.ok || !respuestaProveedores.ok || !respuestaPedidos.ok || !respuestaRanking.ok || !respuestaUsuarios.ok) {
                    throw new Error("No pudimos cargar el resumen. Intenta de nuevo en unos minutos.")
                }

                setProductos(await respuestaProductos.json())
                setProveedores(await respuestaProveedores.json())
                setPedidos(await respuestaPedidos.json())
                setMasVendidos(await respuestaRanking.json())
                setUsuarios(await respuestaUsuarios.json())
            } catch (problema) {
                // Si no llegó nada (sin internet), el error no trae nuestro mensaje: ponemos uno general.
                let mensaje = "No pudimos conectarnos con la tienda. Revisa tu conexión."
                if (problema instanceof Error && problema.message !== "Failed to fetch") {
                    mensaje = problema.message
                }
                setError(mensaje)
            } finally {
                // finally se ejecuta siempre, haya salido bien o mal.
                setCargando(false)
            }
        }
        cargarResumen()
    }, [token])

    // Encabezado de la página: se ve también mientras carga.
    const encabezado = (
      <div className="titulo-panel-admin">
        <p className="antetitulo-panel-admin">PANEL DE ADMINISTRACIÓN</p>
        <h1>Resumen</h1>
        <p className="bajada-panel-admin">Hola, {nombre}. Así va la tienda hoy.</p>
      </div>
    )

    // Mientras carga: el esqueleto (4 cuadros grises y unas líneas).
    if (cargando) {
        return (
          <div className="resumen-admin">
            {encabezado}
            <div className="indicadores-admin" aria-hidden="true">
              <span className="esqueleto esqueleto-indicador"></span>
              <span className="esqueleto esqueleto-indicador"></span>
              <span className="esqueleto esqueleto-indicador"></span>
              <span className="esqueleto esqueleto-indicador"></span>
            </div>
            <span className="esqueleto esqueleto-tabla-admin" aria-hidden="true"></span>
            {/* sr-only: no se ve, pero el lector de pantalla lo lee */}
            <p className="sr-only">Cargando el resumen…</p>
          </div>
        )
    }

    if (error !== "") {
        return (
          <div className="resumen-admin">
            {encabezado}
            <p className="mensaje-error-admin" role="alert">{error}</p>
          </div>
        )
    }

    // Pedidos de ESTE mes: comparamos el mes y el año de cada fecha con los de hoy.
    const hoy = new Date()
    let pedidosDelMes = 0
    for (const pedido of pedidos) {
        const fecha = new Date(pedido.fechaCreacion)
        if (fecha.getMonth() === hoy.getMonth() && fecha.getFullYear() === hoy.getFullYear()) {
            pedidosDelMes++
        }
    }

    // Unidades vendidas de un producto: sumamos su cantidad en todos los pedidos.
    function unidadesVendidas(idProducto: number) {
        let total = 0
        for (const pedido of pedidos) {
            for (const item of pedido.items) {
                if (item.productoId === idProducto) {
                    total += item.cantidad
                }
            }
        }
        return total
    }

    // Nombre del productor de un producto ("" si no lo encontramos).
    function nombreProveedor(idProveedor: number) {
        const proveedor = proveedores.find((p) => p.id === idProveedor)
        if (proveedor) {
            return proveedor.nombre
        }
        return ""
    }

    // Últimos usuarios: la API no trae fecha de registro, así que usamos el id
    // (cada cuenta nueva recibe un id más alto).
    // [...usuarios] hace una COPIA de la lista (sort cambia la lista que ordena, y no queremos tocar el estado).
    // sort((a, b) => a.id - b.id) la ordena por id, de menor a mayor. Después la recorremos desde el final.
    const ordenadosPorId = [...usuarios].sort((a, b) => a.id - b.id)
    const ultimosUsuarios: UsuarioApi[] = []
    for (let i = ordenadosPorId.length - 1; i >= 0; i--) {
        if (ultimosUsuarios.length < CANTIDAD_USUARIOS) {
            ultimosUsuarios.push(ordenadosPorId[i])
        }
    }

    return (
      <div className="resumen-admin">
        {encabezado}

        {/* 4 indicadores */}
        <div className="indicadores-admin">
          <div className="tarjeta-acceso">
            <img src={iconoPaquete} alt="" width="24" height="24" />
            <span className="numero-acceso">{productos.length}</span>
            <span className="titulo-acceso">Productos</span>
            <span className="bajada-acceso">en el catálogo</span>
          </div>
          <div className="tarjeta-acceso">
            <img src={iconoTienda} alt="" width="24" height="24" />
            <span className="numero-acceso">{proveedores.length}</span>
            <span className="titulo-acceso">Productores</span>
            <span className="bajada-acceso">en la tienda</span>
          </div>
          <div className="tarjeta-acceso">
            <img src={iconoUsuario} alt="" width="24" height="24" />
            <span className="numero-acceso">{usuarios.length}</span>
            <span className="titulo-acceso">Usuarios</span>
            <span className="bajada-acceso">registrados</span>
          </div>
          <div className="tarjeta-acceso">
            <img src={iconoBolsa} alt="" width="24" height="24" />
            <span className="numero-acceso">{pedidosDelMes}</span>
            <span className="titulo-acceso">Pedidos</span>
            <span className="bajada-acceso">este mes</span>
          </div>
        </div>

        {/* Productos más comprados */}
        <div className="seccion-resumen-admin">
          <div className="encabezado-pedidos-recientes">
            <h2>Productos más comprados</h2>
            <p>Ranking de ventas de la tienda</p>
          </div>

          {masVendidos.length === 0 && (
            <p className="texto-sin-pedido">Todavía no hay ventas.</p>
          )}

          {masVendidos.length > 0 && (
            // La tabla se puede deslizar hacia el lado si no cabe (en el celular)
            <div className="tabla-admin-deslizable">
              <table className="tabla-admin">
                <thead>
                  <tr>
                    <th className="columna-numero">#</th>
                    <th className="columna-foto">Foto</th>
                    <th>Nombre</th>
                    <th>Productor</th>
                    <th>Precio</th>
                    <th>Vendidos</th>
                  </tr>
                </thead>
                <tbody>
                  {masVendidos.map((producto, posicion) => (
                    <tr key={producto.id}>
                      {/* posicion parte en 0: le sumamos 1 para mostrar 1, 2, 3... */}
                      <td className="columna-numero">{posicion + 1}</td>
                      <td className="columna-foto">
                        <div className="foto-tabla-admin">
                          {fotoPrincipal(producto) && <img src={fotoPrincipal(producto)} alt="" />}
                        </div>
                      </td>
                      <td className="nombre-tabla-admin">{producto.nombre}</td>
                      <td>{nombreProveedor(producto.proveedorId)}</td>
                      <td>{formatoPrecio(producto.precio)}</td>
                      <td>{unidadesVendidas(producto.id)} u.</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <Link to="/admin/productos" className="boton boton-secundario boton-mis-datos">Ver todos los productos</Link>
        </div>

        {/* Últimos usuarios registrados */}
        <div className="seccion-resumen-admin">
          <div className="encabezado-pedidos-recientes">
            <h2>Últimos usuarios registrados</h2>
            <p>Las cuentas más nuevas</p>
          </div>

          <div className="tabla-admin-deslizable">
            <table className="tabla-admin">
              <thead>
                <tr>
                  <th className="columna-numero">Id</th>
                  <th>Nombre</th>
                  <th>Email</th>
                  <th>Rol</th>
                </tr>
              </thead>
              <tbody>
                {ultimosUsuarios.map((usuario) => (
                  <tr key={usuario.id}>
                    <td className="columna-numero">{usuario.id}</td>
                    <td className="nombre-tabla-admin">{usuario.nombre} {usuario.apellido}</td>
                    <td>{usuario.email}</td>
                    <td>
                      {/* badge-estado: la etiqueta con punto de Mi cuenta. Azul para ADMIN, crema para el resto. */}
                      <span className={usuario.rol === "ADMIN" ? "badge-estado badge-admin" : "badge-estado badge-preparacion"}>
                        {textoRol(usuario.rol)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Link to="/admin/usuarios" className="boton boton-secundario boton-mis-datos">Ver todos los usuarios</Link>
        </div>
      </div>
    )
}

export {AdminResumen}
