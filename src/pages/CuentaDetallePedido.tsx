// RESUMEN: página "Mi cuenta → Detalle del pedido" (/cuenta/pedidos/:id),
// según el Figma "C3. Mi cuenta: Detalle del pedido".
// Muestra la miga de pan, el número con su estado, la fecha y el total, los productos comprados,
// la información de despacho, la dirección de entrega y el total (subtotal, envío y descuento de suscripción).
// Desde dic 2026 el pedido viene de la API (GET /historial-pedidos/{id}/detalle). Los productos traen solo
// nombre, precio y cantidad: la foto, el productor y la conservación se piden aparte (completarProductos).
// El nombre y los días del despacho salen de GET /metodos-entrega, y la dirección, de las direcciones
// guardadas de la cuenta (por su id). La API no dice con qué tarjeta se pagó: el título es "Total del pedido".
// Mientras carga muestra el esqueleto "C3.0". Si no existe, lo avisa. Sin sesión muestra el ingreso.

// useParams lee las partes variables de la dirección. Ej: en "/cuenta/pedidos/12" nos da { id: "12" }.
import { useEffect, useState } from "react"
import { Link, useParams } from "react-router"
import { MenuLateral } from "../components/cuenta/menu_lateral"       // menú de la izquierda
import { AccesoCuenta } from "../components/cuenta/acceso_cuenta"     // "Crear cuenta" o "Iniciar sesión"
import { EsqueletoDetallePedido } from "../components/cuenta/esqueletos_pedidos" // piezas grises mientras carga
import { Footer } from "../components/footer/footer"                   // pie de página
import { formatoPrecio } from "../components/carrito/formato_precio"   // convierte 5000 en "$5.000"
import "../components/cuenta/cuenta.css"
import "../components/estilos PDP/estilosPDP.css"   // la miga de pan (.miga-de-pan) es la misma de la ficha de producto
import { esConservacionFria } from "../datos/conservacion"
import { direccionCompleta } from "../datos/checkout"
import type { DireccionGuardada } from "../datos/direcciones"
import { pedirDetallePedido, completarProductos, textoEstado, claseEstado, fechaPedido } from "../datos/pedidos_api"
import type { PedidoApi, ProductoDePedido } from "../datos/pedidos_api"
import { pedirMetodosEntrega } from "../datos/compra_api"
import type { MetodoEntregaListaApi } from "../datos/compra_api"
import { llegadaCortaDesde } from "../datos/fechas"
import type { Usuario } from "../datos/usuario"

type CuentaDetallePedidoProps = {
    usuario: Usuario | null                    // null = nadie ha iniciado sesión
    direcciones: DireccionGuardada[]           // las de la cuenta (para escribir la dirección del pedido)
    onCuentaCreada: (usuario: Usuario) => void // guarda el usuario en App al ingresar
    onCerrarSesion: () => void
}

// Todo lo que llega de la API para esta página, con el id del pedido que se pidió.
type DetalleCargado = {
    id: number
    pedido: PedidoApi | null
    productos: ProductoDePedido[]
    metodo: MetodoEntregaListaApi | null   // el despacho del pedido (null si no lo encontramos)
    error: string
}

