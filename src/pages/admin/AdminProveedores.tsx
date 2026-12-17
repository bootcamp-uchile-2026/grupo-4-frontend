// RESUMEN: página Productores del panel de administración (/admin/proveedores, Figma Flujo 9 A4).
// - Lista los productores (foto redonda, nombre, email y teléfono) con un buscador por nombre o email.
// - "+ Nuevo productor" y "Editar" abren el modal de productor (A4.1 / A4.2).
// - "Eliminar" abre un modal para confirmar (A4.3) y después hace DELETE /proveedores/{id}.
// - Mientras carga muestra un esqueleto (A4.0).
// Diferencia con el Figma: el texto de eliminar no dice qué pasa con sus productos ("quedarán sin
// productor asignado"), porque no sabemos si la API los borra o los deja. Solo dice cuántos tiene.
import { useEffect, useState } from "react"
import { ModalProveedor } from "../../components/admin/modal_proveedor"
import { ModalConfirmar } from "../../components/admin/modal_confirmar"
import { URL_PROVEEDORES, URL_PRODUCTOS, fetchConLimite, leerMensajeError, fotoPrincipal } from "../../datos/api"
import type { ProveedorApi, ProductoApi } from "../../datos/api"
import { formatoTelefono } from "../../datos/mis_datos"   // "+56912345678" → "+56 9 1234 5678"
import iconoLupa from "../../assets/iconos/lupa.svg"
import iconoMas from "../../assets/iconos/mas-crema.svg"
import iconoEditar from "../../assets/iconos/editar-16.svg"
import iconoBasurero from "../../assets/iconos/basurero.svg"
import "../../components/cuenta/cuenta.css"
import "../../components/esqueleto/esqueleto.css"
import "../../components/admin/admin.css"

type AdminProveedoresProps = {
    token: string
}

// Para dibujar 5 filas grises en el esqueleto (map necesita una lista).
const FILAS_ESQUELETO = [1, 2, 3, 4, 5]

