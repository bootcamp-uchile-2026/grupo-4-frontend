// RESUMEN: aviso "✓ Agregado al carrito" (Figma "Aviso producto agregado", Flujo 5).
// Aparece arriba a la derecha cada vez que se agrega un producto, con el nombre y la cantidad,
// un botón "Ver carrito" y una X para cerrarlo. Se cierra solo a los pocos segundos
// (ese tiempo lo maneja App, que es quien sabe cuándo se agregó algo).
import { Link } from "react-router"
import iconoCheck from "../../assets/iconos/check-circulo.svg"
import iconoCerrar from "../../assets/iconos/cerrar-aviso.svg"
import "./aviso_carrito.css"

type AvisoCarritoProps = {
    nombre: string          // nombre del producto agregado, ej: "Queso de campo"
    cantidad: number        // cuántas unidades se agregaron
    onCerrar: () => void    // se llama con la X o al apretar "Ver carrito"
}

function AvisoCarrito({ nombre, cantidad, onCerrar }: AvisoCarritoProps) {
    return (
        // role="status": el lector de pantalla lee el aviso apenas aparece, sin mover el foco.
        <div className="aviso-carrito" role="status">
            <img src={iconoCheck} alt="" />
            <div className="aviso-carrito-texto">
                <p className="aviso-carrito-titulo">Agregado al carrito</p>
                {/* "×" es el signo de multiplicar: "Queso de campo × 1" */}
                <p className="aviso-carrito-detalle">{nombre} × {cantidad}</p>
            </div>
            <Link to="/carrito" className="aviso-carrito-boton" onClick={onCerrar}>Ver carrito</Link>
            <button type="button" className="aviso-carrito-cerrar" aria-label="Cerrar aviso" onClick={onCerrar}>
                <img src={iconoCerrar} alt="" />
            </button>
        </div>
    )
}

export { AvisoCarrito }
