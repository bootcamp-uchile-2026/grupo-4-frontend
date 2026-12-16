// RESUMEN: catálogo (/catalogo) según el Figma "2. Productos: todos" y "3. Productos: quesos" (filtrado).
// Pide productores y categorías a la API (para los filtros) y los productos DE A UNA PÁGINA:
// la API filtra (categoría, productor, conservación y disponibilidad), ordena y devuelve solo 9
// (GET /productos?pagina=2&limite=9&orden=precio_asc...). Mientras carga, muestra tarjetas "esqueleto".
// Excepción: la API acepta UNA sola categoría. Si marcan 2 o más, pedimos todos los productos con los
// otros filtros y separamos las categorías y la página aquí en el navegador (como se hacía antes).
// Todo lo elegido (filtros, orden y página) se guarda en la URL.
// Si la API no responde, muestra el error E2 del Figma ("Algo salió mal") en vez del catálogo.

// useState: para recordar datos (productos, proveedores, si está cargando, si hubo error).
// useEffect: para llamar a la API apenas se abre la página.
import { useEffect, useState } from "react"
// useSearchParams lee y cambia lo que va después del "?" en la dirección.
// Ej: en "/catalogo?categoria=1&productor=2&conservacion=Ambiente&disponibilidad=con-stock&orden=precio-menor&pagina=2"
import { useSearchParams } from "react-router"
import { CabeceraCatalogo, TarjetaProductoApi } from "../components/catalogo/catalogo"
import { FiltrosCatalogo } from "../components/catalogo/filtros"
import { Paginacion } from "../components/catalogo/paginacion"
import { EsqueletoTarjetaProducto } from "../components/esqueleto/esqueleto"
import "../components/estilosPLP/estilosPLP.css"
import { Footer } from "../components/footer/footer"
import { ErrorConexion } from "../components/aviso_error/aviso_error"
import { URL_PRODUCTOS, URL_PROVEEDORES, URL_CATEGORIAS } from "../datos/api"
import type { ProductoApi, ProductosPaginadosApi, ProveedorApi, CategoriaApi } from "../datos/api"
import type { AgregarAlCarrito } from "../datos/carrito"
import type { MarcarFavorito } from "../datos/favoritos"

// Cuántos productos se muestran por página (3 filas de 3, como en el Figma).
const PRODUCTOS_POR_PAGINA = 9

// Las 9 tarjetas "esqueleto" que se ven mientras carga. Solo necesitamos algo que recorrer con map.
const esqueletos = [1, 2, 3, 4, 5, 6, 7, 8, 9]

// Tipos de conservación que acepta la API (sacados de Swagger). Antes los sacábamos de los productos,
// pero ahora solo llegan los de una página y podrían faltar algunos.
const CONSERVACIONES = ["Ambiente", "Refrigerado", "Congelado"]

// Traduce el orden de nuestra URL al nombre que usa la API (Swagger, parámetro "orden").
// Ej: "precio-menor" → "precio_asc". Ojo: la API ordena por el precio CON descuento (el que se ve en la tarjeta).
function ordenParaApi(orden: string) {
    if (orden === "precio-menor") {
        return "precio_asc"
    }
    if (orden === "precio-mayor") {
        return "precio_desc"
    }
    if (orden === "nombre") {
        return "nombre_asc"
    }
    return "valoracion"   // "mejor-evaluados" (el de por defecto)
}

// Arma la dirección para pedir los productos a la API con los filtros elegidos.
// Ej: ".../productos?orden=valoracion&categoriaId=1&pagina=2&limite=9"
function direccionProductos(categoriasElegidas: number[], productor: number, conservacion: string, disponibilidad: string, orden: string, pagina: number) {
    const filtros = new URLSearchParams()
    filtros.set("orden", ordenParaApi(orden))
    // Igual que en la URL del catálogo: 0 y "" significan "todos", así que no se mandan.
    if (productor !== 0) {
        filtros.set("proveedorId", String(productor))
    }
    if (conservacion !== "") {
        filtros.set("tipoConservacion", conservacion)
    }
    if (disponibilidad === "con-stock") {
        filtros.set("disponible", "true")
    }
    if (disponibilidad === "sin-stock") {
        filtros.set("disponible", "false")
    }
    // Con 0 o 1 categoría, la API hace todo: filtra y nos da solo la página pedida.
    // Con 2 o más no mandamos ni categoría ni página: llega la lista completa y la separamos nosotros.
    if (categoriasElegidas.length <= 1) {
        if (categoriasElegidas.length === 1) {
            filtros.set("categoriaId", String(categoriasElegidas[0]))
        }
        filtros.set("pagina", String(pagina))
        filtros.set("limite", String(PRODUCTOS_POR_PAGINA))
    }
    return URL_PRODUCTOS + "?" + filtros.toString()
}

