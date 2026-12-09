// RESUMEN: página 404. Se muestra cuando la dirección no coincide con ninguna página
// (por ejemplo, alguien escribe mal la URL o sigue un link viejo).
// UX/UI dic 2026: "No encontramos esta página" + [Volver al inicio] [Ver productos].
import { Link } from "react-router"
import { Footer } from "../components/footer/footer"
import "../components/estilos/estilos.css"
import "../components/no_encontrada/no_encontrada.css"

function PaginaNoEncontrada() {
    return (
        <>
        <main className="contenedor pagina-no-encontrada">
            {/* "404" es el código que usan los servidores para "no existe": lo mostramos chico, como dato */}
            <p className="texto-eyebrow">Error 404</p>
            <h1>No encontramos esta página</h1>
            <p className="texto-muted">Puede que el link esté mal escrito o que la página ya no exista.</p>

            <div className="acciones-no-encontrada">
                <Link to="/" className="boton boton-primario boton-lg">Volver al inicio</Link>
                <Link to="/catalogo" className="boton boton-secundario boton-lg">Ver productos</Link>
            </div>
        </main>
        <Footer></Footer>
        </>
    )
}

export {PaginaNoEncontrada}
