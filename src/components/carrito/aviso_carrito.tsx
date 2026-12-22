// RESUMEN: aviso "✓ Agregado al carrito" (Figma "Aviso producto agregado", Flujo 5).
// Aparece arriba a la derecha cada vez que se agrega un producto, con el nombre y la cantidad,
// un botón "Ver carrito" y una X para cerrarlo. Se cierra solo a los pocos segundos
// (ese tiempo lo maneja App, que es quien sabe cuándo se agregó algo).
// Si la cuenta (API /carrito) rechazó el cambio (ej: "no hay stock suficiente"), el mismo aviso
// se ve en rojo con el título "No pudimos actualizar tu carrito" y el motivo. Este estado no está en el Figma.
import { Link } from "react-router"
import iconoCheck from "../../assets/iconos/check-circulo.svg"
import iconoCerrar from "../../assets/iconos/cerrar-aviso.svg"
import "./aviso_carrito.css"

type AvisoCarritoProps = {
    nombre: string          // nombre del producto agregado, ej: "Queso de campo"
    cantidad: number        // cuántas unidades se agregaron
    error: string           // "" = salió bien; si no, qué productos rechazó la cuenta y por qué
    onCerrar: () => void    // se llama con la X o al apretar "Ver carrito"
}

function AvisoCarrito({ nombre, cantidad, error, onCerrar }: AvisoCarritoProps) {
    const hayError = error !== ""

    return (
        // role="status": el lector de pantalla lee el aviso apenas aparece, sin mover el foco.
        // Si es un error usamos role="alert", que lo lee con más urgencia.
        <div className={hayError ? "aviso-carrito aviso-carrito-error" : "aviso-carrito"} role={hayError ? "alert" : "status"}>
            {/* El ✓ verde solo cuando salió bien */}
            {!hayError && <img src={iconoCheck} alt="" />}
            <div className="aviso-carrito-texto">
                <p className="aviso-carrito-titulo">{hayError ? "No pudimos actualizar tu carrito" : "Agregado al carrito"}</p>
                {/* "×" es el signo de multiplicar: "Queso de campo × 1" */}
                <p className="aviso-carrito-detalle">{hayError ? error : nombre + " × " + cantidad}</p>
            </div>
            <Link to="/carrito" className="aviso-carrito-boton" onClick={onCerrar}>Ver carrito</Link>
            <button type="button" className="aviso-carrito-cerrar" aria-label="Cerrar aviso" onClick={onCerrar}>
                <img src={iconoCerrar} alt="" />
            </button>
        </div>
    )
}

export { AvisoCarrito }
