// RESUMEN: "esqueletos" de carga: cuadros grises con la forma de cada tarjeta,
// para mostrar mientras la API responde (en vez de una página vacía o un "Cargando...").
// Son solo dibujo: no reciben datos. aria-hidden="true" hace que los lectores de pantalla los ignoren.
import "./esqueleto.css"

// Título de sección falso (ej: donde irá "Productos destacados").
function EsqueletoTitulo() {
    return <span className="esqueleto esqueleto-titulo" aria-hidden="true"></span>
}

// Tarjeta de producto falsa: foto, nombre, productor, estrellas y precio.
// style={{ width: "70%" }}: cada línea tiene un ancho distinto para que parezca texto real.
function EsqueletoTarjetaProducto() {
    return (
        <div className="esqueleto-tarjeta" aria-hidden="true">
            <span className="esqueleto esqueleto-foto-producto"></span>
            <span className="esqueleto esqueleto-linea" style={{ width: "85%" }}></span>
            <span className="esqueleto esqueleto-linea" style={{ width: "50%" }}></span>
            <span className="esqueleto esqueleto-linea" style={{ width: "30%" }}></span>
            <span className="esqueleto esqueleto-linea" style={{ width: "40%" }}></span>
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

export {EsqueletoTitulo, EsqueletoTarjetaProducto, EsqueletoCategoria, EsqueletoProductor}
