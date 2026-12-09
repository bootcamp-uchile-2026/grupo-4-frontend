// RESUMEN: ficha de un producto (/producto/:id) según el Figma "4. Ficha de producto".
// Pide a la API el producto, los productores, su categoría, las reseñas y la lista de productos.
// Muestra la miga de pan, la galería con la información y compra, y "También te puede gustar".
// Mientras carga muestra un "esqueleto" (Figma "4.0 cargando"). El ♡ sin sesión abre el modal
// "Inicia sesión para guardar tus favoritos" (Figma "4.1"), que vive en App.

// useState: para recordar lo que llega de la API. useEffect: para pedirlo al abrir la página.
import { useEffect, useState } from "react"
// useParams lee las partes variables de la dirección. Ej: en "/producto/3" nos da { id: "3" }.
import { Link, useParams } from "react-router";
import { Breadscrumbs } from "../components/breadscrumbs/breadcrumbs";
import { Footer } from "../components/footer/footer";
import { GaleriaImagenes } from "../components/galeria imagenes/galeria_imagenes";
import { TarjetaProductoApi } from "../components/catalogo/catalogo"
import { EsqueletoFichaProducto } from "../components/esqueleto/esqueleto"
import "../components/estilos PDP/estilosPDP.css"
import "../components/catalogo/tarjeta_producto.css"
import { URL_PRODUCTOS, URL_PROVEEDORES, URL_CATEGORIAS, URL_RESENAS } from "../datos/api"
import type { ProductoApi, ProveedorApi, ResenaApi } from "../datos/api"
import type { AgregarAlCarrito } from "../datos/carrito"
import type { MarcarFavorito } from "../datos/favoritos"

// Cuántos productos mostramos en "También te puede gustar" (4, como en el Figma).
const CANTIDAD_RELACIONADOS = 4

type PaginaProductoProps = {
    onAgregarAlCarrito: AgregarAlCarrito  // viene de App; la usa el botón "Agregar al carrito"
    favoritos: number[]                   // viene de App: ids de los productos favoritos
    enCarrito: number[]                   // viene de App: ids de los productos que ya están en el carrito
    onFavorito: MarcarFavorito            // viene de App: se llama al apretar un ♡
}

