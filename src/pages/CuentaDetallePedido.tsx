// RESUMEN: página "Mi cuenta → Detalle del pedido" (/cuenta/pedidos/:numero),
// según el Figma "C3. Mi cuenta: Detalle del pedido".
// Muestra la miga de pan, el número con su estado, la fecha y el total, los productos comprados,
// la información de despacho, la dirección de entrega y "Método de pago y total".
// Busca el pedido por su número entre los guardados en el navegador. Si no lo encuentra, lo avisa.
// Los pedidos hechos con el checkout nuevo (Flujo 7) traen el despacho (Estándar o Express), la región
// y el método de pago. Los más viejos no: en ese caso se muestra lo que haya.
// Sin sesión muestra el ingreso.

// useParams lee las partes variables de la dirección. Ej: en "/cuenta/pedidos/48201" nos da { numero: "48201" }.
import { Link, useParams } from "react-router"
import { MenuLateral } from "../components/cuenta/menu_lateral"       // menú de la izquierda
import { AccesoCuenta } from "../components/cuenta/acceso_cuenta"     // "Crear cuenta" o "Iniciar sesión"
import { Footer } from "../components/footer/footer"                   // pie de página
import { formatoPrecio } from "../components/carrito/formato_precio"   // convierte 5000 en "$5.000"
import "../components/cuenta/cuenta.css"
import "../components/estilos PDP/estilosPDP.css"   // la miga de pan (.miga-de-pan) es la misma de la ficha de producto
import { conservacionDe } from "../datos/carrito"
import { esConservacionFria } from "../datos/conservacion"
import { buscarDespacho, textoDiasDespacho } from "../datos/checkout"
import type { Pedido } from "../datos/carrito"
import type { Usuario } from "../datos/usuario"

type CuentaDetallePedidoProps = {
    usuario: Usuario | null                    // null = nadie ha iniciado sesión
    pedidos: Pedido[]                          // todas las compras guardadas
    onCuentaCreada: (usuario: Usuario) => void // guarda el usuario en App al ingresar
    onCerrarSesion: () => void
}

