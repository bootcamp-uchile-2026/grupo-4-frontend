// RESUMEN: página 404. Se muestra cuando la dirección no coincide con ninguna página
// (por ejemplo, alguien escribe mal la URL o sigue un link viejo).
// Figma "Errores" E1: el contenido está en components/aviso_error (ErrorNoEncontrada).
import { Footer } from "../components/footer/footer"
import { ErrorNoEncontrada } from "../components/aviso_error/aviso_error"
import "../components/estilos/estilos.css"

function PaginaNoEncontrada() {
    return (
        <>
        <main className="contenedor">
          <ErrorNoEncontrada></ErrorNoEncontrada>
        </main>
        <Footer></Footer>
        </>
    )
}

export {PaginaNoEncontrada}
