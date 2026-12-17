// RESUMEN: página Productos del panel de administración (/admin/productos, Figma Flujo 9 A2).
// - Lista los productos en una tabla de 10 por página, con buscador (nombre o productor)
//   y filtro por categoría.
// - "+ Nuevo producto" y "Editar" abren el modal de producto (A2.1 / A2.2).
// - "Eliminar" abre un modal para confirmar (A2.3) y después hace DELETE /productos/{id}.
// - Mientras carga muestra un esqueleto (A2.0).
import { useEffect, useState } from "react"
import { ModalProducto } from "../../components/admin/modal_producto"
import { ModalConfirmar } from "../../components/admin/modal_confirmar"
import { CampoSelect } from "../../components/cuenta/campos_modal"
import { Paginacion } from "../../components/catalogo/paginacion"
import { formatoPrecio } from "../../components/carrito/formato_precio"   // convierte 5000 en "$5.000"
import { URL_PRODUCTOS, URL_PROVEEDORES, URL_CATEGORIAS, fetchConLimite, leerMensajeError, fotoPrincipal } from "../../datos/api"
import type { ProductoApi, ProveedorApi, CategoriaApi } from "../../datos/api"
import iconoLupa from "../../assets/iconos/lupa.svg"
import iconoMas from "../../assets/iconos/mas-crema.svg"
import iconoEditar from "../../assets/iconos/editar-16.svg"
import iconoBasurero from "../../assets/iconos/basurero.svg"
import "../../components/cuenta/cuenta.css"
import "../../components/esqueleto/esqueleto.css"
import "../../components/admin/admin.css"

type AdminProductosProps = {
    token: string
}

// Cuántos productos se muestran en cada página de la tabla.
const PRODUCTOS_POR_PAGINA = 10

// Para dibujar 10 filas grises en el esqueleto (map necesita una lista).
const FILAS_ESQUELETO = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

