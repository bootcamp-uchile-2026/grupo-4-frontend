// RESUMEN: esqueletos de carga de los pedidos de Mi cuenta (piezas grises mientras responde la API):
// - EsqueletoTarjetaPedido: una tarjeta de pedido (textos, 2 fotos, total y "Ver detalle").
// - EsqueletoMisPedidos: la página Mis pedidos (Figma "C2.0"): título, 3 tarjetas y la paginación.
// - EsqueletoResumenCuenta: el Resumen de Mi cuenta (Figma "C1.0"): saludo, caja de suscripción,
//   3 accesos rápidos, "Pedidos recientes" con 2 tarjetas y el botón.
// - EsqueletoDetallePedido: el Detalle del pedido (Figma "C3.0"): título y badge, productos,
//   despacho y dirección, y el total.
// aria-hidden: el lector de pantalla no lee las piezas grises (el contenedor ya dice "Cargando...").
import "../esqueleto/esqueleto.css"
import "./cuenta.css"

function EsqueletoTarjetaPedido() {
    return (
        <div className="tarjeta-pedido" aria-hidden="true">
          <div className="textos-pedido">
            <div className="encabezado-pedido">
              <span className="esqueleto esqueleto-linea" style={{ width: "120px" }}></span>
              <span className="esqueleto esqueleto-linea esqueleto-badge"></span>
            </div>
            <span className="esqueleto esqueleto-linea" style={{ width: "50%" }}></span>
          </div>
          <div className="fotos-pedido">
            <span className="esqueleto esqueleto-foto-pedido"></span>
            <span className="esqueleto esqueleto-foto-pedido"></span>
          </div>
          <div className="total-pedido">
            <span className="esqueleto esqueleto-linea" style={{ width: "40px" }}></span>
            <span className="esqueleto esqueleto-linea" style={{ width: "64px" }}></span>
          </div>
          <span className="esqueleto esqueleto-linea" style={{ width: "80px" }}></span>
        </div>
    )
}

function EsqueletoMisPedidos() {
    return (
        <div className="lista-esqueleto-pedidos" aria-busy="true" aria-label="Cargando tus pedidos">
          <EsqueletoTarjetaPedido></EsqueletoTarjetaPedido>
          <EsqueletoTarjetaPedido></EsqueletoTarjetaPedido>
          <EsqueletoTarjetaPedido></EsqueletoTarjetaPedido>
          <span className="esqueleto esqueleto-paginacion-pedidos" aria-hidden="true"></span>
        </div>
    )
}

function EsqueletoResumenCuenta() {
    return (
        <div className="lista-esqueleto-pedidos" aria-busy="true" aria-label="Cargando tu cuenta">
          <span className="esqueleto esqueleto-linea esqueleto-saludo" aria-hidden="true"></span>
          <span className="esqueleto esqueleto-caja-suscripcion" aria-hidden="true"></span>
          {/* 3 accesos rápidos: círculo, número y texto */}
          <div className="grilla-accesos" aria-hidden="true">
            {[1, 2, 3].map((numero) => (
              <div key={numero} className="tarjeta-acceso esqueleto-acceso">
                <span className="esqueleto esqueleto-circulo"></span>
                <span className="esqueleto esqueleto-linea" style={{ width: "40px" }}></span>
                <span className="esqueleto esqueleto-linea" style={{ width: "110px" }}></span>
              </div>
            ))}
          </div>
          <div className="esqueleto-lineas" aria-hidden="true">
            <span className="esqueleto esqueleto-linea" style={{ width: "100%" }}></span>
            <span className="esqueleto esqueleto-linea" style={{ width: "100%" }}></span>
          </div>
          <EsqueletoTarjetaPedido></EsqueletoTarjetaPedido>
          <EsqueletoTarjetaPedido></EsqueletoTarjetaPedido>
          <span className="esqueleto esqueleto-boton-mis-datos" style={{ width: "220px" }} aria-hidden="true"></span>
        </div>
    )
}

function EsqueletoDetallePedido() {
    return (
        <div className="lista-esqueleto-pedidos" aria-busy="true" aria-label="Cargando el pedido">
          <div className="titulo-detalle-pedido" aria-hidden="true">
            <span className="esqueleto esqueleto-linea esqueleto-titulo-pedido"></span>
            <span className="esqueleto esqueleto-linea esqueleto-badge"></span>
          </div>
          <div className="meta-detalle-pedido" aria-hidden="true">
            <span className="esqueleto esqueleto-linea" style={{ width: "120px" }}></span>
            <span className="esqueleto esqueleto-linea" style={{ width: "80px" }}></span>
          </div>

          {/* Productos comprados: 3 filas con foto, nombre y precio */}
          <div className="tarjeta-detalle-pedido" aria-hidden="true">
            <span className="esqueleto esqueleto-linea" style={{ width: "140px" }}></span>
            {[1, 2, 3].map((numero) => (
              <div key={numero} className="producto-pedido">
                <span className="esqueleto esqueleto-foto-pedido"></span>
                <div className="esqueleto-lineas" style={{ flexGrow: 1 }}>
                  <span className="esqueleto esqueleto-linea" style={{ width: "180px" }}></span>
                  <span className="esqueleto esqueleto-linea" style={{ width: "140px" }}></span>
                </div>
                <span className="esqueleto esqueleto-linea" style={{ width: "50px" }}></span>
              </div>
            ))}
          </div>

          <div className="columnas-detalle-pedido" aria-hidden="true">
            <div className="tarjeta-detalle-pedido">
              <span className="esqueleto esqueleto-linea" style={{ width: "160px" }}></span>
              <span className="esqueleto esqueleto-linea" style={{ width: "100%" }}></span>
              <span className="esqueleto esqueleto-linea" style={{ width: "100%" }}></span>
              <span className="esqueleto esqueleto-linea" style={{ width: "100%" }}></span>
            </div>
            <div className="tarjeta-detalle-pedido">
              <span className="esqueleto esqueleto-linea" style={{ width: "130px" }}></span>
              <span className="esqueleto esqueleto-linea" style={{ width: "100%" }}></span>
              <span className="esqueleto esqueleto-linea" style={{ width: "100%" }}></span>
            </div>
          </div>

          <div className="tarjeta-detalle-pedido" aria-hidden="true">
            <span className="esqueleto esqueleto-linea esqueleto-titulo-pedido"></span>
            <span className="esqueleto esqueleto-linea" style={{ width: "60px" }}></span>
            <span className="esqueleto esqueleto-linea" style={{ width: "60px" }}></span>
            <span className="esqueleto esqueleto-linea" style={{ width: "100px" }}></span>
          </div>
        </div>
    )
}

export { EsqueletoTarjetaPedido, EsqueletoMisPedidos, EsqueletoResumenCuenta, EsqueletoDetallePedido }
