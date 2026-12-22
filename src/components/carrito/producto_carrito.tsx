// RESUMEN: tarjeta de UN producto en la página del carrito (Figma "Ítem de carrito desktop").
// Foto | nombre, productor, chip de conservación, botones − cantidad + y "Eliminar" | precio.
import "../estilos/estilos.css"
import "./carrito.css"
import { formatoPrecio } from "./formato_precio"
import { Link } from "react-router"
import iconoMenos from "../../assets/iconos/menos.svg"
import iconoMas from "../../assets/iconos/mas.svg"
import iconoCopoNieve from "../../assets/iconos/copo-nieve.svg"
import iconoBasurero from "../../assets/iconos/basurero.svg"
import { nombreConservacion, esConservacionFria } from "../../datos/conservacion"

// Un "type" describe la forma que deben tener los datos.
// Así TypeScript nos avisa si olvidamos un dato o usamos el tipo equivocado.

// 1) Los DATOS del producto: lo que la tarjeta muestra en pantalla.
type DatosProducto = {
    id: number            // número que identifica al producto (para el enlace a su página)
    nombre: string
    imagen: string        // dirección de la foto ("" = sin foto)
    productor: string     // nombre del productor
    precio: number        // precio de UNA unidad (ej: 12990)
    conservacion: string  // como lo manda la API: "AMBIENTE", "REFRIGERADO" o "CONGELADO"
    cantidad: number      // número de unidades
}

// 2) Las FUNCIONES que la tarjeta ejecuta al apretar un botón.
// "() => void" significa: una función que no recibe nada y no devuelve nada.
// La tarjeta no sabe qué hacen; solo las llama. Las define la página (Carrito.tsx).
type AccionesProducto = {
    onAgregar: () => void   // botón "+"
    onQuitar: () => void    // botón "−"
    onEliminar: () => void  // botón "Eliminar"
}

// 3) Las props de la tarjeta = los datos + las funciones.
// El símbolo "&" junta los dos types en uno solo.
type ProductoCarritoProps = DatosProducto & AccionesProducto

// Dibuja el ícono − o + usando el SVG como "máscara" (un molde): el color lo pone el CSS.
// Así el mismo ícono se ve gris cuando el botón está desactivado y verde cuando se puede usar.
// (Mismo truco que los íconos del menú de Mi cuenta.)
function IconoBoton({ icono }: { icono: string }) {
    // Las comillas dentro de url("...") son necesarias: Vite convierte los SVG chicos en texto
    // con espacios y paréntesis, y sin comillas el navegador no lo entiende.
    const mascara = 'url("' + icono + '")'
    return <span className="icono-boton-cantidad" aria-hidden="true" style={{ maskImage: mascara, WebkitMaskImage: mascara }}></span>
}

function ProductoCarrito({ id, nombre, imagen, productor, precio, conservacion, cantidad, onAgregar, onQuitar, onEliminar }: ProductoCarritoProps) {
    // Los productos fríos llevan el copo de nieve en el chip.
    const esFrio = esConservacionFria(conservacion)

    return(
      <article className="item-carrito">
        <Link to={`/producto/${id}`} className="foto-item-carrito">
          {/* Si el producto no tiene foto ("") no dibujamos la imagen: queda el cuadro de color */}
          {imagen && <img src={imagen} alt={nombre} />}
        </Link>

        <div className="detalle-item-carrito">
          <h2 className="nombre-item-carrito"><Link to={`/producto/${id}`}>{nombre}</Link></h2>
          <p className="productor-item-carrito">{productor}</p>

          {/* Figma "Chip de conservación": cómo viaja el producto */}
          <span className="chip-conservacion">
            {esFrio && <img src={iconoCopoNieve} alt="" width="16" height="16" />}
            {nombreConservacion(conservacion)}
          </span>

          <div className="controles-item-carrito">
            {/* Figma "Selector de cantidad" (tamaño S). Con 1 unidad el "−" queda desactivado:
                para sacar el producto se usa "Eliminar". */}
            <div className="selector-cantidad-carrito">
              <button type="button" className="boton-cantidad-carrito" aria-label={"Quitar una unidad de " + nombre}
                onClick={onQuitar} disabled={cantidad <= 1}>
                <IconoBoton icono={iconoMenos}></IconoBoton>
              </button>
              {/* aria-live: el lector de pantalla avisa cuando cambia el número */}
              <span className="numero-cantidad-carrito" aria-live="polite">{cantidad}</span>
              <button type="button" className="boton-cantidad-carrito" aria-label={"Agregar una unidad de " + nombre}
                onClick={onAgregar}>
                <IconoBoton icono={iconoMas}></IconoBoton>
              </button>
            </div>

            <button type="button" className="boton-eliminar-carrito" onClick={onEliminar} aria-label={"Eliminar " + nombre}>
              <img src={iconoBasurero} alt="" width="16" height="16" />
              Eliminar
            </button>
          </div>
        </div>

        {/* Precio por la cantidad elegida (ej: 2 × $6.990 = $13.980) */}
        <p className="precio-item-carrito">{formatoPrecio(precio * cantidad)}</p>
      </article>
    )
}

export {ProductoCarrito}
