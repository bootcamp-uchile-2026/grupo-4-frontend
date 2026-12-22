// RESUMEN: parte de arriba de la ficha de producto según el Figma "4. Ficha de producto":
// a la izquierda la foto grande y sus miniaturas; a la derecha productor, ♡, nombre,
// calificación (estrellas + "N reseñas", Figma "Calificación"), precio con etiqueta de conservación, cantidad + "Agregar al carrito",
// descripción, los bloques de detalle (Perfil sensorial, Lote y fechas, Ideal para acompañar: detalle_producto.tsx)
// y el acordeón (Ingredientes, Conservación, Productor). El formato ("500 gr") va pegado al nombre, como en el Figma.
// "Agregar al carrito" agrega sin cambiar de página (Flujo 5). No deja elegir más unidades que el stock,
// y si el producto no tiene stock el botón queda gris con el texto "Sin stock" (este estado no está en el Figma).
// No pide nada a la API: muestra lo que le pasa la página.
// Debajo de las fotos dibuja lo que la página le pase como "children" (las reseñas, Figma 551:52510).
import "../estilos PDP/estilosPDP.css"
import "../estilos/estilos.css"
import { useState } from "react"
import { Link } from "react-router"
import { formatoPrecio } from "../carrito/formato_precio"
import { AcordeonProducto } from "../ficha_producto/acordeon_producto"
import { DetalleProducto } from "../ficha_producto/detalle_producto"
import { Estrellas } from "../catalogo/estrellas"
import { URL_BASE } from "../../datos/api"
import type { ProductoApi, ProveedorApi } from "../../datos/api"
import type { AgregarAlCarrito } from "../../datos/carrito"
import type { MarcarFavorito } from "../../datos/favoritos"
import { nombreConservacion, esConservacionFria } from "../../datos/conservacion"
import iconoCorazon from "../../assets/iconos/corazon.svg"
import iconoCopoNieve from "../../assets/iconos/copo-nieve.svg"
import iconoMenos from "../../assets/iconos/menos.svg"
import iconoMas from "../../assets/iconos/mas.svg"
import iconoCarritoBlanco from "../../assets/iconos/carrito-blanco.svg"

// Texto al lado de las estrellas. Ej: 0 → "Sin reseñas aún" · 1 → "1 reseña" · 38 → "38 reseñas"
function textoResenas(cantidad: number) {
    if (cantidad === 0) {
        return "Sin reseñas aún"
    }
    if (cantidad === 1) {
        return "1 reseña"
    }
    return cantidad + " reseñas"
}

type GaleriaImagenesProps = {
    producto: ProductoApi                 // el producto (de la API) que muestra la página
    productor: ProveedorApi | null        // su productor completo (null si no llegó)
    esFavorito: boolean                   // true = el ♡ sale marcado
    onFavorito: MarcarFavorito            // viene de App: se llama al apretar el ♡
    onAgregarAlCarrito: AgregarAlCarrito  // viene de App, pasando por PaginaProducto
    children?: React.ReactNode            // lo que va debajo de las fotos (las reseñas). "?" = puede no venir
}

