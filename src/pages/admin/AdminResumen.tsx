// RESUMEN: Resumen del panel de administración (/admin), según el Figma "A1. Mi cuenta › Panel · Resumen".
// Muestra 4 indicadores (productos, productores, usuarios y pedidos de este mes),
// el ranking de los productos más comprados y los últimos usuarios registrados.
// Todo viene de la API. Mientras carga muestra un esqueleto (Figma "A1.0 cargando").
// Las dos tablas tienen "Editar" y "Eliminar": abren los mismos modales de las páginas
// Productos y Usuarios (ModalProducto, ModalUsuario y ModalConfirmar).

// useState: para recordar lo que llega de la API. useEffect: para pedirlo al abrir la página.
import { useEffect, useState } from "react"
import { Link } from "react-router"
import { formatoPrecio } from "../../components/carrito/formato_precio"   // convierte 5000 en "$5.000"
import { ModalProducto } from "../../components/admin/modal_producto"
import { ModalUsuario } from "../../components/admin/modal_usuario"
import { ModalConfirmar } from "../../components/admin/modal_confirmar"
import "../../components/cuenta/cuenta.css"
import "../../components/esqueleto/esqueleto.css"
import "../../components/admin/admin.css"
import { URL_PRODUCTOS, URL_PROVEEDORES, URL_CATEGORIAS, URL_USUARIOS, URL_PEDIDOS, URL_MAS_VENDIDOS, fetchConLimite, leerMensajeError, fotoPrincipal } from "../../datos/api"
import type { ProductoApi, ProductosPaginadosApi, ProveedorApi, CategoriaApi, UsuarioApi, PedidoApi } from "../../datos/api"
import { textoRol, claseRol } from "../../datos/admin_usuarios"   // "ADMIN" → "Administrador" y el color de su etiqueta
// Íconos verdes de 24px descargados del Figma
import iconoPaquete from "../../assets/iconos/paquete-verde.svg"
import iconoTienda from "../../assets/iconos/tienda-verde.svg"
import iconoUsuario from "../../assets/iconos/usuario-verde.svg"
import iconoBolsa from "../../assets/iconos/bolsa-verde.svg"
import iconoEditar from "../../assets/iconos/editar-16.svg"
import iconoBasurero from "../../assets/iconos/basurero.svg"

// Cuántas filas mostrar en cada tabla (el Figma muestra 5 productos y 3 usuarios).
const CANTIDAD_RANKING = 5
const CANTIDAD_USUARIOS = 3

type AdminResumenProps = {
    token: string        // para pedir /usuarios (solo lo puede ver un ADMIN)
    nombre: string       // nombre del ADMIN, para el saludo
    emailActual: string  // email del ADMIN: no puede eliminar su propia cuenta ni cambiar su rol
}