function CuentaDetallePedido({ usuario, direcciones, onCuentaCreada, onCerrarSesion }: CuentaDetallePedidoProps) {
    const { id } = useParams()
    const idPedido = Number(id) || 0
    const token = usuario ? usuario.token : ""
    const [cargado, setCargado] = useState<DetalleCargado>({ id: 0, pedido: null, productos: [], metodo: null, error: "" })

    // Pedimos el pedido, sus productos completos y el nombre del despacho.
    useEffect(() => {
        if (token === "" || idPedido === 0) {
            return
        }
        async function cargar() {
            try {
                const pedido = await pedirDetallePedido(token, idPedido)
                const productos = await completarProductos(pedido.items, true)
                // El despacho: si la lista falla, seguimos sin su nombre.
                let metodo: MetodoEntregaListaApi | null = null
                try {
                    const metodos = await pedirMetodosEntrega()
                    for (const posible of metodos) {
                        if (posible.id === pedido.metodoEntregaId) {
                            metodo = posible
                        }
                    }
                } catch (errorMetodos) {
                    console.error("No se pudieron cargar los despachos:", errorMetodos)
                }
                setCargado({ id: idPedido, pedido: pedido, productos: productos, metodo: metodo, error: "" })
            } catch (error) {
                console.error("Error al cargar el pedido:", error)
                const mensaje = error instanceof Error ? error.message : "No pudimos cargar el pedido."
                setCargado({ id: idPedido, pedido: null, productos: [], metodo: null, error: mensaje })
            }
        }
        cargar()
    }, [token, idPedido])

    // Sin sesión: en vez del pedido mostramos el ingreso.
    if (!usuario) {
        return (
            <>
            <main className="contenedor contenedor-principal-centrado">
              <AccesoCuenta titulo="Inicia sesión para ver tus pedidos" modoInicial="ingresar" onCuentaCreada={onCuentaCreada}></AccesoCuenta>
            </main>
            <Footer></Footer>
            </>
        )
    }

    const cargando = idPedido !== 0 && cargado.id !== idPedido
    const pedido = cargado.id === idPedido ? cargado.pedido : null

    // La miga de pan va siempre (también mientras carga, como en el Figma C3.0).
    const migaDePan = (
        <nav className="miga-de-pan miga-detalle-pedido" aria-label="Miga de pan">
          <Link to="/cuenta/pedidos">Mis pedidos</Link>
          <span aria-hidden="true" className="separador-miga">/</span>
          <span aria-current="page">Pedido #{id}</span>
        </nav>
    )

    // Cargando: esqueleto "C3.0".
    if (cargando) {
        return (
            <>
            <main className="contenedor contenedor-perfil">
              <MenuLateral paginaActual="pedidos" usuario={usuario} onCerrarSesion={onCerrarSesion}></MenuLateral>
              <section className="panel-contenido panel-pedidos">
                {migaDePan}
                <EsqueletoDetallePedido></EsqueletoDetallePedido>
              </section>
            </main>
            <Footer></Footer>
            </>
        )
    }

    // Si no existe (ej: escribieron un número a mano) o la API falló, avisamos y ofrecemos volver a la lista.
    if (!pedido) {
        return (
            <>
            <main className="contenedor contenedor-perfil">
              <MenuLateral paginaActual="pedidos" usuario={usuario} onCerrarSesion={onCerrarSesion}></MenuLateral>
              <section className="panel-contenido panel-pedidos">
                <h1>No encontramos este pedido</h1>
                <p className="texto-sin-pedido">{cargado.error || "Revisa el número o búscalo en tu historial de compras."}</p>
                <Link to="/cuenta/pedidos" className="boton boton-secundario boton-mis-datos">Ver mis pedidos</Link>
              </section>
            </main>
            <Footer></Footer>
            </>
        )
    }

    const productos = cargado.productos
    const metodo = cargado.metodo

    // Envío: "Sin costo" si es $0.
    let textoEnvio = formatoPrecio(pedido.costoEnvio)
    if (pedido.costoEnvio === 0) {
        textoEnvio = "Sin costo"
    }

    // Tipo de envío: si algún producto necesita frío, el pedido va refrigerado.
    // Si conocemos el despacho, le agregamos su nombre. Ej: "Refrigerado (Despacho estándar)"
    let tipoEnvio = "Ambiente"
    for (const producto of productos) {
        if (esConservacionFria(producto.conservacion)) {
            tipoEnvio = "Refrigerado"
        }
    }
    if (metodo) {
        tipoEnvio = tipoEnvio + " (" + metodo.nombre + ")"
    }

    // Entrega estimada: los días del despacho contados desde el día de la compra. Ej: "vie 4 – dom 6 dic"
    let entregaEstimada = "Por confirmar"
    if (metodo) {
        entregaEstimada = llegadaCortaDesde(new Date(pedido.fechaCreacion), metodo.diasEstimadosMin, metodo.diasEstimadosMax)
    }
    if (pedido.estado === "ENTREGADO") {
        entregaEstimada = "Entregado"
    }
    if (pedido.estado === "CANCELADO") {
        entregaEstimada = "Pedido cancelado"
    }

    // La dirección: la buscamos entre las guardadas por su id (si la borró, no la encontramos).
    let direccionPedido: DireccionGuardada | undefined = undefined
    for (const direccion of direcciones) {
        if (direccion.id === pedido.direccionId) {
            direccionPedido = direccion
        }
    }

    return (
        <>
        <main className="contenedor contenedor-perfil">
          <MenuLateral paginaActual="pedidos" usuario={usuario} onCerrarSesion={onCerrarSesion}></MenuLateral>

          <section className="panel-contenido panel-pedidos">
            {/* Miga de pan: "Mis pedidos / Pedido #12" */}
            {migaDePan}

            <div className="titulo-detalle-pedido">
              <h1>Pedido #{pedido.id}</h1>
              <span className={claseEstado(pedido.estado)}>{textoEstado(pedido.estado)}</span>
            </div>

            <p className="meta-detalle-pedido">
              <span>Fecha: {fechaPedido(pedido.fechaCreacion)}</span>
              <span>Total: {formatoPrecio(pedido.totalPrice)}</span>
            </p>

            {/* PRODUCTOS COMPRADOS */}
            <div className="tarjeta-detalle-pedido">
              <h2 className="antetitulo-detalle">PRODUCTOS COMPRADOS</h2>
              <ul className="lista-productos-pedido">
                {productos.map((producto) => (
                  <li key={producto.productoId} className="producto-pedido">
                    {/* alt="" porque el nombre ya aparece escrito al lado */}
                    <div className="foto-producto-pedido">
                      {producto.imagen !== "" && <img src={producto.imagen} alt="" />}
                    </div>
                    <div className="textos-producto-pedido">
                      <Link to={"/producto/" + producto.productoId}>{producto.nombre}</Link>
                      {/* Ej: "Quesería Don Pedro · ×2" (sin productor: solo "×2") */}
                      <p>{producto.productor !== "" ? producto.productor + " · " : ""}×{producto.cantidad}</p>
                    </div>
                    {/* Precio de esa línea: precio por unidad (al momento de comprar) × cantidad */}
                    <p className="precio-producto-pedido">{formatoPrecio(producto.precioUnitario * producto.cantidad)}</p>
                  </li>
                ))}
              </ul>
            </div>

            {/* Dos columnas: despacho a la izquierda y dirección a la derecha */}
            <div className="columnas-detalle-pedido">
              <div className="tarjeta-detalle-pedido">
                <h2 className="antetitulo-detalle">INFORMACIÓN DE DESPACHO</h2>
                <dl className="filas-detalle">
                  <div className="fila-detalle">
                    <dt>Estado</dt>
                    <dd>{textoEstado(pedido.estado)}</dd>
                  </div>
                  <div className="fila-detalle">
                    <dt>Tipo de envío</dt>
                    <dd>{tipoEnvio}</dd>
                  </div>
                  <div className="fila-detalle">
                    <dt>Entrega estimada</dt>
                    <dd>{entregaEstimada}</dd>
                  </div>
                </dl>
              </div>

              <div className="tarjeta-detalle-pedido">
                <h2 className="antetitulo-detalle">DIRECCIÓN DE ENTREGA</h2>
                <div className="direccion-detalle">
                  {direccionPedido ? (
                    <>
                      <p>{direccionPedido.region} · Chile</p>
                      <strong>{direccionCompleta(direccionPedido)}</strong>
                    </>
                  ) : (
                    <p>La dirección de este pedido ya no está guardada en tu cuenta.</p>
                  )}
                </div>
              </div>
            </div>

            {/* TOTAL (la API no dice con qué tarjeta se pagó) */}
            <div className="tarjeta-detalle-pedido">
              <h2 className="titulo-total-detalle">Total del pedido</h2>
              <div className="linea-total-detalle">
                <span>Subtotal</span>
                <span>{formatoPrecio(pedido.subtotal)}</span>
              </div>
              <div className="linea-total-detalle">
                <span>Envío</span>
                <span>{textoEnvio}</span>
              </div>
              {pedido.descuentoDespacho > 0 && (
                <div className="linea-total-detalle">
                  <span>Descuento de tu suscripción</span>
                  <span>−{formatoPrecio(pedido.descuentoDespacho)}</span>
                </div>
              )}
              <div className="linea-total-detalle total-final-detalle">
                <span>Total</span>
                <strong>{formatoPrecio(pedido.totalPrice)}</strong>
              </div>
            </div>
          </section>
        </main>

        <Footer></Footer>
        </>
    )
}

export {CuentaDetallePedido}
