// RESUMEN: página "Mi cuenta → Favoritos" (/cuenta/favoritos), según el Figma "C7. Mi cuenta: Favoritos".
// Muestra los productos que el usuario marcó con ♡: foto, nombre, productor, precio,
// "Agregar al carrito" (o "Sin stock", desactivado, si el producto no tiene stock) y el ♡ para quitarlo de la lista.
// Los favoritos son una lista de ids que App pide a la API (GET /usuarios/me/favoritos).
// Con esos ids buscamos los datos de cada producto en la API.
// Mientras carga muestra un esqueleto (Figma "C7.0 cargando"). Sin sesión muestra el ingreso.

// useState: para recordar lo que llega de la API. useEffect: para pedirlo al abrir la página.
import { useEffect, useState } from "react"
// Link es como un <a>, pero cambia de página sin recargar el navegador.
import { Link } from "react-router"
import { MenuLateral } from "../components/cuenta/menu_lateral"     // menú de la izquierda
import { AccesoCuenta } from "../components/cuenta/acceso_cuenta"   // "Crear cuenta" o "Iniciar sesión"
import { Footer } from "../components/footer/footer"                 // pie de página
import { formatoPrecio } from "../components/carrito/formato_precio" // convierte 5000 en "$5.000"
import "../components/cuenta/cuenta.css"
import "../components/esqueleto/esqueleto.css"
import iconoCorazonFavorito from "../assets/iconos/corazon-favorito.svg"
import { URL_PRODUCTOS, URL_PROVEEDORES, fotoPrincipal } from "../datos/api"
import type { ProductoApi, ProveedorApi } from "../datos/api"
import type { AgregarAlCarrito } from "../datos/carrito"
import type { MarcarFavorito } from "../datos/favoritos"
import type { Usuario } from "../datos/usuario"

// Cuántas filas grises mostramos mientras carga.
const FILAS_ESQUELETO = 5

type CuentaFavoritosProps = {
    usuario: Usuario | null                    // null = nadie ha iniciado sesión
    favoritos: number[]                        // ids de los productos favoritos. Ej: [3, 8]
    cargandoFavoritos: boolean                 // true = App todavía espera la lista de la API
    errorFavoritos: boolean                    // true = la API no entregó la lista (ej: la sesión expiró)
    onFavorito: MarcarFavorito                 // viene de App: al apretar el ♡ lo quita de la lista
    onAgregarAlCarrito: AgregarAlCarrito       // viene de App: agrega y muestra el aviso
    onCuentaCreada: (usuario: Usuario) => void // guarda el usuario en App al ingresar
    onCerrarSesion: () => void
}