function GaleriaImagenes({ producto, productor, esFavorito, onFavorito, onAgregarAlCarrito, children }: GaleriaImagenesProps) {
    const nombreProveedor = productor ? productor.nombre : ""
    // El precio que se cobra: con descuento si tiene.
    const tieneDescuento = producto.descuento > 0
    const precio = tieneDescuento ? producto.precioDescuento : producto.precio

    // Las fotos del producto, con la principal primero.
    // filter separa las que son principales de las que no; con [...a, ...b] las juntamos en ese orden.
    const principales = producto.imagenes.filter((imagen) => imagen.esPrincipal)
    const otras = producto.imagenes.filter((imagen) => !imagen.esPrincipal)
    // map: de cada imagen sacamos su dirección completa. Ej: "http://.../uploads/productos/abc.jpg"
    const fotos = [...principales, ...otras].map((imagen) => URL_BASE + imagen.ruta)

    // Qué foto se ve en grande (su posición en la lista). Empieza en la primera (la principal).
    const [fotoElegida, setFotoElegida] = useState(0)

    // Cuántas unidades quiere agregar. Empieza en 1.
    const [cantidad, setCantidad] = useState(1)

    // Botón "−": resta 1, pero nunca baja de 1.
    function quitarUno() {
        if (cantidad > 1) {
            setCantidad(cantidad - 1)
        }
    }

    // Botón "+": suma 1.
    // Botón "+": suma 1, pero nunca más que el stock (la API no deja guardar más en el carrito).
    function agregarUno() {
        if (cantidad < producto.stock) {
            setCantidad(cantidad + 1)
        }
    }


    return (
<section className="contenedor-producto">

  {/* ---------- Izquierda: fotos ---------- */}
  <div className="galeria-producto">
    <div className="imagen-placeholder imagen-principal-producto">
      {/* Si tiene fotos mostramos la elegida; si no, el cuadro gris con un aviso */}
      {fotos.length > 0 ? <img src={fotos[fotoElegida]} alt={producto.nombre} /> : "Sin foto"}
    </div>

    {/* Las miniaturas solo tienen sentido si hay más de una foto */}
    {fotos.length > 1 && (
      <div className="miniaturas-producto">
        {fotos.map((foto, posicion) => (
          // Al apretar una miniatura, esa foto pasa a verse en grande.
          <button
            key={foto}
            type="button"
            className={posicion === fotoElegida ? "miniatura activa" : "miniatura"}
            aria-label={"Ver foto " + (posicion + 1)}
            aria-pressed={posicion === fotoElegida}
            onClick={() => setFotoElegida(posicion)}
          >
            <img src={foto} alt="" />
          </button>
        ))}
      </div>
    )}

    {/* Lo que nos pasa la página entre <GaleriaImagenes> y </GaleriaImagenes> (las reseñas) */}
    {children}
  </div>

  {/* ---------- Derecha: información y compra ---------- */}
  <div className="info-compra-producto">
    <div className="productor-y-favorito">
      {/* El nombre del productor lleva a su página */}
      {productor ? (
        <Link to={`/productores/${productor.id}`} className="productor-ficha">{nombreProveedor}</Link>
      ) : (
        <span></span>
      )}
      <button
        type="button"
        className={esFavorito ? "boton-favorito-ficha activo" : "boton-favorito-ficha"}
        aria-label={esFavorito ? "Quitar de favoritos" : "Agregar a favoritos"}
        aria-pressed={esFavorito}
        onClick={() => onFavorito(producto.id)}
      >
        <img src={iconoCorazon} alt="" />
      </button>
    </div>

    {/* Si tiene formato, va pegado al nombre: "Queso maduro Don Pedro 500 gr" (Figma) */}
    <h1 className="nombre-producto">{producto.formato ? producto.nombre + " " + producto.formato : producto.nombre}</h1>

    {/* Calificación (Figma): estrellas con el promedio y cuántas reseñas tiene (los dos datos vienen de la API) */}
    <div className="calificacion-ficha">
      <Estrellas valoracion={producto.valoracion}></Estrellas>
      <p>{textoResenas(producto.cantidadResenas)}</p>
    </div>

    <div className="precio-ficha">
      <p className="precio-producto">
        {formatoPrecio(precio)}
        {/* Si tiene descuento, mostramos también el precio anterior tachado (<s>) */}
        {tieneDescuento && <s className="precio-anterior-ficha">{formatoPrecio(producto.precio)}</s>}
      </p>
      <span className="etiqueta-conservacion">
        {/* El copo de nieve solo va en los productos fríos */}
        {esConservacionFria(producto.tipoConservacion) && <img src={iconoCopoNieve} alt="" />}
        {nombreConservacion(producto.tipoConservacion)}
      </span>
    </div>

    <div className="compra-ficha">
      <div className="selector-cantidad-ficha">
        <button type="button" className="boton-cantidad" aria-label="Quitar uno" onClick={quitarUno} disabled={cantidad <= 1}>
          <img src={iconoMenos} alt="" />
        </button>
        {/* aria-live: el lector de pantalla avisa cuando cambia el número */}
        <span className="numero-cantidad" aria-live="polite">{cantidad}</span>
        <button type="button" className="boton-cantidad" aria-label="Agregar uno" onClick={agregarUno} disabled={cantidad >= producto.stock}>
          <img src={iconoMas} alt="" />
        </button>
      </div>
      {/* Al apretar: se agregan las unidades elegidas al carrito y nos quedamos aquí
          (App muestra el aviso "Agregado al carrito", Figma Flujo 5). Sin stock: desactivado. */}
      <button
        type="button"
        className="boton-agregar-ficha"
        disabled={!producto.disponible}
        onClick={() => onAgregarAlCarrito(producto, nombreProveedor, cantidad)}
      >
        <img src={iconoCarritoBlanco} alt="" />
        {producto.disponible ? "Agregar al carrito" : "Sin stock"}
      </button>
    </div>

    <p className="descripcion-ficha">{producto.descripcion}</p>

    {/* Perfil sensorial, Lote y fechas e Ideal para acompañar (cada uno solo si hay datos) */}
    <DetalleProducto producto={producto}></DetalleProducto>

    <AcordeonProducto
      ingredientes={producto.ingredientes}
      conservacion={producto.tipoConservacion}
      productor={productor}
    ></AcordeonProducto>
  </div>

</section>
    )
}

export {GaleriaImagenes}
