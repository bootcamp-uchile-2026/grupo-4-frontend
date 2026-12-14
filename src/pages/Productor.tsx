// RESUMEN: perfil de un productor (/productores/:id).
// Pide a la API el productor y sus productos, y muestra su origen y ubicación, sus datos de contacto y sus productos
// (con las mismas tarjetas del catálogo, cada una con sus íconos ♡ favorito y 🛒 carrito).
// Si el productor no existe muestra el error E1 del Figma, y si la API no responde, el error E2.

// useState: para recordar lo que llega de la API. useEffect: para pedirlo al abrir la página.
import { useEffect, useState } from "react"
// useParams lee las partes variables de la dirección. Ej: en "/productores/2" nos da { id: "2" }.
import { Link, useParams } from "react-router"

// Componentes que arman la página. Cada uno es una parte de la pantalla.
import { TarjetaProductoApi } from "../components/catalogo/catalogo"   // la misma tarjeta del catálogo
import { Footer } from "../components/footer/footer"                  // pie de página
import { ErrorNoEncontrada, ErrorConexion } from "../components/aviso_error/aviso_error"  // pantallas de error del Figma
import { URL_PRODUCTOS, URL_PROVEEDORES, fotoPrincipal, ubicacionProductor } from "../datos/api"
import type { ProductoApi, ProveedorApi } from "../datos/api"
import type { AgregarAlCarrito } from "../datos/carrito"
import type { MarcarFavorito } from "../datos/favoritos"
import "../components/catalogo/tarjeta_producto.css"
import "../components/productores/productores.css"

type PaginaProductorProps = {
    onAgregarAlCarrito: AgregarAlCarrito  // viene de App; se la pasamos a cada tarjeta de producto
    favoritos: number[]                   // viene de App: ids de los productos favoritos
    enCarrito: number[]                   // viene de App: ids de los productos que ya están en el carrito
    onFavorito: MarcarFavorito            // viene de App: se llama al apretar el ♡ de una tarjeta
}

function PaginaProductor({ onAgregarAlCarrito, favoritos, onFavorito, enCarrito }: PaginaProductorProps) {
    // "id" sale de la ruta "/productores/:id" definida en App.tsx (llega como texto, ej: "2").
    const { id } = useParams()

    // Lo que llega de la API. null = todavía no llega.
    const [productor, setProductor] = useState<ProveedorApi | null>(null)
    const [productos, setProductos] = useState<ProductoApi[]>([])
    // true mientras esperamos a la API.
    const [cargando, setCargando] = useState(true)
    // true si la API responde que el productor no existe (404, o 400 si el id no es un número).
    const [noEncontrado, setNoEncontrado] = useState(false)
    // true si la API no responde o responde con otro error (ej: 500, sin internet).
    const [errorConexion, setErrorConexion] = useState(false)

    // Pedimos los datos al abrir la página. [id]: si cambia el id, los volvemos a pedir.
    useEffect(() => {
        async function cargarProductor() {
            try {
                // 1) El productor. Si no existe, la API responde 404 (o 400 si el id no es un número).
                const respuestaProductor = await fetch(URL_PROVEEDORES + "/" + id)
                if (respuestaProductor.status === 404 || respuestaProductor.status === 400) {
                    setNoEncontrado(true)
                    setErrorConexion(false)
                    setCargando(false)
                    return
                }
                if (!respuestaProductor.ok) {
                    throw new Error("La solicitud no fue exitosa")
                }
                const datosProductor = await respuestaProductor.json()

                // 2) Solo SUS productos: la API filtra con "?proveedorId=2" (ver Swagger).
                const respuestaProductos = await fetch(URL_PRODUCTOS + "?proveedorId=" + id)
                if (!respuestaProductos.ok) {
                    throw new Error("La solicitud no fue exitosa")
                }
                const datosProductos = await respuestaProductos.json()

                setProductor(datosProductor)
                setProductos(datosProductos)
                setNoEncontrado(false)
                setErrorConexion(false)
            } catch (error) {
                // Llegamos aquí si no hubo respuesta (sin internet) o si la API respondió con error.
                console.error("Error:", error)
                setNoEncontrado(false)
                setErrorConexion(true)
            }
            setCargando(false)
        }
        cargarProductor()
    }, [id])

    // Mientras esperamos a la API.
    if (cargando) {
        return (
            <main className="contenedor">
              <p className="texto-muted">Cargando productor...</p>
            </main>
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

    // Si el id no existe (ej: /productores/99): Figma E1 "No encontramos esta página".
    if (noEncontrado || !productor) {
        return (
            <>
            <main className="contenedor">
              <ErrorNoEncontrada></ErrorNoEncontrada>
            </main>
            <Footer></Footer>
            </>
        )
    }

    // La foto principal del productor ("" si todavía no tiene).
    const foto = fotoPrincipal(productor)

    return(
        <>

        <main className="contenedor">
          <section className="perfil-productor">
            {/* Si tiene foto la mostramos; si no, la primera letra del nombre */}
            <div className="imagen-placeholder avatar-productor" aria-hidden="true">
              {foto ? <img src={foto} alt="" /> : productor.nombre[0]}
            </div>
            <div>
              <p className="texto-eyebrow">Productor</p>
              <h1>{productor.nombre}</h1>
              {/* Origen y ubicación: los mismos que en su tarjeta (solo si los tiene) */}
              {productor.origen && <p className="origen-productor">{productor.origen}</p>}
              {ubicacionProductor(productor) && <p className="ubicacion-productor">{ubicacionProductor(productor)}</p>}
            </div>
          </section>

          <section className="tarjeta-suave historia-productor">
            <h2>Sobre {productor.nombre}</h2>
            <p>{productor.descripcion}</p>
            {/* mailto: abre el programa de correo · tel: abre el marcador en el celular.
                Solo los mostramos si vienen con datos. */}
            {productor.email && <p>✉️ <a href={"mailto:" + productor.email}>{productor.email}</a></p>}
            {productor.telefono && <p>☎️ <a href={"tel:" + productor.telefono}>{productor.telefono}</a></p>}
          </section>

          <section className="productos-productor">
            <h2>Productos de {productor.nombre}</h2>
            {/* Si todavía no tiene productos, avisamos */}
            {productos.length === 0 && <p className="texto-muted">Este productor todavía no tiene productos.</p>}
            <div className="grilla-productos">
              {productos.map((producto) => (
                <TarjetaProductoApi
                  key={producto.id}
                  producto={producto}
                  nombreProveedor={productor.nombre}
                  esFavorito={favoritos.includes(producto.id)}
                  enCarrito={enCarrito.includes(producto.id)}
                  onFavorito={onFavorito}
                  onAgregarAlCarrito={onAgregarAlCarrito}
                ></TarjetaProductoApi>
              ))}
            </div>
          </section>

          <Link to="/productores" className="boton boton-terciario">← Ver todos los productores</Link>
        </main>

        <Footer></Footer>
        </>
    )
}

export {PaginaProductor}
