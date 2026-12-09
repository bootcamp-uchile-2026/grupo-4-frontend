// RESUMEN: muestra la valoración de un producto con 5 estrellas (Figma "Star score").
// Las estrellas llenas salen oscuras y las que faltan, casi transparentes. Ej: valoración 4 → ★★★★☆
import iconoEstrella from "../../assets/iconos/estrella.svg"
import "./tarjeta_producto.css"

type EstrellasProps = {
    valoracion: number   // de 0 a 5 (viene de la API, campo "valoracion")
}

// Las 5 posiciones de estrella. Las recorremos con map para dibujar una por una.
const posiciones = [1, 2, 3, 4, 5]

function Estrellas({ valoracion }: EstrellasProps) {
    // Math.round redondea: 3.6 → 4. Así una valoración con decimales igual pinta estrellas enteras.
    const llenas = Math.round(valoracion)

    return (
        // aria-label: lo que lee un lector de pantalla en vez de "estrella, estrella, estrella..."
        <div className="estrellas" aria-label={"Valoración: " + llenas + " de 5"}>
            {posiciones.map((posicion) => (
                // Si la posición es mayor que las llenas, la estrella va "vacía" (clase vacia).
                <img
                    key={posicion}
                    src={iconoEstrella}
                    alt=""
                    className={posicion > llenas ? "vacia" : ""}
                />
            ))}
        </div>
    )
}

export {Estrellas}