function AdminResumen({ token, nombre, emailActual }: AdminResumenProps) {
    const [productos, setProductos] = useState<ProductoApi[]>([])
    const [proveedores, setProveedores] = useState<ProveedorApi[]>([])
    const [categorias, setCategorias] = useState<CategoriaApi[]>([])   // para el modal de producto
    const [usuarios, setUsuarios] = useState<UsuarioApi[]>([])
    const [pedidos, setPedidos] = useState<PedidoApi[]>([])
    const [masVendidos, setMasVendidos] = useState<ProductoApi[]>([])
    const [cargando, setCargando] = useState(true)
    const [error, setError] = useState("")
    // Mensaje después de guardar o eliminar. "" = sin mensaje.
    const [aviso, setAviso] = useState("")

    // Modales de Editar: el producto o usuario que se edita (null = cerrado).
    const [productoEditado, setProductoEditado] = useState<ProductoApi | null>(null)
    const [usuarioEditado, setUsuarioEditado] = useState<UsuarioApi | null>(null)
    // Modales de Eliminar: el producto o usuario a eliminar (null = cerrado).
    const [productoAEliminar, setProductoAEliminar] = useState<ProductoApi | null>(null)
    const [usuarioAEliminar, setUsuarioAEliminar] = useState<UsuarioApi | null>(null)
    const [eliminando, setEliminando] = useState(false)
    const [errorEliminar, setErrorEliminar] = useState("")

    // Al abrir la página pedimos todo a la API, uno después del otro.
    useEffect(() => {
        async function cargarResumen() {
            try {
                const respuestaProductos = await fetch(URL_PRODUCTOS)
                const respuestaProveedores = await fetch(URL_PROVEEDORES)
                const respuestaCategorias = await fetch(URL_CATEGORIAS)
                // /pedidos también está protegida: va con el token del ADMIN.
                const respuestaPedidos = await fetch(URL_PEDIDOS, {
                    headers: { "Authorization": "Bearer " + token },
                })
                const respuestaRanking = await fetch(URL_MAS_VENDIDOS + "&limite=" + CANTIDAD_RANKING)
                // /usuarios está protegida: va con el token del ADMIN.
                const respuestaUsuarios = await fetch(URL_USUARIOS, {
                    headers: { "Authorization": "Bearer " + token },
                })

                // 401 = el token venció (dura 15 minutos).
                if (respuestaUsuarios.status === 401 || respuestaPedidos.status === 401) {
                    throw new Error("Tu sesión expiró. Cierra sesión y vuelve a ingresar para ver el panel.")
                }
                if (!respuestaProductos.ok || !respuestaProveedores.ok || !respuestaCategorias.ok || !respuestaPedidos.ok || !respuestaRanking.ok || !respuestaUsuarios.ok) {
                    throw new Error("No pudimos cargar el resumen. Intenta de nuevo en unos minutos.")
                }

                setProductos(await respuestaProductos.json())
                setProveedores(await respuestaProveedores.json())
                setCategorias(await respuestaCategorias.json())
                setPedidos(await respuestaPedidos.json())
                // El ranking viene paginado: la lista de productos está en ".productos".
                const paginaRanking: ProductosPaginadosApi = await respuestaRanking.json()
                setMasVendidos(paginaRanking.productos)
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

    // ----- Editar -----

    function abrirEditarProducto(producto: ProductoApi) {
        setAviso("")
        setProductoEditado(producto)
    }

    function abrirEditarUsuario(usuario: UsuarioApi) {
        setAviso("")
        setUsuarioEditado(usuario)
    }

    // El producto se muestra en dos listas (todos y el ranking): lo cambiamos en las dos.
    function productoGuardado(guardado: ProductoApi, avisoExtra: string) {
        setProductos(productos.map((p) => (p.id === guardado.id ? guardado : p)))
        // Al guardado le copiamos las unidades vendidas del anterior: la respuesta de "Editar" no las trae.
        setMasVendidos(masVendidos.map((p) => (p.id === guardado.id ? { ...guardado, unidadesVendidas: p.unidadesVendidas } : p)))
        setAviso("Guardaste los cambios de «" + guardado.nombre + "»." + avisoExtra)
        setProductoEditado(null)
    }

    function usuarioGuardado(guardado: UsuarioApi, avisoExtra: string) {
        setUsuarios(usuarios.map((u) => (u.id === guardado.id ? guardado : u)))
        setAviso("Guardaste los cambios de «" + guardado.nombre + " " + guardado.apellido + "»." + avisoExtra)
        setUsuarioEditado(null)
    }

    // ----- Eliminar -----

    function abrirEliminarProducto(producto: ProductoApi) {
        setAviso("")
        setErrorEliminar("")
        setProductoAEliminar(producto)
    }

    function abrirEliminarUsuario(usuario: UsuarioApi) {
        setAviso("")
        setErrorEliminar("")
        setUsuarioAEliminar(usuario)
    }

    // Hace el DELETE. Devuelve true si salió bien; si no, muestra el error en el modal y devuelve false.
    async function borrar(url: string) {
        setEliminando(true)
        setErrorEliminar("")
        let salioBien = false
        try {
            const respuesta = await fetchConLimite(url, {
                method: "DELETE",
                headers: { "Authorization": "Bearer " + token },
            })
            if (respuesta.status === 401) {
                throw new Error("Tu sesión expiró. Cierra sesión y vuelve a ingresar para eliminar.")
            }
            if (!respuesta.ok) {
                throw new Error(await leerMensajeError(respuesta))
            }
            salioBien = true
        } catch (errorBorrar) {
            console.error("Error:", errorBorrar)
            if (errorBorrar instanceof Error) {
                setErrorEliminar(errorBorrar.message)
            } else {
                setErrorEliminar(String(errorBorrar))
            }
        }
        setEliminando(false)
        return salioBien
    }

    async function eliminarProducto() {
        if (productoAEliminar === null) {
            return
        }
        const salioBien = await borrar(URL_PRODUCTOS + "/" + productoAEliminar.id)
        if (salioBien) {
            // filter: nos quedamos con todos MENOS el eliminado (en las dos listas).
            setProductos(productos.filter((p) => p.id !== productoAEliminar.id))
            setMasVendidos(masVendidos.filter((p) => p.id !== productoAEliminar.id))
            setAviso("Eliminaste «" + productoAEliminar.nombre + "».")
            setProductoAEliminar(null)
        }
    }

    async function eliminarUsuario() {
        if (usuarioAEliminar === null) {
            return
        }
        const salioBien = await borrar(URL_USUARIOS + "/" + usuarioAEliminar.id)
        if (salioBien) {
            setUsuarios(usuarios.filter((u) => u.id !== usuarioAEliminar.id))
            setAviso("Eliminaste la cuenta de «" + usuarioAEliminar.nombre + " " + usuarioAEliminar.apellido + "».")
            setUsuarioAEliminar(null)
        }
    }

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
        // Listas de números para dibujar con map: 4 indicadores, 5 filas del ranking y 3 de usuarios.
        const indicadoresEsqueleto = [0, 1, 2, 3]
        const filasRanking: number[] = []
        for (let numero = 0; numero < CANTIDAD_RANKING; numero++) {
            filasRanking.push(numero)
        }
        const filasUsuarios: number[] = []
        for (let numero = 0; numero < CANTIDAD_USUARIOS; numero++) {
            filasUsuarios.push(numero)
        }

        // Piezas grises con la forma de la página de verdad (Figma "A1.0 cargando"):
        // 4 tarjetas, el ranking con su botón y los últimos usuarios con su botón.
        return (
          <div className="resumen-admin" aria-busy="true">
            {encabezado}
            {/* sr-only: no se ve, pero el lector de pantalla lo lee */}
            <p className="sr-only">Cargando el resumen…</p>

            <div className="indicadores-admin" aria-hidden="true">
              {indicadoresEsqueleto.map((numero) => (
                <div key={numero} className="tarjeta-acceso">
                  <span className="esqueleto esqueleto-icono-indicador"></span>
                  <span className="esqueleto esqueleto-numero-indicador"></span>
                  <span className="esqueleto esqueleto-linea" style={{ width: "80px" }}></span>
                  <span className="esqueleto esqueleto-linea" style={{ width: "64px" }}></span>
                </div>
              ))}
            </div>

            {/* Productos más comprados: título, bajada, filas con foto y botón */}
            <div className="seccion-resumen-admin" aria-hidden="true">
              <span className="esqueleto esqueleto-linea" style={{ width: "240px", height: "20px" }}></span>
              <span className="esqueleto esqueleto-linea" style={{ width: "200px" }}></span>
              <div className="esqueleto-tabla-resumen">
                {/* Fila de títulos de columnas (líneas grises, sin fondo) */}
                <div className="esqueleto-fila-admin esqueleto-encabezado-admin">
                    <span className="esqueleto esqueleto-linea esqueleto-corta"></span>
                    <span className="esqueleto esqueleto-linea esqueleto-columna-foto"></span>
                    <span className="esqueleto esqueleto-linea esqueleto-larga"></span>
                    <span className="esqueleto esqueleto-linea esqueleto-media"></span>
                    <span className="esqueleto esqueleto-linea esqueleto-columna-acciones"></span>
                </div>
                {filasRanking.map((numero) => (
                  <div key={numero} className="esqueleto-fila-admin">
                    <span className="esqueleto esqueleto-linea esqueleto-corta"></span>
                    <span className="esqueleto esqueleto-foto-admin"></span>
                    <span className="esqueleto esqueleto-linea esqueleto-larga"></span>
                    <span className="esqueleto esqueleto-linea esqueleto-media"></span>
                    <span className="esqueleto esqueleto-boton-fila-admin"></span>
                    <span className="esqueleto esqueleto-circulo-admin"></span>
                    <span className="esqueleto esqueleto-linea esqueleto-eliminar"></span>
                  </div>
                ))}
              </div>
              <span className="esqueleto esqueleto-boton-admin"></span>
            </div>

            {/* Últimos usuarios registrados: igual, pero sin foto */}
            <div className="seccion-resumen-admin" aria-hidden="true">
              <span className="esqueleto esqueleto-linea" style={{ width: "260px", height: "20px" }}></span>
              <span className="esqueleto esqueleto-linea" style={{ width: "160px" }}></span>
              <div className="esqueleto-tabla-resumen">
                {/* Fila de títulos de columnas (líneas grises, sin fondo) */}
                <div className="esqueleto-fila-admin esqueleto-encabezado-admin">
                    <span className="esqueleto esqueleto-linea esqueleto-corta"></span>
                    <span className="esqueleto esqueleto-linea esqueleto-larga"></span>
                    <span className="esqueleto esqueleto-linea esqueleto-media"></span>
                    <span className="esqueleto esqueleto-linea esqueleto-columna-acciones"></span>
                </div>
                {filasUsuarios.map((numero) => (
                  <div key={numero} className="esqueleto-fila-admin">
                    <span className="esqueleto esqueleto-linea esqueleto-corta"></span>
                    <span className="esqueleto esqueleto-linea esqueleto-larga"></span>
                    <span className="esqueleto esqueleto-linea esqueleto-media"></span>
                    <span className="esqueleto esqueleto-boton-fila-admin"></span>
                    <span className="esqueleto esqueleto-circulo-admin"></span>
                    <span className="esqueleto esqueleto-linea esqueleto-eliminar"></span>
                  </div>
                ))}
              </div>
              <span className="esqueleto esqueleto-boton-admin"></span>
            </div>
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

    // Unidades vendidas de un producto del ranking: la API las manda en "unidadesVendidas"
    // (desde diciembre de 2026). Si no vinieran, las sumamos de los pedidos como antes.
    function unidadesVendidas(producto: ProductoApi) {
        if (producto.unidadesVendidas !== undefined) {
            return producto.unidadesVendidas
        }
        let total = 0
        for (const pedido of pedidos) {
            for (const item of pedido.items) {
                if (item.productoId === producto.id) {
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

    // Textos de los modales de eliminar (los mismos de las páginas Productos y Usuarios).
    let descripcionEliminarProducto = ""
    if (productoAEliminar !== null) {
        descripcionEliminarProducto = "Vas a eliminar «" + productoAEliminar.nombre + "»"
        const productor = nombreProveedor(productoAEliminar.proveedorId)
        if (productor) {
            descripcionEliminarProducto = descripcionEliminarProducto + " de " + productor
        }
        descripcionEliminarProducto = descripcionEliminarProducto + ". Dejará de mostrarse en la tienda y esta acción no se puede deshacer."
    }
    let descripcionEliminarUsuario = ""
    if (usuarioAEliminar !== null) {
        descripcionEliminarUsuario = "Vas a eliminar a «" + usuarioAEliminar.nombre + " " + usuarioAEliminar.apellido + "» ("
            + usuarioAEliminar.email + "). Perderá el acceso a su cuenta y esta acción no se puede deshacer."
    }

    return (
      <div className="resumen-admin">
        {encabezado}

        {/* role="status": el lector de pantalla avisa el mensaje sin mover el foco */}
        {aviso && <p className="aviso-admin" role="status">{aviso}</p>}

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
            // La tabla se puede deslizar hacia el lado si no cabe en la ventana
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
                    <th>Acciones</th>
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
                      <td className="columna-sin-corte">{unidadesVendidas(producto)} u.</td>
                      <td>
                        <div className="acciones-tabla-admin">
                          <button type="button" className="boton boton-secundario"
                            aria-label={"Editar " + producto.nombre} onClick={() => abrirEditarProducto(producto)}>
                            <img src={iconoEditar} alt="" width="16" height="16" />
                            Editar
                          </button>
                          <button type="button" className="boton boton-terciario boton-eliminar-admin"
                            aria-label={"Eliminar " + producto.nombre} onClick={() => abrirEliminarProducto(producto)}>
                            <img src={iconoBasurero} alt="" width="16" height="16" />
                            Eliminar
                          </button>
                        </div>
                      </td>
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
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {ultimosUsuarios.map((usuario) => (
                  <tr key={usuario.id}>
                    <td className="columna-numero">{usuario.id}</td>
                    <td className="nombre-tabla-admin">{usuario.nombre} {usuario.apellido}</td>
                    <td>{usuario.email}</td>
                    <td>
                      {/* La etiqueta con punto: azul = Administrador, verde = Productor, crema = Cliente */}
                      <span className={claseRol(usuario.rol)}>
                        {textoRol(usuario.rol)}
                      </span>
                    </td>
                    <td>
                      <div className="acciones-tabla-admin">
                        <button type="button" className="boton boton-secundario"
                          aria-label={"Editar " + usuario.nombre + " " + usuario.apellido} onClick={() => abrirEditarUsuario(usuario)}>
                          <img src={iconoEditar} alt="" width="16" height="16" />
                          Editar
                        </button>
                        {/* Tu propia cuenta no se puede eliminar (te quedarías sin acceso al panel) */}
                        <button type="button" className="boton boton-terciario boton-eliminar-admin"
                          aria-label={"Eliminar " + usuario.nombre + " " + usuario.apellido}
                          disabled={usuario.email === emailActual}
                          title={usuario.email === emailActual ? "No puedes eliminar tu propia cuenta" : undefined}
                          onClick={() => abrirEliminarUsuario(usuario)}>
                          <img src={iconoBasurero} alt="" width="16" height="16" />
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Link to="/admin/usuarios" className="boton boton-secundario boton-mis-datos">Ver todos los usuarios</Link>
        </div>

        {/* Los modales solo se dibujan mientras están abiertos */}
        {productoEditado !== null && (
          <ModalProducto
            producto={productoEditado}
            proveedores={proveedores}
            categorias={categorias}
            token={token}
            onGuardado={productoGuardado}
            onCerrar={() => setProductoEditado(null)}
          ></ModalProducto>
        )}

        {usuarioEditado !== null && (
          <ModalUsuario
            usuario={usuarioEditado}
            esUnoMismo={usuarioEditado.email === emailActual}
            token={token}
            onGuardado={usuarioGuardado}
            onCerrar={() => setUsuarioEditado(null)}
          ></ModalUsuario>
        )}

        {productoAEliminar !== null && (
          <ModalConfirmar
            titulo="¿Eliminar este producto?"
            descripcion={descripcionEliminarProducto}
            textoBoton="Eliminar producto"
            procesando={eliminando}
            error={errorEliminar}
            onConfirmar={eliminarProducto}
            onCerrar={() => setProductoAEliminar(null)}
          ></ModalConfirmar>
        )}

        {usuarioAEliminar !== null && (
          <ModalConfirmar
            titulo="¿Eliminar este usuario?"
            descripcion={descripcionEliminarUsuario}
            textoBoton="Eliminar usuario"
            procesando={eliminando}
            error={errorEliminar}
            onConfirmar={eliminarUsuario}
            onCerrar={() => setUsuarioAEliminar(null)}
          ></ModalConfirmar>
        )}
      </div>
    )
}

export {AdminResumen}
