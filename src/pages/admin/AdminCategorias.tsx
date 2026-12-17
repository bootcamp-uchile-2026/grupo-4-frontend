// RESUMEN: página Categorías del panel de administración (/admin/categorias, Figma Flujo 9 A3).
// - Lista las categorías con cuántos productos tiene cada una, y un buscador por nombre.
// - "+ Nueva categoría" y "Editar" abren el modal de categoría (A3.1 / A3.2).
// - "Eliminar" abre un modal para confirmar (A3.3) y después hace DELETE /categorias/{id}.
// - Mientras carga muestra un esqueleto (A3.0).
// Diferencia con el Figma: la API no deja eliminar una categoría que tiene productos (responde 409),
// así que el texto de confirmar lo dice en vez de "sus productos quedarán sin categoría".
import { useEffect, useState } from "react"
import { ModalCategoria } from "../../components/admin/modal_categoria"
import { ModalConfirmar } from "../../components/admin/modal_confirmar"
import { URL_CATEGORIAS, URL_PRODUCTOS, fetchConLimite, leerMensajeError } from "../../datos/api"
import type { CategoriaApi, ProductoApi } from "../../datos/api"
import iconoLupa from "../../assets/iconos/lupa.svg"
import iconoMas from "../../assets/iconos/mas-crema.svg"
import iconoEditar from "../../assets/iconos/editar-16.svg"
import iconoBasurero from "../../assets/iconos/basurero.svg"
import "../../components/cuenta/cuenta.css"
import "../../components/esqueleto/esqueleto.css"
import "../../components/admin/admin.css"

type AdminCategoriasProps = {
    token: string
}

// Para dibujar 5 filas grises en el esqueleto (map necesita una lista).
const FILAS_ESQUELETO = [1, 2, 3, 4, 5]