function AdminProductos({ token }: AdminProductosProps) {
    const [productos, setProductos] = useState<ProductoApi[]>([])
    const [proveedores, setProveedores] = useState<ProveedorApi[]>([])
    const [categorias, setCategorias] = useState<CategoriaApi[]>([])
    const [cargando, setCargando] = useState(true)
    const [error, setError] = useState("")
    // Mensaje después de guardar o eliminar (ej: "Guardaste «Queso de cabra»."). "" = sin mensaje.
    const [aviso, setAviso] = useState("")

    // Buscador, filtro y página.
    const [busqueda, setBusqueda] = useState("")
    const [categoriaElegida, setCategoriaElegida] = useState("")   // "" = Todas
    const [pagina, setPagina] = useState(1)

    // Modal de producto: abierto o cerrado, y cuál se edita (null = "Nuevo producto").
    const [modalAbierto, setModalAbierto] = useState(false)
    const [productoEditado, setProductoEditado] = useState<ProductoApi | null>(null)

    // Modal de eliminar: el producto a eliminar (null = cerrado).
    const [productoAEliminar, setProductoAEliminar] = useState<ProductoApi | null>(null)
    const [eliminando, setEliminando] = useState(false)
    const [errorEliminar, setErrorEliminar] = useState("")

    // READ: productos, proveedores y categorías (los tres son públicos).
    useEffect(() => {
        async function cargarDatos() {
            try {
                const respuestaProductos = await fetch(URL_PRODUCTOS)
                const respuestaProveedores = await fetch(URL_PROVEEDORES)
                const respuestaCategorias = await fetch(URL_CATEGORIAS)
                if (!respuestaProductos.ok || !respuestaProveedores.ok || !respuestaCategorias.ok) {
                    throw new Error("La solicitud no fue exitosa")
                }
                setProductos(await respuestaProductos.json())
                setProveedores(await respuestaProveedores.json())
                setCategorias(await respuestaCategorias.json())
            } catch (errorCarga) {
                console.error("Error:", errorCarga)
                setError("No pudimos cargar los productos. Intenta de nuevo en unos minutos.")
            }
            setCargando(false)
        }
        cargarDatos()
    }, [])

    // Busca el nombre del productor de un producto ("" si no lo encuentra).
    function nombreProductor(proveedorId: number) {
        const proveedor = proveedores.find((p) => p.id === proveedorId)
        if (proveedor) {
            return proveedor.nombre
        }
        return ""
    }

    // Al buscar o filtrar volvemos a la página 1 (puede que haya menos páginas).
    function cambiarBusqueda(texto: string) {
        setBusqueda(texto)
        setPagina(1)
    }

    function cambiarCategoria(categoriaId: string) {
        setCategoriaElegida(categoriaId)
        setPagina(1)
    }

    function abrirNuevo() {
        setAviso("")
        setProductoEditado(null)
        setModalAbierto(true)
    }

    function abrirEditar(producto: ProductoApi) {
        setAviso("")
        setProductoEditado(producto)
        setModalAbierto(true)
    }

    // El modal avisa que guardó: actualizamos la tabla y lo cerramos.
    function productoGuardado(guardado: ProductoApi, avisoExtra: string) {
        if (productoEditado === null) {
            // Nuevo: lo sumamos al final de la lista ([...lista, nuevo] = copia + el nuevo).
            setProductos([...productos, guardado])
            setAviso("Creaste «" + guardado.nombre + "»." + avisoExtra)
        } else {
            // Editado: map cambia solo el que tiene el mismo id y deja los demás igual.
            setProductos(productos.map((p) => (p.id === guardado.id ? guardado : p)))
            setAviso("Guardaste los cambios de «" + guardado.nombre + "»." + avisoExtra)
        }
        setModalAbierto(false)
    }

    function abrirEliminar(producto: ProductoApi) {
        setAviso("")
        setErrorEliminar("")
        setProductoAEliminar(producto)
    }

    // DELETE: se llama desde el botón "Eliminar producto" del modal de confirmar.
    async function eliminarProducto() {
        if (productoAEliminar === null) {
            return
        }
        setEliminando(true)
        setErrorEliminar("")
        try {
            const respuesta = await fetchConLimite(URL_PRODUCTOS + "/" + productoAEliminar.id, {
                method: "DELETE",
                headers: { "Authorization": "Bearer " + token },
            })
            if (respuesta.status === 401) {
                throw new Error("Tu sesión expiró. Cierra sesión y vuelve a ingresar para eliminar.")
            }
            if (!respuesta.ok) {
                throw new Error(await leerMensajeError(respuesta))
            }
            // filter: nos quedamos con todos MENOS el eliminado.
            setProductos(productos.filter((p) => p.id !== productoAEliminar.id))
            setAviso("Eliminaste «" + productoAEliminar.nombre + "».")
            setProductoAEliminar(null)
        } catch (errorBorrar) {
            console.error("Error:", errorBorrar)
            if (errorBorrar instanceof Error) {
                setErrorEliminar(errorBorrar.message)
            } else {
                setErrorEliminar(String(errorBorrar))
            }
        }
        setEliminando(false)
    }

    // 1) FILTRAR: por categoría (si se eligió una) y por lo escrito en el buscador.
    //    toLowerCase pasa todo a minúsculas: "QUESO", "queso" y "Queso" encuentran lo mismo.
    const textoBuscado = busqueda.trim().toLowerCase()
    const productosEncontrados = productos.filter((producto) => {
        if (categoriaElegida !== "" && producto.categoriaId !== Number(categoriaElegida)) {
            return false
        }
        const enNombre = producto.nombre.toLowerCase().includes(textoBuscado)
        const enProductor = nombreProductor(producto.proveedorId).toLowerCase().includes(textoBuscado)
        return enNombre || enProductor
    })

    // 2) PAGINAR: Math.ceil redondea hacia arriba (15 / 10 = 1,5 → 2 páginas). Mínimo 1 página.
    const totalPaginas = Math.max(1, Math.ceil(productosEncontrados.length / PRODUCTOS_POR_PAGINA))
    // Si se eliminó el último de la última página, esa página ya no existe: Math.min nos deja en la última.
    const paginaActual = Math.min(pagina, totalPaginas)
    const inicio = (paginaActual - 1) * PRODUCTOS_POR_PAGINA
    // slice(desde, hasta) corta un pedazo de la lista. Página 1 → del 0 al 10, página 2 → del 10 al 20...
    const productosDeLaPagina = productosEncontrados.slice(inicio, inicio + PRODUCTOS_POR_PAGINA)

    // "15 productos · mostrando 1 a 10" (Figma). Sin resultados: solo "0 productos".
    let textoCantidad = productosEncontrados.length + " productos"
    if (productosDeLaPagina.length > 0) {
        textoCantidad = textoCantidad + " · mostrando " + (inicio + 1) + " a " + (inicio + productosDeLaPagina.length)
    }

    // Texto del modal de eliminar (Figma A2.3).
    let descripcionEliminar = ""
    if (productoAEliminar !== null) {
        const productor = nombreProductor(productoAEliminar.proveedorId)
        descripcionEliminar = "Vas a eliminar «" + productoAEliminar.nombre + "»"
        if (productor) {
            descripcionEliminar = descripcionEliminar + " de " + productor
        }
        descripcionEliminar = descripcionEliminar + ". Dejará de mostrarse en la tienda y esta acción no se puede deshacer."
    }

    // El título va siempre (también mientras carga).
    const titulo = (
        <div className="titulo-panel-admin">
            <p className="antetitulo-panel-admin">PANEL DE ADMINISTRACIÓN</p>
            <h1>Productos</h1>
            <p className="bajada-panel-admin">Administra el catálogo: precios, fotos y disponibilidad de cada producto.</p>
        </div>
    )

    // Mientras carga: el esqueleto (barra de herramientas y 10 filas grises).
    if (cargando) {
        return (
            <div className="resumen-admin" aria-busy="true">
                {titulo}
                <p className="sr-only">Cargando productos...</p>
                <div className="esqueleto-barra-admin" aria-hidden="true">
                    {/* Buscador: caja con borde, círculo de la lupa y línea del texto */}
                    <div className="buscador-panel-admin">
                        <span className="esqueleto esqueleto-circulo-admin"></span>
                        <span className="esqueleto esqueleto-linea esqueleto-larga"></span>
                    </div>
                    <span className="esqueleto esqueleto-boton-admin"></span>
                </div>
                <div aria-hidden="true">
                    {/* Fila de títulos de columnas (líneas grises, sin fondo) */}
                    <div className="esqueleto-fila-admin esqueleto-encabezado-admin">
                        <span className="esqueleto esqueleto-linea esqueleto-corta"></span>
                        <span className="esqueleto esqueleto-linea esqueleto-columna-foto"></span>
                        <span className="esqueleto esqueleto-linea esqueleto-larga"></span>
                        <span className="esqueleto esqueleto-linea esqueleto-media"></span>
                        <span className="esqueleto esqueleto-linea esqueleto-columna-acciones"></span>
                    </div>
                    {FILAS_ESQUELETO.map((numero) => (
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
            </div>
        )
    }

    if (error) {
        return (
            <div className="resumen-admin">
                {titulo}
                <p className="mensaje-error-admin" role="alert">{error}</p>
            </div>
        )
    }

    return (
        <div className="resumen-admin">
            {titulo}

            {/* Barra de herramientas: buscador, filtro de categoría y "+ Nuevo producto" */}
            <div className="barra-herramientas-admin">
                <div className="buscador-panel-admin">
                    {/* La etiqueta no se ve (sr-only) pero el lector de pantalla la lee */}
                    <label htmlFor="buscar-producto" className="sr-only">Buscar productos</label>
                    <img src={iconoLupa} alt="" width="20" height="20" />
                    <input id="buscar-producto" type="search" placeholder="Busca por nombre o productor"
                        value={busqueda} onChange={(evento) => cambiarBusqueda(evento.target.value)} />
                </div>
                <div className="filtro-categoria-admin">
                    <CampoSelect id="filtro-categoria" etiqueta="Categoría"
                        valor={categoriaElegida} onCambiar={cambiarCategoria}>
                        <option value="">Todas</option>
                        {categorias.map((categoria) => (
                            <option key={categoria.id} value={categoria.id}>{categoria.nombre}</option>
                        ))}
                    </CampoSelect>
                </div>
                <button type="button" className="boton boton-primario boton-mis-datos" onClick={abrirNuevo}>
                    <img src={iconoMas} alt="" width="20" height="20" />
                    Nuevo producto
                </button>
            </div>

            {/* role="status": el lector de pantalla avisa el mensaje sin mover el foco */}
            <p className="cantidad-admin" role="status">{textoCantidad}</p>
            {aviso && <p className="aviso-admin" role="status">{aviso}</p>}

            <div className="tabla-admin-deslizable">
                <table className="tabla-admin">
                    <thead>
                        <tr>
                            <th className="columna-numero">Id</th>
                            <th className="columna-foto">Foto</th>
                            <th>Nombre</th>
                            <th>Productor</th>
                            <th>Precio</th>
                            <th>Descuento</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {productosDeLaPagina.map((producto) => (
                            <tr key={producto.id}>
                                <td className="columna-numero">{producto.id}</td>
                                <td className="columna-foto">
                                    <div className="foto-tabla-admin">
                                        {fotoPrincipal(producto) && <img src={fotoPrincipal(producto)} alt="" />}
                                    </div>
                                </td>
                                <td className="nombre-tabla-admin">{producto.nombre}</td>
                                <td className="columna-sin-corte">{nombreProductor(producto.proveedorId)}</td>
                                <td className="columna-sin-corte">{formatoPrecio(producto.precio)}</td>
                                {/* Sin descuento se ve una raya "—" (Figma) */}
                                <td className="columna-sin-corte">{producto.descuento > 0 ? producto.descuento + "%" : "—"}</td>
                                <td>
                                    <div className="acciones-tabla-admin">
                                        {/* aria-label: el lector dice "Editar Queso de cabra" y no solo "Editar" */}
                                        <button type="button" className="boton boton-secundario"
                                            aria-label={"Editar " + producto.nombre} onClick={() => abrirEditar(producto)}>
                                            <img src={iconoEditar} alt="" width="16" height="16" />
                                            Editar
                                        </button>
                                        <button type="button" className="boton boton-terciario boton-eliminar-admin"
                                            aria-label={"Eliminar " + producto.nombre} onClick={() => abrirEliminar(producto)}>
                                            <img src={iconoBasurero} alt="" width="16" height="16" />
                                            Eliminar
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {/* Si la búsqueda no encuentra nada, una fila con el aviso (colSpan = ocupa las 7 columnas) */}
                        {productosDeLaPagina.length === 0 && (
                            <tr>
                                <td colSpan={7} className="tabla-admin-vacia">No encontramos productos con esa búsqueda.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* La paginación solo si hay más de una página */}
            {totalPaginas > 1 && (
                <Paginacion pagina={paginaActual} totalPaginas={totalPaginas} onCambiarPagina={setPagina}></Paginacion>
            )}

            {/* Los modales solo se dibujan mientras están abiertos */}
            {modalAbierto && (
                <ModalProducto
                    producto={productoEditado}
                    proveedores={proveedores}
                    categorias={categorias}
                    token={token}
                    onGuardado={productoGuardado}
                    onCerrar={() => setModalAbierto(false)}
                ></ModalProducto>
            )}

            {productoAEliminar !== null && (
                <ModalConfirmar
                    titulo="¿Eliminar este producto?"
                    descripcion={descripcionEliminar}
                    textoBoton="Eliminar producto"
                    procesando={eliminando}
                    error={errorEliminar}
                    onConfirmar={eliminarProducto}
                    onCerrar={() => setProductoAEliminar(null)}
                ></ModalConfirmar>
            )}
        </div>
    )
}

export {AdminProductos}
