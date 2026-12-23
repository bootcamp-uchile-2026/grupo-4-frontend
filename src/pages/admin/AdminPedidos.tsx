// RESUMEN: página Pedidos del panel de administración (/admin/pedidos).
// NO está en el Figma (se agregó en dic 2026): sin ella ningún pedido llega a "Entregado",
// y la API solo deja reseñar productos de pedidos entregados. Copia el aspecto de Usuarios (A5).
// - Lista todos los pedidos (GET /pedidos), del más nuevo al más antiguo, 10 por página,
//   con buscador (número de pedido, nombre o email del cliente) y filtro por estado.
// - El nombre del cliente sale de GET /usuarios (si falla, se muestra "Cliente #id").
// - "Cambiar estado" pide a la API a qué estados puede pasar ese pedido y abre el modal
//   (modal_estado_pedido.tsx), que hace PATCH /pedidos/{id}/estado.
// - Mientras carga muestra un esqueleto como el de las otras páginas del panel.
import { useEffect, useState } from "react"
import { ModalEstadoPedido } from "../../components/admin/modal_estado_pedido"
import { CampoSelect } from "../../components/cuenta/campos_modal"
import { Paginacion } from "../../components/catalogo/paginacion"
import { formatoPrecio } from "../../components/carrito/formato_precio"   // convierte 5000 en "$5.000"
import { URL_USUARIOS, fetchConLimite } from "../../datos/api"
import type { PedidoApi, UsuarioApi } from "../../datos/api"
import { ESTADOS_PEDIDO, pedirTodosLosPedidos, pedirEstadoPedido } from "../../datos/admin_pedidos"
import type { EstadoPedidoApi } from "../../datos/admin_pedidos"
import { textoEstado, claseEstado, fechaPedido } from "../../datos/pedidos_api"
import iconoLupa from "../../assets/iconos/lupa.svg"
import iconoEditar from "../../assets/iconos/editar-16.svg"
import "../../components/cuenta/cuenta.css"
import "../../components/esqueleto/esqueleto.css"
import "../../components/admin/admin.css"

type AdminPedidosProps = {
    token: string
}

const PEDIDOS_POR_PAGINA = 10

// Para dibujar 8 filas grises en el esqueleto (map necesita una lista).
const FILAS_ESQUELETO = [1, 2, 3, 4, 5, 6, 7, 8]

