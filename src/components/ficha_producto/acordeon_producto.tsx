// RESUMEN: acordeón de la ficha de producto (Figma "Acordeón desktop"): Ingredientes, Conservación y Productor.
// Al apretar un título se abre su contenido (y se cierra el que estaba abierto).
// Reemplaza a las pestañas antiguas (Descripción, Ingredientes, Conservación, Despacho).
import { useState } from "react"
import { Link } from "react-router"
import type { ProveedorApi } from "../../datos/api"
import iconoAbajo from "../../assets/iconos/chevron-abajo-20.svg"
import iconoArriba from "../../assets/iconos/chevron-arriba.svg"
import "../estilos PDP/estilosPDP.css"

type AcordeonProductoProps = {
    ingredientes: string                // texto de la API, ej: "Leche, sal y cultivos lácticos"
    conservacion: string                // como lo manda la API: "AMBIENTE", "REFRIGERADO" o "CONGELADO"
    productor: ProveedorApi | null      // el productor completo (null si no llegó)
}

// Texto de "Conservación" según el tipo que manda la API.
function textoConservacion(tipo: string) {
    if (tipo === "REFRIGERADO") {
        return "Mantener refrigerado."
    }
    if (tipo === "CONGELADO") {
        return "Mantener congelado."
    }
    if (tipo === "AMBIENTE") {
        return "Mantener a temperatura ambiente, en un lugar fresco y seco."
    }
    return "Sin información."
}

function AcordeonProducto({ ingredientes, conservacion, productor }: AcordeonProductoProps) {
    // Qué parte está abierta. Empieza en "ingredientes" (como en el Figma). "" = todas cerradas.
    const [abierto, setAbierto] = useState("ingredientes")

    // Si apretamos la que ya estaba abierta, la cerramos; si no, abrimos la nueva.
    function cambiar(valor: string) {
        if (abierto === valor) {
            setAbierto("")
        } else {
            setAbierto(valor)
        }
    }

    // Las 3 partes: el valor que se guarda en el estado y el título que se ve.
    const partes = [
        { valor: "ingredientes", titulo: "Ingredientes" },
        { valor: "conservacion", titulo: "Conservación" },
        { valor: "productor", titulo: "Productor" },
    ]

    return (
        <div className="acordeon-producto">
            {partes.map((parte) => (
                <div key={parte.valor} className="acordeon-item">
                    {/* aria-expanded: le dice al lector de pantalla si la parte está abierta */}
                    <button
                        type="button"
                        className="acordeon-titulo"
                        aria-expanded={abierto === parte.valor}
                        onClick={() => cambiar(parte.valor)}
                    >
                        {parte.titulo}
                        <img src={abierto === parte.valor ? iconoArriba : iconoAbajo} alt="" />
                    </button>

                    {/* Solo mostramos el contenido de la parte abierta */}
                    {abierto === parte.valor && parte.valor === "ingredientes" && (
                        <p className="acordeon-contenido">{ingredientes || "Sin información."}</p>
                    )}
                    {abierto === parte.valor && parte.valor === "conservacion" && (
                        <p className="acordeon-contenido">{textoConservacion(conservacion)}</p>
                    )}
                    {abierto === parte.valor && parte.valor === "productor" && (
                        <div className="acordeon-contenido">
                            {productor ? (
                                <>
                                    <p>{productor.descripcion}</p>
                                    <Link to={`/productores/${productor.id}`} className="enlace-ficha">Conoce a {productor.nombre}</Link>
                                </>
                            ) : (
                                <p>Sin información.</p>
                            )}
                        </div>
                    )}
                </div>
            ))}
        </div>
    )
}

export { AcordeonProducto }
