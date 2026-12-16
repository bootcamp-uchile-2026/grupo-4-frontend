// RESUMEN: ficha de un producto (/producto/:id) según el Figma "4. Ficha de producto".
// Pide a la API el producto, los productores, su categoría y la lista de productos.
// Bajo el nombre van las estrellas y "N reseñas" (campos valoracion y cantidadResenas del producto).
// Muestra la miga de pan, la galería con la información y compra, y "También te puede gustar".
// Mientras carga muestra un "esqueleto" (Figma "4.0 cargando"). Si el producto no existe muestra
// el error E1 del Figma, y si la API no responde, el error E2 ("Algo salió mal"). El ♡ sin sesión abre el modal
// "Inicia sesión para guardar tus favoritos" (Figma "4.1"), que vive en App.
// Debajo de las fotos van las reseñas (Figma 551:52510): se leen y se agregan con la API /resenas.
// Al publicar una, se actualizan las estrellas y el "N reseñas" de arriba sin volver a pedir el producto.

// useState: para recordar lo que llega de la API. useEffect: para pedirlo al abrir la página.
import { useEffect, useState } from "react"
// useParams lee las partes variables de la dirección. Ej: en "/producto/3" nos da { id: "3" }.
import { useParams } from "react-router";
import { Breadscrumbs } from "../components/breadscrumbs/breadcrumbs";
import { Footer } from "../components/footer/footer";
import { GaleriaImagenes } from "../components/galeria imagenes/galeria_imagenes";
import { ResenasProducto } from "../components/ficha_producto/resenas_producto"
import { TarjetaProductoApi } from "../components/catalogo/catalogo"
import { EsqueletoFichaProducto } from "../components/esqueleto/esqueleto"
import { ErrorNoEncontrada, ErrorConexion } from "../components/aviso_error/aviso_error"
import "../components/estilos PDP/estilosPDP.css"
import "../components/catalogo/tarjeta_producto.css"
import { URL_PRODUCTOS, URL_PROVEEDORES, URL_CATEGORIAS } from "../datos/api"
import type { ProductoApi, ProveedorApi } from "../datos/api"
import type { AgregarAlCarrito } from "../datos/carrito"
import type { MarcarFavorito } from "../datos/favoritos"
import type { Usuario } from "../datos/usuario"

// Cuántos productos mostramos en "También te puede gustar" (4, como en el Figma).
const CANTIDAD_RELACIONADOS = 4

type PaginaProductoProps = {
    onAgregarAlCarrito: AgregarAlCarrito  // viene de App; la usa el botón "Agregar al carrito"
    favoritos: number[]                   // viene de App: ids de los productos favoritos
    enCarrito: number[]                   // viene de App: ids de los productos que ya están en el carrito
    onFavorito: MarcarFavorito            // viene de App: se llama al apretar un ♡
    usuario: Usuario | null               // viene de App: quién inició sesión (null = nadie). Lo usan las reseñas
    onCuentaCreada: (usuario: Usuario) => void  // viene de App: guarda al usuario que ingresa desde las reseñas
}

function PaginaProducto({ onAgregarAlCarrito, favoritos, onFavorito, enCarrito, usuario, onCuentaCreada }: PaginaProductoProps) {
    // "id" sale de la ruta "/producto/:id" definida en App.tsx (siempre llega como texto, ej: "3").
    const { id } = useParams()

    // El producto que llega de la API. null = todavía no llega.
    const [producto, setProducto] = useState<ProductoApi | null>(null)
    // Todos los productores (para el de este producto y para las tarjetas de abajo).
    const [proveedores, setProveedores] = useState<ProveedorApi[]>([])
    // Nombre de la categoría para la miga de pan (la API del producto solo trae el id).
    const [nombreCategoria, setNombreCategoria] = useState("")
    // Los productos de "También te puede gustar".
    const [relacionados, setRelacionados] = useState<ProductoApi[]>([])
    // El id del producto que ya terminó de cargar. Si es distinto al de la dirección, estamos cargando.
    // (Así, al pasar a otro producto desde "También te puede gustar", vuelve a salir el esqueleto.)
    const [idCargado, setIdCargado] = useState("")
    const cargando = idCargado !== id
    // true si la API responde que el producto no existe (404, o 400 si el id no es un número).
    const [noEncontrado, setNoEncontrado] = useState(false)
    // true si la API no responde o responde con otro error (ej: 500, sin internet).
    const [errorConexion, setErrorConexion] = useState(false)

    // Pedimos los datos al abrir la página. [id] al final: si cambia el id
    // (ej: apretamos otro producto en "También te puede gustar"), lo volvemos a pedir.
    useEffect(() => {
        // Al cambiar de producto, volvemos arriba de la página.
        window.scrollTo(0, 0)

        async function cargarProducto() {
            try {
                // 1) El producto. Si no existe, la API responde 404 (o 400 si el id no es un número).
                const respuesta = await fetch(URL_PRODUCTOS + "/" + id)
                if (respuesta.status === 404 || respuesta.status === 400) {
                    setNoEncontrado(true)
                    setErrorConexion(false)
                    setIdCargado(id || "")
                    return
                }
                if (!respuesta.ok) {
                    throw new Error("La solicitud no fue exitosa")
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
                setRelacionados(otrosProductos)
                setNoEncontrado(false)
                setErrorConexion(false)
            } catch (error) {
                // Llegamos aquí si no hubo respuesta (sin internet) o si la API respondió con error.
                console.error("Error:", error)
                setNoEncontrado(false)
                setErrorConexion(true)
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

    // Si la API no respondió bien: Figma E2 "Algo salió mal".
    if (errorConexion) {
        return (
            <>
            <main className="contenedor">
              <ErrorConexion></ErrorConexion>
            </main>
            <Footer></Footer>
            </>
        )
    }

    // Si alguien escribe un id que no existe (ej: /producto/99): Figma E1 "No encontramos esta página".
    if (noEncontrado || !producto) {
        return (
            <>
            <main className="contenedor">
              <ErrorNoEncontrada></ErrorNoEncontrada>
            </main>
            <Footer></Footer>
            </>
        )
    }

    // Nombre del productor de una tarjeta de abajo ("" si no está).
    function nombreProveedor(idProveedor: number) {
        const proveedor = buscarProveedor(idProveedor)
        return proveedor ? proveedor.nombre : ""
    }

    // Se llama cuando alguien publica una reseña: sumamos 1 al total y recalculamos el promedio.
    // Ej: 4 reseñas con promedio 4.5 y llega una de 3 estrellas → (4.5 * 4 + 3) / 5 = 4.2
    function sumarResena(estrellas: number) {
        if (!producto) {
            return
        }
        const cantidad = producto.cantidadResenas
        const nuevoPromedio = (producto.valoracion * cantidad + estrellas) / (cantidad + 1)
        // Copiamos el producto ({...producto}) y cambiamos solo esos dos datos
        setProducto({ ...producto, cantidadResenas: cantidad + 1, valoracion: nuevoPromedio })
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
            esFavorito={favoritos.includes(producto.id)}
            onFavorito={onFavorito}
            onAgregarAlCarrito={onAgregarAlCarrito}
        >
            {/* Lo que va aquí adentro, la galería lo dibuja debajo de las fotos */}
            <ResenasProducto
                productoId={producto.id}
                nombreProducto={producto.nombre}
                usuario={usuario}
                onSesionIniciada={onCuentaCreada}
                onResenaCreada={sumarResena}
            ></ResenasProducto>
        </GaleriaImagenes>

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
