// RESUMEN: cuadro punteado para elegir una foto (Figma "Subir imagen"). Lo usan los modales del panel
// de administración: "Foto del producto" (Productos) y "Foto del productor" (Productores).
// Se puede soltar una foto encima o elegirla con "Seleccionar archivo". Solo acepta JPG o PNG de hasta 1 MB
// (el límite de peso lo pone la API).
// No sube nada: solo avisa con onElegir qué archivo se eligió. El modal la sube al guardar.
import { useId, useState } from "react"
import iconoImagen from "../../assets/iconos/imagen-mas.svg"
import "./admin.css"

// Peso máximo de la foto que acepta la API: 1 MB = 1024 × 1024 bytes.
const PESO_MAXIMO = 1024 * 1024

type ZonaFotoProps = {
    titulo: string                       // ej: "Foto del producto"
    texto: string                        // la ayuda de abajo, ej: "Arrastra una imagen... · JPG o PNG"
    fotoActual: string                   // URL de la foto que ya tiene (al editar). "" = no tiene
    foto: File | null                    // la foto nueva elegida. null = todavía no elige
    onElegir: (foto: File) => void
}

function ZonaFoto({ titulo, texto, fotoActual, foto, onElegir }: ZonaFotoProps) {
    const idFoto = useId()   // une el botón "Seleccionar archivo" con su <input type="file">
    const [error, setError] = useState("")

    // Revisa que sea JPG o PNG (como dice el Figma) y que pese hasta 1 MB, y avisa al modal.
    // (File es el tipo que usa el navegador para un archivo. No está en los PDFs del curso.)
    function elegirFoto(archivo: File) {
        if (archivo.type !== "image/jpeg" && archivo.type !== "image/png") {
            setError("La foto debe ser JPG o PNG")
            return
        }
        // size = el peso del archivo en bytes.
        if (archivo.size > PESO_MAXIMO) {
            setError("La foto debe pesar 1 MB o menos")
            return
        }
        setError("")
        onElegir(archivo)
    }

    // Arrastrar y soltar una foto en el cuadro. (onDragOver y onDrop no están en los PDFs del curso.)
    // preventDefault en onDragOver le dice al navegador "aquí se puede soltar";
    // sin él, el navegador abriría la foto en otra pestaña.
    function arrastrarEncima(evento: React.DragEvent<HTMLDivElement>) {
        evento.preventDefault()
    }

    function soltarFoto(evento: React.DragEvent<HTMLDivElement>) {
        evento.preventDefault()
        const archivo = evento.dataTransfer.files[0]   // el primer archivo que se soltó
        if (archivo) {
            elegirFoto(archivo)
        }
    }

    return (
        <div className="zona-foto-admin" onDragOver={arrastrarEncima} onDrop={soltarFoto}>
            {/* Al editar se ve la foto actual (si no se eligió otra). Si no, el ícono del Figma. */}
            {fotoActual && !foto
                ? <img src={fotoActual} alt="Foto actual" className="foto-actual-admin" />
                : <img src={iconoImagen} alt="" width="32" height="32" />}
            <p className="titulo-zona-foto">{titulo}</p>
            {/* Si ya eligió una, mostramos su nombre y peso (size viene en bytes: / 1024 = KB) */}
            {foto
                ? <p className="texto-zona-foto">{foto.name} ({Math.round(foto.size / 1024)} KB)</p>
                : <p className="texto-zona-foto">{texto}</p>}
            {/* El <input type="file"> va escondido (sr-only) pero sigue funcionando con el teclado.
                El <label> con htmlFor es el "botón" que se ve: al hacerle clic abre el explorador de archivos. */}
            <input
                id={idFoto}
                type="file"
                className="sr-only"
                accept="image/jpeg, image/png"
                onChange={(evento) => {
                    // files es la lista de archivos elegidos: tomamos el primero ([0]).
                    if (evento.target.files && evento.target.files[0]) {
                        elegirFoto(evento.target.files[0])
                    }
                }}
            />
            <label htmlFor={idFoto} className="boton boton-secundario">Seleccionar archivo</label>
            {error && <p className="campo-modal-error">{error}</p>}
        </div>
    )
}

export { ZonaFoto }