function AdminCategorias({ token }: AdminCategoriasProps) {
    const [categorias, setCategorias] = useState<CategoriaApi[]>([])
    // Los productos solo sirven para contar cuántos tiene cada categoría.
    const [productos, setProductos] = useState<ProductoApi[]>([])
    const [cargando, setCargando] = useState(true)
    const [error, setError] = useState("")
    const [aviso, setAviso] = useState("")
    const [busqueda, setBusqueda] = useState("")

    // Modal de categoría: abierto o cerrado, y cuál se edita (null = "Nueva categoría").
    const [modalAbierto, setModalAbierto] = useState(false)
    const [categoriaEditada, setCategoriaEditada] = useState<CategoriaApi | null>(null)

    // Modal de eliminar: la categoría a eliminar (null = cerrado).
    const [categoriaAEliminar, setCategoriaAEliminar] = useState<CategoriaApi | null>(null)
    const [eliminando, setEliminando] = useState(false)
    const [errorEliminar, setErrorEliminar] = useState("")

    // READ: categorías y productos (los dos son públicos, no necesitan token).
    useEffect(() => {
        async function cargarDatos() {
            try {
                const respuestaCategorias = await fetch(URL_CATEGORIAS)
                const respuestaProductos = await fetch(URL_PRODUCTOS)
                if (!respuestaCategorias.ok || !respuestaProductos.ok) {
                    throw new Error("La solicitud no fue exitosa")
                }
                setCategorias(await respuestaCategorias.json())
                setProductos(await respuestaProductos.json())
            } catch (errorCarga) {
                console.error("Error:", errorCarga)
                setError("No pudimos cargar las categorías. Intenta de nuevo en unos minutos.")
            }
            setCargando(false)
        }
        cargarDatos()
    }, [])

    // Cuenta cuántos productos son de esa categoría.
    function cantidadProductos(categoriaId: number) {
        let cantidad = 0
        for (const producto of productos) {
            if (producto.categoriaId === categoriaId) {
                cantidad = cantidad + 1
            }
        }
        return cantidad
    }

    // "1 producto" o "6 productos".
    function textoProductos(cantidad: number) {
        if (cantidad === 1) {
            return "1 producto"
        }
        return cantidad + " productos"
    }

    function abrirNueva() {
        setAviso("")
        setCategoriaEditada(null)
        setModalAbierto(true)
    }

    function abrirEditar(categoria: CategoriaApi) {
        setAviso("")
        setCategoriaEditada(categoria)
        setModalAbierto(true)
    }

    // El modal avisa que guardó: actualizamos la tabla y lo cerramos.
    function categoriaGuardada(guardada: CategoriaApi) {
        if (categoriaEditada === null) {
            setCategorias([...categorias, guardada])
            setAviso("Creaste la categoría «" + guardada.nombre + "».")
        } else {
            setCategorias(categorias.map((c) => (c.id === guardada.id ? guardada : c)))
            setAviso("Guardaste los cambios de «" + guardada.nombre + "».")
        }
        setModalAbierto(false)
    }

    function abrirEliminar(categoria: CategoriaApi) {
        setAviso("")
        setErrorEliminar("")
        setCategoriaAEliminar(categoria)
    }

    // DELETE: se llama desde el botón "Eliminar categoría" del modal de confirmar.
    async function eliminarCategoria() {
        if (categoriaAEliminar === null) {
            return
        }
        setEliminando(true)
        setErrorEliminar("")
        try {
            const respuesta = await fetchConLimite(URL_CATEGORIAS + "/" + categoriaAEliminar.id, {
                method: "DELETE",
                headers: { "Authorization": "Bearer " + token },
            })
            if (respuesta.status === 401) {
                throw new Error("Tu sesión expiró. Cierra sesión y vuelve a ingresar para eliminar.")
            }
            // 409 = la categoría todavía tiene productos: la API no deja borrarla.
            if (respuesta.status === 409) {
                throw new Error("No se puede eliminar: la categoría todavía tiene productos. Cámbialos de categoría primero.")
            }
            if (!respuesta.ok) {
                throw new Error(await leerMensajeError(respuesta))
            }
            // filter: nos quedamos con todas MENOS la eliminada.
            setCategorias(categorias.filter((c) => c.id !== categoriaAEliminar.id))
            setAviso("Eliminaste la categoría «" + categoriaAEliminar.nombre + "».")
            setCategoriaAEliminar(null)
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

    // BUSCAR: las categorías cuyo nombre CONTIENE lo escrito (sin importar mayúsculas).
    const textoBuscado = busqueda.trim().toLowerCase()
    const categoriasEncontradas = categorias.filter((categoria) =>
        categoria.nombre.toLowerCase().includes(textoBuscado)
    )

    // "5 categorías" (o "1 categoría").
    let textoCantidad = categoriasEncontradas.length + " categorías"
    if (categoriasEncontradas.length === 1) {
        textoCantidad = "1 categoría"
    }

    // Texto del modal de eliminar (Figma A3.3, ajustado a lo que hace la API).
    let descripcionEliminar = ""
    if (categoriaAEliminar !== null) {
        const cantidad = cantidadProductos(categoriaAEliminar.id)
        descripcionEliminar = "Vas a eliminar la categoría «" + categoriaAEliminar.nombre + "»."
        if (cantidad > 0) {
            descripcionEliminar = descripcionEliminar + " Tiene " + textoProductos(cantidad)
                + ": antes de eliminarla, cámbialos a otra categoría."
        }
        descripcionEliminar = descripcionEliminar + " Esta acción no se puede deshacer."
    }

    const titulo = (
        <div className="titulo-panel-admin">
            <p className="antetitulo-panel-admin">PANEL DE ADMINISTRACIÓN</p>
            <h1>Categorías</h1>
            <p className="bajada-panel-admin">Organiza los productos del catálogo y los filtros de la tienda.</p>
        </div>
    )

    // Mientras carga: el esqueleto (barra de herramientas y 5 filas grises).
    if (cargando) {
        return (
            <div className="resumen-admin" aria-busy="true">
                {titulo}
                <p className="sr-only">Cargando categorías...</p>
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
                        <span className="esqueleto esqueleto-linea esqueleto-larga"></span>
                        <span className="esqueleto esqueleto-linea esqueleto-media"></span>
                        <span className="esqueleto esqueleto-linea esqueleto-columna-acciones"></span>
                    </div>
                    {FILAS_ESQUELETO.map((numero) => (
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

            {/* Barra de herramientas: buscador y "+ Nueva categoría" (sin filtro, a diferencia de Productos) */}
            <div className="barra-herramientas-admin">
                <div className="buscador-panel-admin">
                    <label htmlFor="buscar-categoria" className="sr-only">Buscar categorías</label>
                    <img src={iconoLupa} alt="" width="20" height="20" />
                    <input id="buscar-categoria" type="search" placeholder="Busca una categoría"
                        value={busqueda} onChange={(evento) => setBusqueda(evento.target.value)} />
                </div>
                <button type="button" className="boton boton-primario boton-mis-datos" onClick={abrirNueva}>
                    <img src={iconoMas} alt="" width="20" height="20" />
                    Nueva categoría
                </button>
            </div>

            <p className="cantidad-admin" role="status">{textoCantidad}</p>
            {aviso && <p className="aviso-admin" role="status">{aviso}</p>}

            <div className="tabla-admin-deslizable">
                <table className="tabla-admin">
                    <thead>
                        <tr>
                            <th className="columna-numero">Id</th>
                            <th>Nombre</th>
                            <th>Productos</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {categoriasEncontradas.map((categoria) => (
                            <tr key={categoria.id}>
                                <td className="columna-numero">{categoria.id}</td>
                                <td className="nombre-tabla-admin">{categoria.nombre}</td>
                                <td className="columna-sin-corte">{textoProductos(cantidadProductos(categoria.id))}</td>
                                <td>
                                    <div className="acciones-tabla-admin">
                                        <button type="button" className="boton boton-secundario"
                                            aria-label={"Editar " + categoria.nombre} onClick={() => abrirEditar(categoria)}>
                                            <img src={iconoEditar} alt="" width="16" height="16" />
                                            Editar
                                        </button>
                                        <button type="button" className="boton boton-terciario boton-eliminar-admin"
                                            aria-label={"Eliminar " + categoria.nombre} onClick={() => abrirEliminar(categoria)}>
                                            <img src={iconoBasurero} alt="" width="16" height="16" />
                                            Eliminar
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {categoriasEncontradas.length === 0 && (
                            <tr>
                                <td colSpan={4} className="tabla-admin-vacia">No encontramos categorías con esa búsqueda.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {modalAbierto && (
                <ModalCategoria
                    categoria={categoriaEditada}
                    token={token}
                    onGuardado={categoriaGuardada}
                    onCerrar={() => setModalAbierto(false)}
                ></ModalCategoria>
            )}

            {categoriaAEliminar !== null && (
                <ModalConfirmar
                    titulo="¿Eliminar esta categoría?"
                    descripcion={descripcionEliminar}
                    textoBoton="Eliminar categoría"
                    procesando={eliminando}
                    error={errorEliminar}
                    onConfirmar={eliminarCategoria}
                    onCerrar={() => setCategoriaAEliminar(null)}
                ></ModalConfirmar>
            )}
        </div>
    )
}

export {AdminCategorias}