function CuentaDetallePedido({ usuario, pedidos, onCuentaCreada, onCerrarSesion }: CuentaDetallePedidoProps) {
    const { numero } = useParams()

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

    // Buscamos el pedido con ese número. Number("48201") convierte el texto de la dirección en número.
    // find devuelve el primero que cumple, o undefined si no hay ninguno.
    const pedido = pedidos.find((p) => p.numero === Number(numero))

    // Si no existe (ej: escribieron un número a mano), avisamos y ofrecemos volver a la lista.
    if (!pedido) {
        return (
            <>
            <main className="contenedor contenedor-perfil">
              <MenuLateral paginaActual="pedidos" usuario={usuario} onCerrarSesion={onCerrarSesion}></MenuLateral>
              <section className="panel-contenido panel-pedidos">
                <h1>No encontramos este pedido</h1>
                <p className="texto-sin-pedido">Revisa el número o búscalo en tu historial de compras.</p>
                <Link to="/cuenta/pedidos" className="boton boton-secundario boton-mis-datos">Ver mis pedidos</Link>
              </section>
            </main>
            <Footer></Footer>
            </>
        )
    }

    // Subtotal: la suma de precio × cantidad de cada producto.
    let subtotal = 0
    for (const producto of pedido.productos) {
        subtotal += producto.precio * producto.cantidad
    }

    // Envío: lo que el total tiene de más sobre el subtotal (hoy el checkout no cobra envío → 0).
    const envio = pedido.total - subtotal
    let textoEnvio = formatoPrecio(envio)
    if (envio === 0) {
        textoEnvio = "Sin costo"
    }

    // Tipo de envío: si algún producto necesita frío, el pedido va refrigerado.
    let tipoEnvio = "Ambiente"
    for (const producto of pedido.productos) {
        if (esConservacionFria(conservacionDe(producto))) {
            tipoEnvio = "Refrigerado"
        }
    }
    // Si el pedido guardó el despacho, le agregamos sus días (como en el Figma). Ej: "Refrigerado (3 a 5 días)"
    const despacho = buscarDespacho(pedido.despacho || "")
    if (despacho) {
        tipoEnvio = tipoEnvio + " (" + textoDiasDespacho(despacho) + ")"
    }

    return (
        <>
        <main className="contenedor contenedor-perfil">
          <MenuLateral paginaActual="pedidos" usuario={usuario} onCerrarSesion={onCerrarSesion}></MenuLateral>

          <section className="panel-contenido panel-pedidos">
            {/* Miga de pan: "Mis pedidos / Pedido #12345" */}
            <nav className="miga-de-pan miga-detalle-pedido" aria-label="Miga de pan">
              <Link to="/cuenta/pedidos">Mis pedidos</Link>
              <span aria-hidden="true" className="separador-miga">/</span>
              <span aria-current="page">Pedido #{pedido.numero}</span>
            </nav>

            <div className="titulo-detalle-pedido">
              <h1>Pedido #{pedido.numero}</h1>
              {/* Los pedidos guardados no tienen estado: todos van "En preparación" */}
              <span className="badge-estado badge-preparacion">En preparación</span>
            </div>

            <p className="meta-detalle-pedido">
              {/* Los pedidos viejos no tienen fecha: en ese caso no la mostramos */}
              {pedido.fecha && <span>Fecha: {pedido.fecha}</span>}
              <span>Total: {formatoPrecio(pedido.total)}</span>
            </p>

            {/* PRODUCTOS COMPRADOS */}
            <div className="tarjeta-detalle-pedido">
              <h2 className="antetitulo-detalle">PRODUCTOS COMPRADOS</h2>
              <ul className="lista-productos-pedido">
                {pedido.productos.map((producto) => (
                  <li key={producto.id} className="producto-pedido">
                    {/* alt="" porque el nombre ya aparece escrito al lado */}
                    <div className="foto-producto-pedido">
                      {producto.imagen && <img src={producto.imagen} alt="" />}
                    </div>
                    <div className="textos-producto-pedido">
                      <Link to={"/producto/" + producto.id}>{producto.nombre}</Link>
                      <p>{producto.productor} · ×{producto.cantidad}</p>
                    </div>
                    {/* Precio de esa línea: precio por unidad × cantidad */}
                    <p className="precio-producto-pedido">{formatoPrecio(producto.precio * producto.cantidad)}</p>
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
                    <dd>En preparación</dd>
                  </div>
                  <div className="fila-detalle">
                    <dt>Tipo de envío</dt>
                    <dd>{tipoEnvio}</dd>
                  </div>
                  <div className="fila-detalle">
                    <dt>Entrega estimada</dt>
                    <dd>{pedido.entrega}</dd>
                  </div>
                </dl>
              </div>

              <div className="tarjeta-detalle-pedido">
                <h2 className="antetitulo-detalle">DIRECCIÓN DE ENTREGA</h2>
                <div className="direccion-detalle">
                  {/* Con región (checkout nuevo): "Región Metropolitana · Chile". Sin región (pedidos viejos): a nombre de quién va. */}
                  {pedido.region ? <p>{pedido.region} · Chile</p> : <p>A nombre de {pedido.nombre}</p>}
                  <strong>{pedido.direccion}</strong>
                </div>
              </div>
            </div>

            {/* TOTAL */}
            <div className="tarjeta-detalle-pedido">
              {/* Los pedidos viejos no guardan cómo se pagó: para ellos el título es solo "Total del pedido" */}
              <h2 className="titulo-total-detalle">{pedido.metodoPago ? "Método de pago y total" : "Total del pedido"}</h2>
              <div className="linea-total-detalle">
                <span>Subtotal</span>
                <span>{formatoPrecio(subtotal)}</span>
              </div>
              <div className="linea-total-detalle">
                <span>Envío</span>
                <span>{textoEnvio}</span>
              </div>
              <div className="linea-total-detalle total-final-detalle">
                <span>Total</span>
                <strong>{formatoPrecio(pedido.total)}</strong>
              </div>
              {/* Ej: "Visa terminada en 4242" */}
              {pedido.metodoPago && <p className="metodo-pago-detalle">{pedido.metodoPago}</p>}
            </div>
          </section>
        </main>

        <Footer></Footer>
        </>
    )
}

export {CuentaDetallePedido}