type PaginaCatalogoProps = {
    onAgregarAlCarrito: AgregarAlCarrito  // viene de App; se la pasamos a cada tarjeta de producto
    favoritos: number[]                   // viene de App: ids de los productos favoritos
    enCarrito: number[]                   // viene de App: ids de los productos que ya están en el carrito
    onFavorito: MarcarFavorito            // viene de App: se llama al apretar el ♡ de una tarjeta
}

function PaginaCatalogo({ onAgregarAlCarrito, favoritos, onFavorito, enCarrito }: PaginaCatalogoProps) {
    // Los filtros, el orden y la página NO viven en useState: viven en la dirección (la URL).
    // Así se mantienen al ir a un producto y volver atrás, y se pueden compartir con un link.
    const [parametros, setParametros] = useSearchParams()

    // Los valores de la URL siempre son texto ("1"), así que los pasamos a número.
    // getAll("categoria") devuelve TODOS los valores con ese nombre. Ej: "?categoria=1&categoria=3" → [1, 3]
    // (así llegan los links del Home y de la ficha de producto).
    const categoriasElegidas = parametros.getAll("categoria").map((id) => Number(id))
    // get() devuelve un solo valor, o null si no está. Number(null) da 0 → 0 = "todos los productores".
    const productorElegido = Number(parametros.get("productor"))
    // || "": si no está en la URL, usamos texto vacío (= todas las conservaciones).
    const conservacionElegida = parametros.get("conservacion") || ""
    // "con-stock", "sin-stock" o "" (= todos, no filtra por stock).
    const disponibilidadElegida = parametros.get("disponibilidad") || ""
    // Si no hay orden en la URL, usamos "mejor-evaluados" (el del Figma).
    const orden = parametros.get("orden") || "mejor-evaluados"
    // Si no hay página en la URL, estamos en la 1.
    const pagina = Number(parametros.get("pagina")) || 1

    // ¿Marcaron 2 o más categorías? Entonces la API no puede filtrarlas (ver direccionProductos).
    const variasCategorias = categoriasElegidas.length > 1
    // La dirección para pedir los productos con todo lo elegido. Cambia cada vez que cambia un filtro, el orden o la página.
    const direccion = direccionProductos(categoriasElegidas, productorElegido, conservacionElegida, disponibilidadElegida, orden, pagina)

    // Datos que llegan de la API. Empiezan vacíos porque todavía no llegan.
    const [productos, setProductos] = useState<ProductoApi[]>([])     // los de la página (o todos, si hay varias categorías)
    const [totalProductos, setTotalProductos] = useState(0)            // cuántos cumplen los filtros, en todas las páginas
    const [proveedores, setProveedores] = useState<ProveedorApi[]>([])
    const [categorias, setCategorias] = useState<CategoriaApi[]>([])
    // De qué dirección son los productos que tenemos guardados ("" = todavía ninguna).
    const [direccionCargada, setDireccionCargada] = useState("")
    // Mensaje de error si algo falla. "" = no hay error.
    const [error, setError] = useState("")

    // Si los productos guardados son de OTRA dirección (o aún no llega ninguna), todavía estamos cargando.
    // Así, al cambiar un filtro o de página, se ven los esqueletos hasta que llegue la respuesta nueva.
    const cargando = direccionCargada !== direccion

    // 1) Productores y categorías (para los filtros y el nombre en cada tarjeta).
    // El [] del final significa: hazlo UNA sola vez, cuando la página se abre.
    useEffect(() => {
        // Para usar "await", la función debe estar marcada con "async".
        // useEffect no acepta "async" directo, por eso creamos la función adentro.
        async function cargarFiltros() {
            try {                                             // "try" = intenta hacer todo esto...
                const respuestaProveedores = await fetch(URL_PROVEEDORES)
                // Si la respuesta no fue exitosa, lanzamos un error (saltamos directo al "catch").
                if (!respuestaProveedores.ok) {
                    throw new Error("La solicitud no fue exitosa")
                }
                const datosProveedores = await respuestaProveedores.json()  // texto JSON → datos

                const respuestaCategorias = await fetch(URL_CATEGORIAS)
                if (!respuestaCategorias.ok) {
                    throw new Error("La solicitud no fue exitosa")
                }
                const datosCategorias = await respuestaCategorias.json()

                // Guardamos todo → React vuelve a dibujar la página.
                setProveedores(datosProveedores)
                setCategorias(datosCategorias)
            } catch (error) {
                // ...y si algo falla, entra aquí (la API está caída o no hay internet).
                console.error("Error:", error)
                setError("No pudimos cargar los productos. Intenta más tarde.")
            }
        }

        cargarFiltros()                                       // la llamamos
    }, [])

    // 2) Los productos. El [direccion] del final significa: hazlo al abrir la página
    // y DE NUEVO cada vez que cambie la dirección (otro filtro, otro orden u otra página).
    useEffect(() => {
        // "vigente" pasa a false si la dirección cambia antes de que llegue la respuesta
        // (ej: apretaron "Siguiente" dos veces seguidas). Así no mostramos una página vieja.
        let vigente = true

        async function cargarProductos() {
            try {
                const respuesta = await fetch(direccion)
                if (!respuesta.ok) {
                    throw new Error("La solicitud no fue exitosa")
                }
                const datos = await respuesta.json()
                if (!vigente) {
                    return                                    // ya pidieron otra cosa: ignoramos esta respuesta
                }
                // Si pedimos una página, la API responde { productos, total, ... }.
                // Si no (varias categorías), responde la lista completa.
                if (datos.productos) {
                    const pagina: ProductosPaginadosApi = datos
                    setProductos(pagina.productos)
                    setTotalProductos(pagina.total)
                } else {
                    const todos: ProductoApi[] = datos
                    setProductos(todos)
                    setTotalProductos(todos.length)
                }
                setDireccionCargada(direccion)                // ya llegó: deja de mostrar esqueletos
            } catch (error) {
                if (vigente) {
                    console.error("Error:", error)
                    setError("No pudimos cargar los productos. Intenta más tarde.")
                }
            }
        }

        cargarProductos()

        // Esto corre cuando la dirección cambia (o al salir de la página): la respuesta anterior ya no sirve.
        return () => {
            vigente = false
        }
    }, [direccion])

    // Escribe en la URL los filtros y el orden que le pasemos.
    // OJO: no escribe la página, así que cualquier cambio de filtro u orden vuelve a la página 1.
    function actualizarUrl(categoriasUrl: number[], productor: number, conservacion: string, disponibilidad: string, nuevoOrden: string) {
        const nuevos = new URLSearchParams()
        for (const id of categoriasUrl) {
            nuevos.append("categoria", String(id))  // la URL guarda texto, por eso String(id)
        }
        // Solo escribimos lo que tiene un valor elegido (0 y "" significan "todos").
        if (productor !== 0) {
            nuevos.set("productor", String(productor))
        }
        if (conservacion !== "") {
            nuevos.set("conservacion", conservacion)
        }
        if (disponibilidad !== "") {
            nuevos.set("disponibilidad", disponibilidad)
        }
        // "mejor-evaluados" es el orden por defecto: no hace falta escribirlo en la URL.
        if (nuevoOrden !== "mejor-evaluados") {
            nuevos.set("orden", nuevoOrden)
        }
        setParametros(nuevos)
    }

    // Marca o desmarca una categoría (usamos su id):
    // si ya estaba en la lista, la sacamos; si no estaba, la agregamos.
    function cambiarCategoria(id: number) {
        let nuevas
        if (categoriasElegidas.includes(id)) {
            nuevas = categoriasElegidas.filter((c) => c !== id)
        } else {
            nuevas = [...categoriasElegidas, id]
        }
        actualizarUrl(nuevas, productorElegido, conservacionElegida, disponibilidadElegida, orden)
    }

    // "Todos": deja la lista de categorías vacía (= se ven todas).
    function todasLasCategorias() {
        actualizarUrl([], productorElegido, conservacionElegida, disponibilidadElegida, orden)
    }

    function cambiarProductor(id: number) {
        actualizarUrl(categoriasElegidas, id, conservacionElegida, disponibilidadElegida, orden)
    }

    function cambiarConservacion(tipo: string) {
        actualizarUrl(categoriasElegidas, productorElegido, tipo, disponibilidadElegida, orden)
    }

    function cambiarDisponibilidad(disponibilidad: string) {
        actualizarUrl(categoriasElegidas, productorElegido, conservacionElegida, disponibilidad, orden)
    }

    // Cambia el orden (lo llama el selector "Ordenar").
    function cambiarOrden(nuevoOrden: string) {
        actualizarUrl(categoriasElegidas, productorElegido, conservacionElegida, disponibilidadElegida, nuevoOrden)
    }

    // Cambia de página: copiamos lo que ya hay en la URL y solo cambiamos "pagina".
    function cambiarPagina(nueva: number) {
        const nuevos = new URLSearchParams(parametros)
        nuevos.set("pagina", String(nueva))
        setParametros(nuevos)
        // Volvemos arriba para ver la nueva página desde el principio.
        window.scrollTo(0, 0)
    }

    // Busca el nombre del proveedor por su id. Si todavía no llega (o no existe), devuelve "".
    function nombreProveedor(id: number) {
        const proveedor = proveedores.find((p) => p.id === id)
        if (proveedor) {
            return proveedor.nombre
        }
        return ""
    }

    // Qué productos se ven y cuántos hay en total (para el texto "11 productos" y las páginas).
    let productosVisibles = productos
    let cantidad = totalProductos
    if (variasCategorias) {
        // La API nos dio TODOS los que cumplen los otros filtros, ya ordenados.
        // Dejamos solo los de las categorías marcadas...
        const deLasCategorias = productos.filter((producto) => categoriasElegidas.includes(producto.categoriaId))
        cantidad = deLasCategorias.length
        // ...y tomamos los 9 de la página actual. Ej: página 2 → del producto 9 al 18 (slice no incluye el último).
        const inicio = (pagina - 1) * PRODUCTOS_POR_PAGINA
        productosVisibles = deLasCategorias.slice(inicio, inicio + PRODUCTOS_POR_PAGINA)
    }
    // Math.ceil redondea hacia arriba: 11 productos / 9 = 1,2 → 2 páginas. Mínimo 1 página.
    const totalPaginas = Math.max(1, Math.ceil(cantidad / PRODUCTOS_POR_PAGINA))

    // Si la API no respondió bien: en vez de la página, el Figma E2 "Algo salió mal".
    if (error) {
        return (
            <>
            <main className="contenedor">
              <ErrorConexion></ErrorConexion>
            </main>
            <Footer></Footer>
            </>
        )
    }

    // Mostramos esqueletos mientras llegan los productos.
    const esperando = cargando

    return(
    <>
    <main className="contenedor">
    {/* El Figma no muestra un título, pero la página necesita un h1 para los lectores de pantalla */}
    <h1 className="sr-only">Productos</h1>
    <div className="contenedor-catalogo">
      <FiltrosCatalogo
        categorias={categorias}
        categoriasElegidas={categoriasElegidas}
        onCambiarCategoria={cambiarCategoria}
        onTodasLasCategorias={todasLasCategorias}
        proveedores={proveedores}
        productorElegido={productorElegido}
        onCambiarProductor={cambiarProductor}
        conservaciones={CONSERVACIONES}
        conservacionElegida={conservacionElegida}
        onCambiarConservacion={cambiarConservacion}
        disponibilidadElegida={disponibilidadElegida}
        onCambiarDisponibilidad={cambiarDisponibilidad}
      ></FiltrosCatalogo>

      <div>
        <CabeceraCatalogo
          cantidad={esperando ? 0 : cantidad}
          orden={orden}
          onCambiarOrden={cambiarOrden}
          cargando={esperando}
        ></CabeceraCatalogo>

        {/* Si ya cargó y ningún producto pasa los filtros, avisamos */}
        {!esperando && cantidad === 0 && (
          <p className="texto-muted">No hay productos con esos filtros.</p>
        )}

        <section className="grilla-productos" aria-label="Productos" aria-busy={esperando}>
        {/* Mientras esperamos a la API: 9 tarjetas "esqueleto" (cuadros grises) */}
        {esperando && esqueletos.map((numero) => (
          <EsqueletoTarjetaProducto key={numero} conBotones={true}></EsqueletoTarjetaProducto>
        ))}
        {/* Una tarjeta por cada producto de esta página */}
        {!esperando && productosVisibles.map((producto) => (
          <TarjetaProductoApi
            key={producto.id}
            producto={producto}
            nombreProveedor={nombreProveedor(producto.proveedorId)}
            esFavorito={favoritos.includes(producto.id)}
            enCarrito={enCarrito.includes(producto.id)}
            onFavorito={onFavorito}
            onAgregarAlCarrito={onAgregarAlCarrito}
          ></TarjetaProductoApi>
        ))}
        </section>

        {/* La paginación se muestra siempre que haya productos, aunque sea 1 sola página
            (como en el Figma "3. Productos: quesos": "Página 1 de 1" con los dos botones desactivados).
            No la mostramos mientras carga ni si ningún producto pasa los filtros. */}
        {!esperando && cantidad > 0 && (
          <Paginacion pagina={pagina} totalPaginas={totalPaginas} onCambiarPagina={cambiarPagina}></Paginacion>
        )}
      </div>
    </div>
    </main>
    <Footer></Footer>
    </>
    )
}

export {PaginaCatalogo}