function AdminPedidos({ token }: AdminPedidosProps) {
    const [pedidos, setPedidos] = useState<PedidoApi[]>([])
    const [usuarios, setUsuarios] = useState<UsuarioApi[]>([])
    const [cargando, setCargando] = useState(true)
    const [error, setError] = useState("")
    const [aviso, setAviso] = useState("")
    const [errorAccion, setErrorAccion] = useState("")

    const [busqueda, setBusqueda] = useState("")
    const [estadoFiltro, setEstadoFiltro] = useState("")   // "" = Todos
    const [pagina, setPagina] = useState(1)

    // id del pedido cuyo botón "Cambiar estado" está esperando a la API (0 = ninguno).
    const [abriendo, setAbriendo] = useState(0)
    // El pedido del modal, con sus estados permitidos (null = modal cerrado).
    const [estadoModal, setEstadoModal] = useState<EstadoPedidoApi | null>(null)

    // READ: pedidos y usuarios, los dos con el token del ADMIN.
    useEffect(() => {
        async function cargar() {
            try {
                const lista = await pedirTodosLosPedidos(token)
                setPedidos(lista)
                // Los nombres de los clientes son un extra: si fallan, la tabla igual se ve.
                const respuestaUsuarios = await fetchConLimite(URL_USUARIOS, {
                    headers: { "Authorization": "Bearer " + token },
                })
                if (respuestaUsuarios.ok) {
                    setUsuarios(await respuestaUsuarios.json())
                }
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
        cargar()
    }, [token])   // si cambia el token (nueva sesión), volvemos a cargar

    // Busca al cliente del pedido en la lista de usuarios (undefined = no lo encontramos).
    function clienteDe(pedido: PedidoApi) {
        return usuarios.find((usuario) => usuario.id === pedido.usuarioId)
    }

    // "Camila Rojas" o, si no lo encontramos, "Cliente #9".
    function nombreCliente(pedido: PedidoApi) {
        const cliente = clienteDe(pedido)
        if (cliente) {
            return cliente.nombre + " " + cliente.apellido
        }
        return "Cliente #" + pedido.usuarioId
    }

    function cambiarBusqueda(texto: string) {
        setBusqueda(texto)
        setPagina(1)
    }

    function cambiarEstadoFiltro(estado: string) {
        setEstadoFiltro(estado)
        setPagina(1)
    }

    // "Cambiar estado": primero preguntamos a la API a qué estados puede pasar, después abrimos el modal.
    async function abrirCambiarEstado(pedido: PedidoApi) {
        setAviso("")
        setErrorAccion("")
        setAbriendo(pedido.id)
        try {
            const estado = await pedirEstadoPedido(token, pedido.id)
            setEstadoModal(estado)
        } catch (errorAbrir) {
            console.error("Error:", errorAbrir)
            if (errorAbrir instanceof Error) {
                setErrorAccion(errorAbrir.message)
            } else {
                setErrorAccion(String(errorAbrir))
            }
        }
        setAbriendo(0)
    }

    // El modal avisa que guardó: cambiamos el estado en la tabla y lo cerramos.
    function estadoGuardado(nuevoEstado: string) {
        if (estadoModal === null) {
            return
        }
        const id = estadoModal.pedidoId
        setPedidos(pedidos.map((pedido) => (pedido.id === id ? { ...pedido, estado: nuevoEstado } : pedido)))
        setAviso("El pedido #" + id + " pasó a «" + textoEstado(nuevoEstado) + "».")
        setEstadoModal(null)
    }

    // 1) ORDENAR: el más nuevo primero (el id más alto). Copiamos con [...] para no cambiar el original.
    const ordenados = [...pedidos].sort((a, b) => b.id - a.id)

    // 2) FILTRAR: por estado (si se eligió uno) y por número, nombre o email del cliente.
    const textoBuscado = busqueda.trim().toLowerCase().replace("#", "")
    const encontrados = ordenados.filter((pedido) => {
        if (estadoFiltro !== "" && pedido.estado !== estadoFiltro) {
            return false
        }
        if (textoBuscado === "") {
            return true
        }
        const cliente = clienteDe(pedido)
        const email = cliente ? cliente.email.toLowerCase() : ""
        return String(pedido.id) === textoBuscado
            || nombreCliente(pedido).toLowerCase().includes(textoBuscado)
            || email.includes(textoBuscado)
    })

    // 3) PAGINAR (igual que en Usuarios).
    const totalPaginas = Math.max(1, Math.ceil(encontrados.length / PEDIDOS_POR_PAGINA))
    const paginaActual = Math.min(pagina, totalPaginas)
    const inicio = (paginaActual - 1) * PEDIDOS_POR_PAGINA
    const pedidosDeLaPagina = encontrados.slice(inicio, inicio + PEDIDOS_POR_PAGINA)

    // "8 pedidos" (o "1 pedido").
    let textoCantidad = encontrados.length + " pedidos"
    if (encontrados.length === 1) {
        textoCantidad = "1 pedido"
    }

    const titulo = (
        <div className="titulo-panel-admin">
            <p className="antetitulo-panel-admin">PANEL DE ADMINISTRACIÓN</p>
            <h1>Pedidos</h1>
            <p className="bajada-panel-admin">Revisa las compras y avanza su estado hasta que lleguen a su destino.</p>
        </div>
    )

    if (cargando) {
        return (
            <div className="resumen-admin" aria-busy="true">
                {titulo}
                <p className="sr-only">Cargando pedidos...</p>
                <div className="esqueleto-barra-admin" aria-hidden="true">
                    <div className="buscador-panel-admin">
                        <span className="esqueleto esqueleto-circulo-admin"></span>
                        <span className="esqueleto esqueleto-linea esqueleto-larga"></span>
                    </div>
                </div>
                <div aria-hidden="true">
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
                    <label htmlFor="buscar-pedido" className="sr-only">Buscar pedidos</label>
                    <img src={iconoLupa} alt="" width="20" height="20" />
                    <input id="buscar-pedido" type="search" placeholder="Busca por número, cliente o email"
                        value={busqueda} onChange={(evento) => cambiarBusqueda(evento.target.value)} />
                </div>
                <div className="filtro-categoria-admin">
                    <CampoSelect id="filtro-estado-pedido" etiqueta="Estado" valor={estadoFiltro} onCambiar={cambiarEstadoFiltro}>
                        <option value="">Todos</option>
                        {ESTADOS_PEDIDO.map((estado) => (
                            <option key={estado} value={estado}>{textoEstado(estado)}</option>
                        ))}
                    </CampoSelect>
                </div>
            </div>

            <p className="cantidad-admin" role="status">{textoCantidad}</p>
            {aviso && <p className="aviso-admin" role="status">{aviso}</p>}
            {errorAccion && <p className="mensaje-error-admin" role="alert">{errorAccion}</p>}

            <div className="tabla-admin-deslizable">
                <table className="tabla-admin">
                    <thead>
                        <tr>
                            <th className="columna-numero">N°</th>
                            <th>Fecha</th>
                            <th>Cliente</th>
                            <th>Productos</th>
                            <th>Total</th>
                            <th>Estado</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {pedidosDeLaPagina.map((pedido) => (
                            <tr key={pedido.id}>
                                <td className="columna-numero">{pedido.id}</td>
                                <td className="columna-sin-corte">{fechaPedido(pedido.fechaCreacion)}</td>
                                <td className="nombre-tabla-admin">{nombreCliente(pedido)}</td>
                                <td>{pedido.totalItems} u.</td>
                                <td className="columna-sin-corte">{formatoPrecio(pedido.totalPrice)}</td>
                                <td>
                                    {/* Los mismos colores que en Mis pedidos: verde = En camino o Entregado */}
                                    <span className={claseEstado(pedido.estado)}>{textoEstado(pedido.estado)}</span>
                                </td>
                                <td>
                                    <div className="acciones-tabla-admin">
                                        <button type="button" className="boton boton-secundario"
                                            aria-label={"Cambiar estado del pedido " + pedido.id}
                                            disabled={abriendo !== 0}
                                            onClick={() => abrirCambiarEstado(pedido)}>
                                            <img src={iconoEditar} alt="" width="16" height="16" />
                                            {abriendo === pedido.id ? "Cargando..." : "Cambiar estado"}
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {pedidosDeLaPagina.length === 0 && (
                            <tr>
                                <td colSpan={7} className="tabla-admin-vacia">
                                    {pedidos.length === 0 ? "Todavía no hay pedidos." : "No encontramos pedidos con esa búsqueda."}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {totalPaginas > 1 && (
                <Paginacion pagina={paginaActual} totalPaginas={totalPaginas} onCambiarPagina={setPagina}></Paginacion>
            )}

            {estadoModal !== null && (
                <ModalEstadoPedido
                    estadoActual={estadoModal}
                    token={token}
                    onGuardado={estadoGuardado}
                    onCerrar={() => setEstadoModal(null)}
                ></ModalEstadoPedido>
            )}
        </div>
    )
}

export {AdminPedidos}
