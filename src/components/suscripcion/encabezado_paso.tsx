// RESUMEN: el título de cada paso (Figma: "Encabezado de paso"):
// "PASO 1 DE 3" chiquito, el título grande y una frase de ayuda.
import "../estilos/estilos.css"
import "./suscripcion.css"

type EncabezadoPasoProps = {
    paso: number        // 1, 2 o 3
    titulo: string
    descripcion: string
}

function EncabezadoPaso({ paso, titulo, descripcion }: EncabezadoPasoProps) {
    return (
        <div className="encabezado-paso">
            <p className="suscripcion-antetitulo">Paso {paso} de 3</p>
            <h1>{titulo}</h1>
            <p className="texto-muted">{descripcion}</p>
        </div>
    )
}

export {EncabezadoPaso}