function PaginaProducto({ onAgregarAlCarrito, favoritos, onFavorito, enCarrito }: PaginaProductoProps) {
    // "id" sale de la ruta "/producto/:id" definida en App.tsx (siempre llega como texto, ej: "3").
    const { id } = useParams()

    // El producto que llega de la API. null = todavía no llega.
    const [producto, setProducto] = useState<ProductoApi | null>(null)
    // Todos los productores (para el de este producto y para las tarjetas de abajo).
    const [proveedores, setProveedores] = useState<ProveedorApi[]>([])
    // Nombre de la categoría para la miga de pan (la API del producto solo trae el id).
    const [nombreCategoria, setNombreCategoria] = useState("")
    // Las reseñas de ESTE producto.
    const [resenas, setResenas] = useState<ResenaApi[]>([])
    // Los productos de "También te puede gustar".
    const [relacionados, setRelacionados] = useState<ProductoApi[]>([])
    // El id del producto que ya terminó de cargar. Si es distinto al de la dirección, estamos cargando.
    // (Así, al pasar a otro producto desde "También te puede gustar", vuelve a salir el esqueleto.)
    const [idCargado, setIdCargado] = useState("")
    const cargando = idCargado !== id
    // true si la API responde que el producto no existe (404) o si algo falla.
    const [noEncontrado, setNoEncontrado] = useState(false)

    // Pedimos los datos al abrir la página. [id] al final: si cambia el id
    // (ej: apretamos otro producto en "También te puede gustar"), lo volvemos a pedir.
    useEffect(() => {
        // Al cambiar de producto, volvemos arriba de la página.
        window.scrollTo(0, 0)

        async function cargarProducto() {
            try {
                // 1) El producto. Si no existe, la API responde 404.
                const respuesta = await fetch(URL_PRODUCTOS + "/" + id)
                if (!respuesta.ok) {
                    throw new Error("Producto no encontrado")
                }
                const datos: ProductoApi = await respuesta.json()

                // 2) Lo demás. Si algo falla, queda vacío pero la página igual se muestra.
                let listaProveedores: ProveedorApi[] = []
                const respuestaProveedores = await fetch(URL_PROVEEDORES)
                if (respuestaProveedores.ok) {
                    listaProveedores = await respuestaProveedores.json()
                }

                let categoria = ""
                const respuestaCategoria = await fetch(URL_CATEGORIAS + "/" + datos.categoriaId)
                if (respuestaCategoria.ok) {
                    const datosCategoria = await respuestaCategoria.json()
                    categoria = datosCategoria.nombre
                }

                // La API trae TODAS las reseñas: nos quedamos con las de este producto.
                let resenasProducto: ResenaApi[] = []
                const respuestaResenas = await fetch(URL_RESENAS)
                if (respuestaResenas.ok) {
                    const todasLasResenas: ResenaApi[] = await respuestaResenas.json()
                    resenasProducto = todasLasResenas.filter((resena) => resena.productoId === datos.id)
                }

                // "También te puede gustar": primero los de la misma categoría, después los demás.
                // En los dos casos sacamos el producto que estamos viendo.
                let otrosProductos: ProductoApi[] = []
                const respuestaProductos = await fetch(URL_PRODUCTOS)
                if (respuestaProductos.ok) {
                    const todos: ProductoApi[] = await respuestaProductos.json()
                    const mismaCategoria = todos.filter((p) => p.id !== datos.id && p.categoriaId === datos.categoriaId)
                    const otraCategoria = todos.filter((p) => p.id !== datos.id && p.categoriaId !== datos.categoriaId)
                    // slice(0, 4): nos quedamos con los 4 primeros.
                    otrosProductos = [...mismaCategoria, ...otraCategoria].slice(0, CANTIDAD_RELACIONADOS)
                }

                setProducto(datos)
                setProveedores(listaProveedores)
                setNombreCategoria(categoria)
                setResenas(resenasProducto)
                setRelacionados(otrosProductos)
                setNoEncontrado(false)
            } catch (error) {
                console.error("Error:", error)
                setNoEncontrado(true)
            }
            // Haya salido bien o mal, este id ya terminó de cargar. "|| ''": por si id viniera vacío.
            setIdCargado(id || "")
        }
        cargarProducto()
    }, [id])

    // Busca el productor por su id. Si no está, devuelve null.
    function buscarProveedor(idProveedor: number) {
        const proveedor = proveedores.find((p) => p.id === idProveedor)
        if (proveedor) {
            return proveedor
        }
        return null
    }

    // Mientras esperamos a la API: el esqueleto (cuadros grises con la forma de la ficha).
    if (cargando) {
        return (
            <>
            <main className="contenedor" aria-busy="true">
              <EsqueletoFichaProducto></EsqueletoFichaProducto>
            </main>
            <Footer></Footer>
            </>
        )
    }

    // Si alguien escribe un id que no existe (ej: /producto/99), mostramos un aviso.
    if (noEncontrado || !producto) {
        return (
            <>
            <main className="contenedor">
              <h1>Producto no encontrado</h1>
              <p>El producto que buscas no existe o ya no está disponible.</p>
              <Link to="/catalogo" className="boton boton-primario">Ver todos los productos</Link>
            </main>
            <Footer></Footer>
            </>
        )
    }

    // Promedio de estrellas de las reseñas: sumamos todas y dividimos por cuántas son.
    // (La API manda "valoracion" en 0, así que lo calculamos aquí. Si no hay reseñas, queda 0.)
    let sumaEstrellas = 0
    for (const resena of resenas) {
        sumaEstrellas = sumaEstrellas + resena.estrellas
    }
    const promedio = resenas.length > 0 ? sumaEstrellas / resenas.length : producto.valoracion

    // Nombre del productor de una tarjeta de abajo ("" si no está).
    function nombreProveedor(idProveedor: number) {
        const proveedor = buscarProveedor(idProveedor)
        return proveedor ? proveedor.nombre : ""
    }

    return(
        <>
        <main className="contenedor">
        <Breadscrumbs nombre={producto.nombre} categoria={nombreCategoria} categoriaId={producto.categoriaId}></Breadscrumbs>
        {/* key={producto.id}: si cambiamos de producto, React crea la galería de nuevo
            y la cantidad y la foto elegida vuelven al inicio */}
        <GaleriaImagenes
            key={producto.id}
            producto={producto}
            productor={buscarProveedor(producto.proveedorId)}
            valoracion={promedio}
            cantidadResenas={resenas.length}
            esFavorito={favoritos.includes(producto.id)}
            onFavorito={onFavorito}
            onAgregarAlCarrito={onAgregarAlCarrito}
        ></GaleriaImagenes>

        {/* Solo mostramos la sección si hay otros productos */}
        {relacionados.length > 0 && (
          <section className="relacionados-ficha">
            <h2>También te puede gustar</h2>
            <div className="grilla-relacionados">
              {relacionados.map((otro) => (
                <TarjetaProductoApi
                  key={otro.id}
                  producto={otro}
                  nombreProveedor={nombreProveedor(otro.proveedorId)}
                  esFavorito={favoritos.includes(otro.id)}
                  enCarrito={enCarrito.includes(otro.id)}
                  onFavorito={onFavorito}
                  onAgregarAlCarrito={onAgregarAlCarrito}
                ></TarjetaProductoApi>
              ))}
            </div>
          </section>
        )}
        </main>
        <Footer></Footer>
        </>
    )
}

export {PaginaProducto}
