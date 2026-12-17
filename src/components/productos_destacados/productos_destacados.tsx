// RESUMEN: sección "Productos destacados" del Home (Figma "1. Inicio").
// Muestra hasta 3 productos: foto, nombre, productor, estrellas y precio. Toda la tarjeta lleva a la ficha del producto.
// Primero pide los que el panel de administración marcó como destacados (GET /productos?destacado=true).
// Si hay menos de 3 marcados, completa con los más vendidos (GET /productos?orden=ventas&limite=5), sin repetir.
// Así la sección siempre muestra 3 tarjetas, como en el Figma.
// Mientras carga, muestra 3 tarjetas "esqueleto".
import "../estilos/estilos.css"
import "../catalogo/tarjeta_producto.css"
import { useEffect, useState } from "react"
import { Link } from "react-router"
import { formatoPrecio } from "../carrito/formato_precio"
import { Estrellas } from "../catalogo/estrellas"
import { EsqueletoTarjetaProducto, EsqueletoTitulo } from "../esqueleto/esqueleto"
import { URL_PRODUCTOS, URL_PROVEEDORES, URL_MAS_VENDIDOS, fotoPrincipal } from "../../datos/api"
import type { ProductoApi, ProductosPaginadosApi, ProveedorApi } from "../../datos/api"

// Las 3 tarjetas "esqueleto" que se ven mientras carga.
const esqueletos = [1, 2, 3]

function Destacados() {
    // Datos que llegan de la API. Empiezan vacíos porque todavía no llegan.
    const [productos, setProductos] = useState<ProductoApi[]>([])
    const [proveedores, setProveedores] = useState<ProveedorApi[]>([])
    // true mientras esperamos a la API.
    const [cargando, setCargando] = useState(true)

    // Al abrir el Home, pedimos los destacados (o los más vendidos) y los proveedores (para el nombre).
    useEffect(() => {
        async function cargarDestacados() {
            try {
                // 1) Los marcados como destacados. "?destacado=true" le pide a la API solo esos.
                const respuestaDestacados = await fetch(URL_PRODUCTOS + "?destacado=true")
                if (!respuestaDestacados.ok) {
                    throw new Error("La solicitud no fue exitosa")
                }
                const datosProductos: ProductoApi[] = await respuestaDestacados.json()

                // 2) Si hay menos de 3, completamos con los más vendidos (saltando los que ya están).
                if (datosProductos.length < 3) {
                    // Con "limite" la respuesta viene paginada: la lista está en ".productos".
                    const respuestaTop = await fetch(URL_MAS_VENDIDOS + "&limite=5")
                    if (respuestaTop.ok) {
                        const paginaTop: ProductosPaginadosApi = await respuestaTop.json()
                        for (const producto of paginaTop.productos) {
                            // "some" revisa si ALGUNO de la lista ya tiene ese id.
                            const yaEsta = datosProductos.some((elegido) => elegido.id === producto.id)
                            if (!yaEsta && datosProductos.length < 3) {
                                datosProductos.push(producto)
                            }
                        }
                    }
                }

                const respuestaProveedores = await fetch(URL_PROVEEDORES)
                if (!respuestaProveedores.ok) {
                    throw new Error("La solicitud no fue exitosa")
                }
                const datosProveedores = await respuestaProveedores.json()

                // slice(0, 3): nos quedamos solo con los 3 primeros.
                setProductos(datosProductos.slice(0, 3))
                setProveedores(datosProveedores)
            } catch (error) {
                // Si falla, la sección simplemente queda vacía (el resto del Home sigue funcionando).
                console.error("Error:", error)
            }
            setCargando(false)   // haya salido bien o mal, ya terminó de cargar
        }
        cargarDestacados()
    }, [])

    // Busca el nombre del proveedor por su id. Si no lo encuentra, devuelve "".
    function nombreProveedor(id: number) {
        const proveedor = proveedores.find((p) => p.id === id)
        if (proveedor) {
            return proveedor.nombre
        }
        return ""
    }

    // Mientras carga: título y 3 tarjetas grises.
    if (cargando) {
        return (
            <section className="contenedor seccion" aria-busy="true">
              <EsqueletoTitulo></EsqueletoTitulo>
              <div className="grilla-productos">
                {esqueletos.map((numero) => (
                  <EsqueletoTarjetaProducto key={numero}></EsqueletoTarjetaProducto>
                ))}
              </div>
            </section>
        )
    }

    // Si ya cargó pero no llegó nada (o la API falló), no dibujamos la sección.
    if (productos.length === 0) {
        return null
    }

    return(
<section className="contenedor seccion">
      <div className="cabecera-seccion">
        <h2>Productos destacados</h2>
      </div>
      <div className="grilla-productos">

        {productos.map((producto) => {
          // La foto principal del producto ("" si todavía no tiene).
          const foto = fotoPrincipal(producto)
          // El precio que se cobra: con descuento si tiene.
          const precio = producto.descuento > 0 ? producto.precioDescuento : producto.precio

          return (
          // En el Home la tarjeta no tiene ♡ ni 🛒 (así está en el Figma): toda ella es un enlace.
          <Link key={producto.id} to={`/producto/${producto.id}`} className="tarjeta-producto">
            <div className="imagen-placeholder foto-producto">
              {/* alt = texto que se lee si la foto no carga (y el que usan los lectores de pantalla) */}
              {foto ? <img src={foto} alt={producto.nombre} /> : "Sin foto"}
            </div>
            <div className="tarjeta-producto-cuerpo">
              <h3>{producto.nombre}</h3>
              <p className="productor">{nombreProveedor(producto.proveedorId)}</p>
              <Estrellas valoracion={producto.valoracion}></Estrellas>
              <p className="precio">{formatoPrecio(precio)}</p>
            </div>
          </Link>
          )
        })}

      </div>
    </section>
    )
}

export {Destacados}