function AdminProveedores({ token }: AdminProveedoresProps) {
    const [proveedores, setProveedores] = useState<ProveedorApi[]>([])
    // Los productos solo sirven para contar cuántos tiene cada productor (en el texto de eliminar).
    const [productos, setProductos] = useState<ProductoApi[]>([])
    const [cargando, setCargando] = useState(true)
    const [error, setError] = useState("")
    const [aviso, setAviso] = useState("")
    const [busqueda, setBusqueda] = useState("")

    // Modal de productor: abierto o cerrado, y cuál se edita (null = "Nuevo productor").
    const [modalAbierto, setModalAbierto] = useState(false)
    const [proveedorEditado, setProveedorEditado] = useState<ProveedorApi | null>(null)

    // Modal de eliminar: el productor a eliminar (null = cerrado).
    const [proveedorAEliminar, setProveedorAEliminar] = useState<ProveedorApi | null>(null)
    const [eliminando, setEliminando] = useState(false)
    const [errorEliminar, setErrorEliminar] = useState("")

    // READ: productores y productos (los dos son públicos, no necesitan token).
    useEffect(() => {
        async function cargarDatos() {
            try {
                const respuestaProveedores = await fetch(URL_PROVEEDORES)
                const respuestaProductos = await fetch(URL_PRODUCTOS)
                if (!respuestaProveedores.ok || !respuestaProductos.ok) {
                    throw new Error("La solicitud no fue exitosa")
                }
                setProveedores(await respuestaProveedores.json())
                setProductos(await respuestaProductos.json())
            } catch (errorCarga) {
                console.error("Error:", errorCarga)
                setError("No pudimos cargar los productores. Intenta de nuevo en unos minutos.")
            }
            setCargando(false)
        }
        cargarDatos()
    }, [])

    // Cuenta cuántos productos son de ese productor.
    function cantidadProductos(proveedorId: number) {
        let cantidad = 0
        for (const producto of productos) {
            if (producto.proveedorId === proveedorId) {
                cantidad = cantidad + 1
            }
        }
        return cantidad
    }

    function abrirNuevo() {
        setAviso("")
        setProveedorEditado(null)
        setModalAbierto(true)
    }

    function abrirEditar(proveedor: ProveedorApi) {
        setAviso("")
        setProveedorEditado(proveedor)
        setModalAbierto(true)
    }

    // El modal avisa que guardó: actualizamos la tabla y lo cerramos.
    function proveedorGuardado(guardado: ProveedorApi, avisoExtra: string) {
        if (proveedorEditado === null) {
            setProveedores([...proveedores, guardado])
            setAviso("Creaste a «" + guardado.nombre + "»." + avisoExtra)
        } else {
            setProveedores(proveedores.map((p) => (p.id === guardado.id ? guardado : p)))
            setAviso("Guardaste los cambios de «" + guardado.nombre + "»." + avisoExtra)
        }
        setModalAbierto(false)
    }

    function abrirEliminar(proveedor: ProveedorApi) {
        setAviso("")
        setErrorEliminar("")
        setProveedorAEliminar(proveedor)
    }

    // DELETE: se llama desde el botón "Eliminar productor" del modal de confirmar.
    async function eliminarProveedor() {
        if (proveedorAEliminar === null) {
            return
        }
        setEliminando(true)
        setErrorEliminar("")
        try {
            const respuesta = await fetchConLimite(URL_PROVEEDORES + "/" + proveedorAEliminar.id, {
                method: "DELETE",
                headers: { "Authorization": "Bearer " + token },
            })
            if (respuesta.status === 401) {
                throw new Error("Tu sesión expiró. Cierra sesión y vuelve a ingresar para eliminar.")
            }
            if (!respuesta.ok) {
                throw new Error(await leerMensajeError(respuesta))
            }
            setProveedores(proveedores.filter((p) => p.id !== proveedorAEliminar.id))
            setAviso("Eliminaste a «" + proveedorAEliminar.nombre + "».")
            setProveedorAEliminar(null)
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

    // BUSCAR: por nombre o email (sin importar mayúsculas).
    const textoBuscado = busqueda.trim().toLowerCase()
    const proveedoresEncontrados = proveedores.filter((proveedor) => {
        const enNombre = proveedor.nombre.toLowerCase().includes(textoBuscado)
        const enEmail = proveedor.email.toLowerCase().includes(textoBuscado)
        return enNombre || enEmail
    })

    // "5 productores" (o "1 productor").
    let textoCantidad = proveedoresEncontrados.length + " productores"
    if (proveedoresEncontrados.length === 1) {
        textoCantidad = "1 productor"
    }

    // Texto del modal de eliminar (Figma A4.3).
    let descripcionEliminar = ""
    if (proveedorAEliminar !== null) {
        const cantidad = cantidadProductos(proveedorAEliminar.id)
        descripcionEliminar = "Vas a eliminar «" + proveedorAEliminar.nombre + "»."
        if (cantidad === 1) {
            descripcionEliminar = descripcionEliminar + " Tiene 1 producto en la tienda."
        } else if (cantidad > 1) {
            descripcionEliminar = descripcionEliminar + " Tiene " + cantidad + " productos en la tienda."
        }
        descripcionEliminar = descripcionEliminar + " Esta acción no se puede deshacer."
    }

    const titulo = (
        <div className="titulo-panel-admin">
            <p className="antetitulo-panel-admin">PANEL DE ADMINISTRACIÓN</p>
            <h1>Productores</h1>
            <p className="bajada-panel-admin">Gestiona los productores, sus datos de contacto y su perfil en la tienda.</p>
        </div>
    )

    // Mientras carga: el esqueleto (barra de herramientas y 5 filas grises).
    if (cargando) {
        return (
            <div className="resumen-admin" aria-busy="true">
                {titulo}
                <p className="sr-only">Cargando productores...</p>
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
                        <span className="esqueleto esqueleto-linea esqueleto-columna-foto-redonda"></span>
                        <span className="esqueleto esqueleto-linea esqueleto-larga"></span>
                        <span className="esqueleto esqueleto-linea esqueleto-media"></span>
                        <span className="esqueleto esqueleto-linea esqueleto-columna-acciones"></span>
                    </div>
                    {FILAS_ESQUELETO.map((numero) => (
                        <div key={numero} className="esqueleto-fila-admin">
                            <span className="esqueleto esqueleto-linea esqueleto-corta"></span>
                            <span className="esqueleto esqueleto-foto-admin esqueleto-foto-redonda"></span>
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

            <div className="barra-herramientas-admin">
                <div className="buscador-panel-admin">
                    <label htmlFor="buscar-productor" className="sr-only">Buscar productores</label>
                    <img src={iconoLupa} alt="" width="20" height="20" />
                    <input id="buscar-productor" type="search" placeholder="Busca por nombre o email"
                        value={busqueda} onChange={(evento) => setBusqueda(evento.target.value)} />
                </div>
                <button type="button" className="boton boton-primario boton-mis-datos" onClick={abrirNuevo}>
                    <img src={iconoMas} alt="" width="20" height="20" />
                    Nuevo productor
                </button>
            </div>

            <p className="cantidad-admin" role="status">{textoCantidad}</p>
            {aviso && <p className="aviso-admin" role="status">{aviso}</p>}

            <div className="tabla-admin-deslizable">
                <table className="tabla-admin">
                    <thead>
                        <tr>
                            <th className="columna-numero">Id</th>
                            <th className="columna-foto-redonda">Foto</th>
                            <th>Nombre</th>
                            <th>Email</th>
                            <th>Teléfono</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {proveedoresEncontrados.map((proveedor) => (
                            <tr key={proveedor.id}>
                                <td className="columna-numero">{proveedor.id}</td>
                                <td className="columna-foto-redonda">
                                    {/* Foto redonda de 40px (Figma). Si no tiene, se ve el círculo gris. */}
                                    <div className="foto-tabla-admin foto-redonda-admin">
                                        {fotoPrincipal(proveedor) && <img src={fotoPrincipal(proveedor)} alt="" />}
                                    </div>
                                </td>
                                <td className="nombre-tabla-admin">{proveedor.nombre}</td>
                                <td>{proveedor.email}</td>
                                <td className="columna-sin-corte">{formatoTelefono(proveedor.telefono)}</td>
                                <td>
                                    <div className="acciones-tabla-admin">
                                        <button type="button" className="boton boton-secundario"
                                            aria-label={"Editar " + proveedor.nombre} onClick={() => abrirEditar(proveedor)}>
                                            <img src={iconoEditar} alt="" width="16" height="16" />
                                            Editar
                                        </button>
                                        <button type="button" className="boton boton-terciario boton-eliminar-admin"
                                            aria-label={"Eliminar " + proveedor.nombre} onClick={() => abrirEliminar(proveedor)}>
                                            <img src={iconoBasurero} alt="" width="16" height="16" />
                                            Eliminar
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {proveedoresEncontrados.length === 0 && (
                            <tr>
                                <td colSpan={6} className="tabla-admin-vacia">No encontramos productores con esa búsqueda.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {modalAbierto && (
                <ModalProveedor
                    proveedor={proveedorEditado}
                    token={token}
                    onGuardado={proveedorGuardado}
                    onCerrar={() => setModalAbierto(false)}
                ></ModalProveedor>
            )}

            {proveedorAEliminar !== null && (
                <ModalConfirmar
                    titulo="¿Eliminar este productor?"
                    descripcion={descripcionEliminar}
                    textoBoton="Eliminar productor"
                    procesando={eliminando}
                    error={errorEliminar}
                    onConfirmar={eliminarProveedor}
                    onCerrar={() => setProveedorAEliminar(null)}
                ></ModalConfirmar>
            )}
        </div>
    )
}

export {AdminProveedores}