function CuentaFavoritos({ usuario, favoritos, cargandoFavoritos, errorFavoritos, onFavorito, onAgregarAlCarrito, onCuentaCreada, onCerrarSesion }: CuentaFavoritosProps) {
    // Todos los productos y productores de la API (después filtramos los favoritos).
    const [productos, setProductos] = useState<ProductoApi[]>([])
    const [proveedores, setProveedores] = useState<ProveedorApi[]>([])
    // true mientras esperamos a la API.
    const [cargando, setCargando] = useState(true)
    // true si la API no respondió.
    const [error, setError] = useState(false)

    // Pedimos los datos una sola vez, al abrir la página ([] al final).
    useEffect(() => {
        async function cargarDatos() {
            try {
                const respuestaProductos = await fetch(URL_PRODUCTOS)
                if (!respuestaProductos.ok) {
                    throw new Error("No se pudieron cargar los productos")
                }
                const listaProductos: ProductoApi[] = await respuestaProductos.json()

                // Si fallan los productores, igual mostramos los productos (sin su nombre).
                let listaProveedores: ProveedorApi[] = []
                const respuestaProveedores = await fetch(URL_PROVEEDORES)
                if (respuestaProveedores.ok) {
                    listaProveedores = await respuestaProveedores.json()
                }

                setProductos(listaProductos)
                setProveedores(listaProveedores)
            } catch (error) {
                console.error("Error:", error)
                setError(true)
            } finally {
                // "finally" se ejecuta siempre, haya salido bien o mal.
                setCargando(false)
            }
        }
        cargarDatos()
    }, [])

    // Sin sesión: en vez de la lista mostramos el ingreso (igual que "Mi cuenta").
    if (!usuario) {
        return (
            <>
            <main className="contenedor contenedor-principal-centrado">
              <AccesoCuenta titulo="Inicia sesión para ver tus favoritos" modoInicial="ingresar" onCuentaCreada={onCuentaCreada}></AccesoCuenta>
            </main>
            <Footer></Footer>
            </>
        )
    }

    // Nos quedamos solo con los productos cuyo id está en la lista de favoritos.
    // (Si un favorito ya no existe en la API, simplemente no aparece.)
    const productosFavoritos = productos.filter((producto) => favoritos.includes(producto.id))

    // Nombre del productor de un producto ("" si no lo encontramos).
    function nombreProveedor(idProveedor: number) {
        const proveedor = proveedores.find((p) => p.id === idProveedor)
        return proveedor ? proveedor.nombre : ""
    }

    // Se ve el esqueleto mientras llegan los productos O la lista de favoritos.
    const mostrarCargando = cargando || cargandoFavoritos

    // Arma la lista de números [0, 1, 2, 3, 4] para dibujar las filas del esqueleto con map.
    const filasEsqueleto: number[] = []
    for (let numero = 0; numero < FILAS_ESQUELETO; numero++) {
        filasEsqueleto.push(numero)
    }

    return (
        <>
        <main className="contenedor contenedor-perfil">
          <MenuLateral paginaActual="favoritos" usuario={usuario} onCerrarSesion={onCerrarSesion}></MenuLateral>

          <section className="panel-contenido">
            {/* Título y enlace "Ver todos los productos" en la misma línea */}
            <div className="encabezado-favoritos">
              <h1>Favoritos</h1>
              <Link to="/catalogo" className="enlace-favoritos">Ver todos los productos</Link>
            </div>

            {/* 1) Cargando: filas grises (Figma "C7.0") */}
            {mostrarCargando && (
              <div className="lista-favoritos" aria-busy="true" aria-label="Cargando favoritos">
                {filasEsqueleto.map((numero) => (
                  <div key={numero} className="fila-favorito">
                    <span className="esqueleto foto-favorito"></span>
                    <div className="textos-favorito">
                      <span className="esqueleto esqueleto-linea" style={{ width: "206px" }}></span>
                      <span className="esqueleto esqueleto-linea" style={{ width: "119px" }}></span>
                      <span className="esqueleto esqueleto-linea" style={{ width: "48px" }}></span>
                    </div>
                    {/* Botón "Agregar al carrito" y círculo del ♡, como en el Figma */}
                    <span className="esqueleto esqueleto-boton-favorito"></span>
                    <span className="esqueleto esqueleto-circulo"></span>
                  </div>
                ))}
              </div>
            )}

            {/* 2) La API no respondió: no llegaron los productos, o no llegó la lista de favoritos */}
            {!mostrarCargando && error && (
              <p className="texto-muted">No pudimos cargar tus favoritos. Intenta de nuevo en un rato.</p>
            )}
            {!mostrarCargando && !error && errorFavoritos && (
              <p className="texto-muted">No pudimos cargar tus favoritos. Si tu sesión expiró, cierra sesión y vuelve a ingresar.</p>
            )}

            {/* 3) No tiene favoritos (el Figma no tiene esta pantalla: usamos un mensaje simple) */}
            {!mostrarCargando && !error && !errorFavoritos && productosFavoritos.length === 0 && (
              <div className="tarjeta-base sin-favoritos">
                <h2>Aún no tienes favoritos</h2>
                <p className="texto-muted">Toca el ♡ de un producto para guardarlo aquí.</p>
                <Link to="/catalogo" className="boton boton-primario">Explorar productos</Link>
              </div>
            )}

            {/* 4) La lista de favoritos */}
            {!mostrarCargando && !error && !errorFavoritos && productosFavoritos.length > 0 && (
              <ul className="lista-favoritos">
                {productosFavoritos.map((producto) => {
                    const foto = fotoPrincipal(producto)
                    // Si tiene descuento se cobra el precio rebajado (igual que en el catálogo).
                    const precio = producto.descuento > 0 ? producto.precioDescuento : producto.precio
                    const productor = nombreProveedor(producto.proveedorId)

                    return (
                      <li key={producto.id} className="fila-favorito">
                        <Link to={`/producto/${producto.id}`} className="foto-favorito imagen-placeholder">
                          {foto ? <img src={foto} alt={producto.nombre} /> : "Sin foto"}
                        </Link>

                        <div className="textos-favorito">
                          <Link to={`/producto/${producto.id}`} className="nombre-favorito">{producto.nombre}</Link>
                          <p className="productor-favorito">{productor}</p>
                          <p className="precio-favorito">{formatoPrecio(precio)}</p>
                        </div>

                        {/* Agrega 1 unidad; App muestra el aviso "Agregado al carrito".
                            Sin stock: desactivado y dice "Sin stock" (la API no deja guardarlo en el carrito). */}
                        <button
                          type="button"
                          className="boton boton-primario boton-sm"
                          disabled={!producto.disponible}
                          onClick={() => onAgregarAlCarrito(producto, productor, 1)}
                        >
                          {producto.disponible ? "Agregar al carrito" : "Sin stock"}
                        </button>

                        {/* ♡: como ya es favorito, apretarlo lo saca de la lista */}
                        <button
                          type="button"
                          className="boton-quitar-favorito"
                          aria-label={"Quitar " + producto.nombre + " de favoritos"}
                          onClick={() => onFavorito(producto.id)}
                        >
                          <img src={iconoCorazonFavorito} alt="" />
                        </button>
                      </li>
                    )
                })}
              </ul>
            )}
          </section>
        </main>
        <Footer></Footer>
        </>
    )
}

export {CuentaFavoritos}
