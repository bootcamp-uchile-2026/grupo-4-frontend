// RESUMEN: página Usuarios del panel de administración (/admin/usuarios, Figma Flujo 9 A5).
// - Lista las cuentas (nombre, email y rol con su etiqueta de color), 10 por página,
//   con buscador (nombre o email) y filtro por rol.
// - "+ Nuevo usuario" y "Editar" abren el modal de usuario (A5.1 / A5.2).
// - "Eliminar" abre un modal para confirmar (A5.3) y después hace DELETE /usuarios/{id}.
// - Mientras carga muestra un esqueleto (A5.0).
// - Tu propia cuenta no se puede eliminar desde aquí (te quedarías sin acceso al panel).
import { useEffect, useState } from "react"
import { ModalUsuario } from "../../components/admin/modal_usuario"
import { ModalConfirmar } from "../../components/admin/modal_confirmar"
import { CampoSelect } from "../../components/cuenta/campos_modal"
import { Paginacion } from "../../components/catalogo/paginacion"
import { URL_USUARIOS, fetchConLimite, leerMensajeError } from "../../datos/api"
import type { UsuarioApi } from "../../datos/api"
import { ROLES, textoRol, claseRol } from "../../datos/admin_usuarios"
import iconoLupa from "../../assets/iconos/lupa.svg"
import iconoMas from "../../assets/iconos/mas-crema.svg"
import iconoEditar from "../../assets/iconos/editar-16.svg"
import iconoBasurero from "../../assets/iconos/basurero.svg"
import "../../components/cuenta/cuenta.css"
import "../../components/esqueleto/esqueleto.css"
import "../../components/admin/admin.css"

type AdminUsuariosProps = {
    token: string
    emailActual: string   // el email de quien está usando el panel (para no dejar que se elimine a sí mismo)
}

const USUARIOS_POR_PAGINA = 10

// Para dibujar 8 filas grises en el esqueleto (map necesita una lista).
const FILAS_ESQUELETO = [1, 2, 3, 4, 5, 6, 7, 8]

