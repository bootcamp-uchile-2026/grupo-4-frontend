// RESUMEN: "esqueletos" de carga: cuadros grises con la forma de cada tarjeta,
// para mostrar mientras la API responde (en vez de una página vacía o un "Cargando...").
// Incluye el de la ficha de producto completa (EsqueletoFichaProducto) y el de un plan de suscripción (EsqueletoPlan).
// Son solo dibujo: no reciben datos. aria-hidden="true" hace que los lectores de pantalla los ignoren.
import "./esqueleto.css"

// Título de sección falso (ej: donde irá "Productos destacados").
function EsqueletoTitulo() {
    return <span className="esqueleto esqueleto-titulo" aria-hidden="true"></span>
}

// Tarjeta de producto falsa (Figma "Skeleton · Card producto"): foto, nombre, productor, estrellas,
// y abajo una fila con el precio a la izquierda y los botones ♡ y 🛒 a la derecha.
// conBotones = true solo en el catálogo: las tarjetas del Inicio (Productos destacados) no tienen ♡ ni 🛒.
// style={{ width: "70%" }}: cada línea tiene un ancho distinto para que parezca texto real.
type EsqueletoTarjetaProductoProps = {
    conBotones?: boolean   // true = se dibujan los dos círculos de ♡ y 🛒
}

function EsqueletoTarjetaProducto({ conBotones = false }: EsqueletoTarjetaProductoProps) {
    return (
        <div className="esqueleto-tarjeta" aria-hidden="true">
            <span className="esqueleto esqueleto-foto-producto"></span>
            <span className="esqueleto esqueleto-linea-nombre" style={{ width: "73%" }}></span>
            <span className="esqueleto esqueleto-linea" style={{ width: "43%" }}></span>
            <span className="esqueleto esqueleto-linea-puntaje" style={{ width: "27%" }}></span>
            <div className="esqueleto-fila-precio">
                <span className="esqueleto esqueleto-precio"></span>
                {conBotones && <span className="esqueleto esqueleto-boton-icono"></span>}
                {conBotones && <span className="esqueleto esqueleto-boton-icono"></span>}
            </div>
        </div>
    )
}

// Tarjeta de categoría falsa: foto y nombre.
function EsqueletoCategoria() {
    return (
        <div className="esqueleto-tarjeta" aria-hidden="true">
            <span className="esqueleto esqueleto-foto-categoria"></span>
            <span className="esqueleto esqueleto-linea"></span>
        </div>
    )
}

// Tarjeta de productor falsa: círculo de la foto y 3 líneas.
function EsqueletoProductor() {
    return (
        <div className="esqueleto-productor" aria-hidden="true">
            <span className="esqueleto esqueleto-avatar"></span>
            <div className="esqueleto-lineas">
                <span className="esqueleto esqueleto-linea" style={{ width: "70%" }}></span>
                <span className="esqueleto esqueleto-linea" style={{ width: "50%" }}></span>
                <span className="esqueleto esqueleto-linea" style={{ width: "60%" }}></span>
            </div>
        </div>
    )
}

// Ficha de producto falsa (Figma "4.0 Ficha de producto: cargando"):
// foto grande con 4 miniaturas a la izquierda, líneas y cajas a la derecha,
// y abajo 4 tarjetas de "También te puede gustar".
// [1, 2, 3, 4]: solo necesitamos algo que recorrer con map para repetir 4 veces.
function EsqueletoFichaProducto() {
    return (
        <div aria-hidden="true">
            <span className="esqueleto esqueleto-linea esqueleto-miga"></span>
            <div className="esqueleto-ficha">
                <div>
                    <span className="esqueleto esqueleto-foto-ficha"></span>
                    <div className="esqueleto-miniaturas">
                        {[1, 2, 3, 4].map((numero) => (
                            <span key={numero} className="esqueleto esqueleto-miniatura"></span>
                        ))}
                    </div>
                </div>
                <div className="esqueleto-lineas">
                    <span className="esqueleto esqueleto-linea" style={{ width: "30%" }}></span>
                    <span className="esqueleto esqueleto-titulo-ficha"></span>
                    <span className="esqueleto esqueleto-linea" style={{ width: "25%" }}></span>
                    <span className="esqueleto esqueleto-linea" style={{ width: "35%" }}></span>
                    <span className="esqueleto esqueleto-boton-ficha"></span>
                    <span className="esqueleto esqueleto-linea" style={{ width: "95%" }}></span>
                    <span className="esqueleto esqueleto-linea" style={{ width: "80%" }}></span>
                    <span className="esqueleto esqueleto-caja-ficha"></span>
                    <span className="esqueleto esqueleto-linea" style={{ width: "100%" }}></span>
                    <span className="esqueleto esqueleto-linea" style={{ width: "100%" }}></span>
                    <span className="esqueleto esqueleto-linea" style={{ width: "100%" }}></span>
                </div>
            </div>
            <EsqueletoTitulo></EsqueletoTitulo>
            <div className="grilla-relacionados">
                {[1, 2, 3, 4].map((numero) => (
                    <EsqueletoTarjetaProducto key={numero}></EsqueletoTarjetaProducto>
                ))}
            </div>
        </div>
    )
}

// Tarjeta de plan falsa (Figma "2.0 Suscripción: elige el plan: cargando").
// Usa el mismo marco que la tarjeta de verdad (clase "plan-tarjeta" de suscripcion.css):
// foto de 260px a la izquierda, líneas al centro y la columna del precio (180px) a la derecha.
function EsqueletoPlan() {
    return (
        <div className="plan-tarjeta esqueleto-plan" aria-hidden="true">
            <span className="esqueleto esqueleto-foto-plan"></span>
            <div className="esqueleto-plan-detalle">
                <span className="esqueleto esqueleto-linea-chica" style={{ width: "120px" }}></span>
                <span className="esqueleto esqueleto-linea" style={{ width: "45%" }}></span>
                <span className="esqueleto esqueleto-linea-chica" style={{ width: "80%" }}></span>
                {/* Los 3 beneficios: cuadrito del ✓ y una línea */}
                {[1, 2, 3].map((numero) => (
                    <div key={numero} className="esqueleto-plan-beneficio">
                        <span className="esqueleto esqueleto-check"></span>
                        <span className="esqueleto esqueleto-linea-chica" style={{ width: "70%" }}></span>
                    </div>
                ))}
            </div>
            <div className="esqueleto-plan-precio">
                <span className="esqueleto esqueleto-precio-plan"></span>
                <span className="esqueleto esqueleto-boton-plan"></span>
                <span className="esqueleto esqueleto-linea-chica" style={{ width: "104px" }}></span>
            </div>
        </div>
    )
}

export {EsqueletoTitulo, EsqueletoTarjetaProducto, EsqueletoCategoria, EsqueletoProductor, EsqueletoFichaProducto, EsqueletoPlan}
