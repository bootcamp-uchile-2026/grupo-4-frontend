// RESUMEN: página del carrito (/carrito) según el Figma "6. Carrito" y "6b. Carrito vacío" (Flujo 6).
// Con productos: la lista a la izquierda (cambiar cantidad o eliminar) y el resumen a la derecha.
// Sin productos: un mensaje que invita a explorar el catálogo.
// (No usamos el esqueleto "6.0 cargando": el carrito está guardado en el navegador y aparece al instante.)
import { Link } from "react-router"

// Componentes que arman la página. Cada uno es una parte de la pantalla.
import { ProductoCarrito } from "../components/carrito/producto_carrito" // tarjeta de un producto
import { ResumenCompra } from "../components/carrito/resumen_compra"     // caja "Resumen" con el total
import { Footer } from "../components/footer/footer"                    // pie de página
import { conservacionDe } from "../datos/carrito"
import type { Producto } from "../datos/carrito"                        // forma de cada producto ("import type" = solo traemos un type)
import iconoCarritoVacio from "../assets/iconos/carrito-vacio-grande.svg"
import "../components/carrito/carrito.css"

// La lista de productos no se crea aquí: la recibimos desde App.tsx.
type CarritoPageProps = {
    productos: Producto[]                            // "Producto[]" = una lista de productos
    setProductos: (nuevaLista: Producto[]) => void  // función para reemplazarla
}

function CarritoPage({ productos, setProductos }: CarritoPageProps){
    // Suma (+1) o resta (-1) unidades a un producto.
    function cambiarCantidad(id: number, cambio: number) {
        const nuevaLista = productos.map((producto) => {
            if (producto.id === id) {
                // Copiamos el producto y le ponemos la nueva cantidad.
                return { ...producto, cantidad: producto.cantidad + cambio }
            }
            return producto
        })
        setProductos(nuevaLista)
    }

    // Quita un producto: nos quedamos con todos los que NO tienen ese id.
    function eliminar(id: number) {
        const nuevaLista = productos.filter((producto) => producto.id !== id)
        setProductos(nuevaLista)
    }

    // Contamos las unidades para el título "Tu carrito (3)".
    let totalUnidades = 0
    for (const producto of productos) {
        totalUnidades += producto.cantidad
    }

    // CASO 1: carrito vacío (Figma "6b. Carrito vacío").
    if (productos.length === 0) {
        return (
            <>
            <main className="contenedor carrito-vacio">
              {/* Círculo verde claro con el carrito. Es decorativo: alt="" */}
              <div className="icono-carrito-vacio">
                <img src={iconoCarritoVacio} alt="" width="56" height="56" />
              </div>
              <h1 className="titulo-carrito-vacio">Tu carrito aún está vacío</h1>
              <p className="texto-carrito-vacio">Descubre quesos, conservas y otros productos de productores locales.</p>
              <Link to="/catalogo" className="boton boton-primario boton-explorar">Explorar productos</Link>
              <Link to="/categorias" className="enlace-texto">Ver categorías</Link>
            </main>
            <Footer></Footer>
            </>
        )
    }

    // CASO 2: carrito con productos (Figma "6. Carrito").
    return(
        <>
        <main className="contenedor pagina-carrito">
          {/* Columna izquierda: los productos */}
          <section className="productos-carrito" aria-labelledby="titulo-carrito">
            <h1 id="titulo-carrito" className="titulo-carrito">Tu carrito ({totalUnidades})</h1>

            {/* Por cada producto de la lista dibujamos una tarjeta */}
            {productos.map((producto) => (
              <ProductoCarrito
                key={producto.id}
                id={producto.id}
                nombre={producto.nombre}
                imagen={producto.imagen}
                productor={producto.productor}
                precio={producto.precio}
                conservacion={conservacionDe(producto)}
                cantidad={producto.cantidad}
                onAgregar={() => cambiarCantidad(producto.id, 1)}
                onQuitar={() => cambiarCantidad(producto.id, -1)}
                onEliminar={() => eliminar(producto.id)}
              />
            ))}

            <Link to="/catalogo" className="enlace-texto seguir-comprando">Seguir comprando</Link>
          </section>

          {/* Columna derecha: el resumen calcula el subtotal con la lista */}
          <ResumenCompra productos={productos}></ResumenCompra>
        </main>

        <Footer></Footer>
        </>
    )
}

export {CarritoPage}
