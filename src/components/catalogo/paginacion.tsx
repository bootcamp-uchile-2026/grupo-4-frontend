// RESUMEN: botones "Anterior · Página 1 de 2 · Siguiente" del catálogo (Figma "Paginación desktop").
// No guarda nada: la página actual la decide el catálogo y aquí solo avisamos cuando se aprieta un botón.
import iconoAnterior from "../../assets/iconos/chevron-izquierda-pequeno.svg"
import iconoSiguiente from "../../assets/iconos/chevron-derecha-pequeno.svg"
import "../estilosPLP/estilosPLP.css"

type PaginacionProps = {
    pagina: number                            // la página que se está viendo, empieza en 1
    totalPaginas: number                      // cuántas páginas hay en total
    onCambiarPagina: (nueva: number) => void  // se llama con la página a la que hay que ir
}

function Paginacion({ pagina, totalPaginas, onCambiarPagina }: PaginacionProps) {
    return (
        // <nav> con aria-label: los lectores de pantalla lo anuncian como "Paginación"
        <nav className="paginacion" aria-label="Paginación">
            {/* disabled: en la primera página no hay "Anterior" (el botón queda gris) */}
            <button type="button" className="boton-pagina" disabled={pagina === 1} onClick={() => onCambiarPagina(pagina - 1)}>
                <img src={iconoAnterior} alt="" />
                Anterior
            </button>
            <p>Página {pagina} de {totalPaginas}</p>
            {/* En la última página no hay "Siguiente" */}
            <button type="button" className="boton-pagina" disabled={pagina === totalPaginas} onClick={() => onCambiarPagina(pagina + 1)}>
                Siguiente
                <img src={iconoSiguiente} alt="" />
            </button>
        </nav>
    )
}

export {Paginacion}