function AdminUsuarios({ token, emailActual }: AdminUsuariosProps) {
    const [usuarios, setUsuarios] = useState<UsuarioApi[]>([])
    const [cargando, setCargando] = useState(true)
    const [error, setError] = useState("")
    const [aviso, setAviso] = useState("")

    const [busqueda, setBusqueda] = useState("")
    const [rolElegido, setRolElegido] = useState("")   // "" = Todos
    const [pagina, setPagina] = useState(1)

    // Modal de usuario: abierto o cerrado, y cuál se edita (null = "Nuevo usuario").
    const [modalAbierto, setModalAbierto] = useState(false)
    const [usuarioEditado, setUsuarioEditado] = useState<UsuarioApi | null>(null)

    // Modal de eliminar: el usuario a eliminar (null = cerrado).
    const [usuarioAEliminar, setUsuarioAEliminar] = useState<UsuarioApi | null>(null)
    const [eliminando, setEliminando] = useState(false)
    const [errorEliminar, setErrorEliminar] = useState("")

    // READ: /usuarios está protegida, así que va con el token de ADMIN.
    useEffect(() => {
        async function cargarUsuarios() {
            try {
                const respuesta = await fetch(URL_USUARIOS, {
                    headers: { "Authorization": "Bearer " + token },
                })
                // 401 = el token venció (dura 15 minutos).
                if (respuesta.status === 401) {
                    throw new Error("Tu sesión expiró. Cierra sesión y vuelve a ingresar para ver los usuarios.")
                }
                if (!respuesta.ok) {
                    throw new Error("No pudimos cargar los usuarios. Intenta de nuevo en unos minutos.")
                }
                setUsuarios(await respuesta.json())
            } catch (errorCarga) {
                console.error("Error:", errorCarga)
                if (errorCarga instanceof Error) {
                    setError(errorCarga.message)
                } else {
                    setError(String(errorCarga))
                }
            }
            setCargando(false)
        }
        cargarUsuarios()
    }, [token])   // si cambia el token (nueva sesión), volvemos a cargar

    // true = esa fila es la cuenta de quien está usando el panel.
    function esUnoMismo(usuario: UsuarioApi) {
        return usuario.email === emailActual
    }

    function cambiarBusqueda(texto: string) {
        setBusqueda(texto)
        setPagina(1)
    }

    function cambiarRol(rol: string) {
        setRolElegido(rol)
        setPagina(1)
    }

    function abrirNuevo() {
        setAviso("")
        setUsuarioEditado(null)
        setModalAbierto(true)
    }

    function abrirEditar(usuario: UsuarioApi) {
        setAviso("")
        setUsuarioEditado(usuario)
        setModalAbierto(true)
    }

    // El modal avisa que guardó: actualizamos la tabla y lo cerramos.
    function usuarioGuardado(guardado: UsuarioApi, avisoExtra: string) {
        const nombreCompleto = guardado.nombre + " " + guardado.apellido
        if (usuarioEditado === null) {
            setUsuarios([...usuarios, guardado])
            setAviso("Creaste la cuenta de «" + nombreCompleto + "»." + avisoExtra)
        } else {
            setUsuarios(usuarios.map((u) => (u.id === guardado.id ? guardado : u)))
            setAviso("Guardaste los cambios de «" + nombreCompleto + "»." + avisoExtra)
        }
        setModalAbierto(false)
    }

    function abrirEliminar(usuario: UsuarioApi) {
        setAviso("")
        setErrorEliminar("")
        setUsuarioAEliminar(usuario)
    }

    // DELETE: se llama desde el botón "Eliminar usuario" del modal de confirmar.
    async function eliminarUsuario() {
        if (usuarioAEliminar === null) {
            return
        }
        setEliminando(true)
        setErrorEliminar("")
        try {
            const respuesta = await fetchConLimite(URL_USUARIOS + "/" + usuarioAEliminar.id, {
                method: "DELETE",
                headers: { "Authorization": "Bearer " + token },
            })
            if (respuesta.status === 401) {
                throw new Error("Tu sesión expiró. Cierra sesión y vuelve a ingresar para eliminar.")
            }
            if (!respuesta.ok) {
                throw new Error(await leerMensajeError(respuesta))
            }
            setUsuarios(usuarios.filter((u) => u.id !== usuarioAEliminar.id))
            setAviso("Eliminaste la cuenta de «" + usuarioAEliminar.nombre + " " + usuarioAEliminar.apellido + "».")
            setUsuarioAEliminar(null)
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

    // 1) FILTRAR: por rol (si se eligió uno) y por nombre completo o email.
    const textoBuscado = busqueda.trim().toLowerCase()
    const usuariosEncontrados = usuarios.filter((usuario) => {
        if (rolElegido !== "" && usuario.rol !== rolElegido) {
            return false
        }
        const nombreCompleto = (usuario.nombre + " " + usuario.apellido).toLowerCase()
        return nombreCompleto.includes(textoBuscado) || usuario.email.toLowerCase().includes(textoBuscado)
    })

    // 2) PAGINAR (igual que en Productos).
    const totalPaginas = Math.max(1, Math.ceil(usuariosEncontrados.length / USUARIOS_POR_PAGINA))
    const paginaActual = Math.min(pagina, totalPaginas)
    const inicio = (paginaActual - 1) * USUARIOS_POR_PAGINA
    const usuariosDeLaPagina = usuariosEncontrados.slice(inicio, inicio + USUARIOS_POR_PAGINA)

    // "8 usuarios" (o "1 usuario").
    let textoCantidad = usuariosEncontrados.length + " usuarios"
    if (usuariosEncontrados.length === 1) {
        textoCantidad = "1 usuario"
    }

    // Texto del modal de eliminar (Figma A5.3).
    let descripcionEliminar = ""
    if (usuarioAEliminar !== null) {
        descripcionEliminar = "Vas a eliminar a «" + usuarioAEliminar.nombre + " " + usuarioAEliminar.apellido + "» ("
            + usuarioAEliminar.email + "). Perderá el acceso a su cuenta y esta acción no se puede deshacer."
    }

    const titulo = (
        <div className="titulo-panel-admin">
            <p className="antetitulo-panel-admin">PANEL DE ADMINISTRACIÓN</p>
            <h1>Usuarios</h1>
            <p className="bajada-panel-admin">Administra las cuentas y los permisos de cada persona.</p>
        </div>
    )

    if (cargando) {
        return (
            <div className="resumen-admin" aria-busy="true">
                {titulo}
                <p className="sr-only">Cargando usuarios...</p>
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

            <div className="barra-herramientas-admin">
                <div className="buscador-panel-admin">
                    <label htmlFor="buscar-usuario" className="sr-only">Buscar usuarios</label>
                    <img src={iconoLupa} alt="" width="20" height="20" />
                    <input id="buscar-usuario" type="search" placeholder="Busca por nombre o email"
                        value={busqueda} onChange={(evento) => cambiarBusqueda(evento.target.value)} />
                </div>
                <div className="filtro-categoria-admin">
                    <CampoSelect id="filtro-rol" etiqueta="Rol" valor={rolElegido} onCambiar={cambiarRol}>
                        <option value="">Todos</option>
                        {ROLES.map((rol) => (
                            <option key={rol.valor} value={rol.valor}>{rol.texto}</option>
                        ))}
                    </CampoSelect>
                </div>
                <button type="button" className="boton boton-primario boton-mis-datos" onClick={abrirNuevo}>
                    <img src={iconoMas} alt="" width="20" height="20" />
                    Nuevo usuario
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
                            <th>Email</th>
                            <th>Rol</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {usuariosDeLaPagina.map((usuario) => (
                            <tr key={usuario.id}>
                                <td className="columna-numero">{usuario.id}</td>
                                <td className="nombre-tabla-admin">{usuario.nombre} {usuario.apellido}</td>
                                <td>{usuario.email}</td>
                                <td>
                                    {/* La etiqueta con punto: azul = Administrador, verde = Productor, crema = Cliente */}
                                    <span className={claseRol(usuario.rol)}>{textoRol(usuario.rol)}</span>
                                </td>
                                <td>
                                    <div className="acciones-tabla-admin">
                                        <button type="button" className="boton boton-secundario"
                                            aria-label={"Editar " + usuario.nombre + " " + usuario.apellido}
                                            onClick={() => abrirEditar(usuario)}>
                                            <img src={iconoEditar} alt="" width="16" height="16" />
                                            Editar
                                        </button>
                                        {/* disabled en tu propia cuenta: title explica por qué al pasar el mouse */}
                                        <button type="button" className="boton boton-terciario boton-eliminar-admin"
                                            aria-label={"Eliminar " + usuario.nombre + " " + usuario.apellido}
                                            disabled={esUnoMismo(usuario)}
                                            title={esUnoMismo(usuario) ? "No puedes eliminar tu propia cuenta" : undefined}
                                            onClick={() => abrirEliminar(usuario)}>
                                            <img src={iconoBasurero} alt="" width="16" height="16" />
                                            Eliminar
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {usuariosDeLaPagina.length === 0 && (
                            <tr>
                                <td colSpan={5} className="tabla-admin-vacia">No encontramos usuarios con esa búsqueda.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {totalPaginas > 1 && (
                <Paginacion pagina={paginaActual} totalPaginas={totalPaginas} onCambiarPagina={setPagina}></Paginacion>
            )}

            {modalAbierto && (
                <ModalUsuario
                    usuario={usuarioEditado}
                    esUnoMismo={usuarioEditado !== null && esUnoMismo(usuarioEditado)}
                    token={token}
                    onGuardado={usuarioGuardado}
                    onCerrar={() => setModalAbierto(false)}
                ></ModalUsuario>
            )}

            {usuarioAEliminar !== null && (
                <ModalConfirmar
                    titulo="¿Eliminar este usuario?"
                    descripcion={descripcionEliminar}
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

export {AdminUsuarios}
