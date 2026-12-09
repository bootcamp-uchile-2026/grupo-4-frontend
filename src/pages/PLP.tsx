// RESUMEN: catálogo (/catalogo) según el Figma "2. Productos: todos" y "3. Productos: quesos" (filtrado).
// Pide productos, productores y categorías a la API y los muestra filtrados (categoría, productor,
// conservación y disponibilidad), ordenados y de a 9 por página. El stock se pide después, producto por producto. Mientras carga, muestra tarjetas "esqueleto".
// Todo lo elegido (filtros, orden y página) se guarda en la URL.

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
import { URL_PRODUCTOS, URL_PROVEEDORES, URL_CATEGORIAS, URL_STOCK } from "../datos/api"
import type { ProductoApi, ProveedorApi, CategoriaApi, StockApi } from "../datos/api"
import type { AgregarAlCarrito } from "../datos/carrito"
import type { MarcarFavorito } from "../datos/favoritos"

// Cuántos productos se muestran por página (3 filas de 3, como en el Figma).
const PRODUCTOS_POR_PAGINA = 9

// Las 9 tarjetas "esqueleto" que se ven mientras carga. Solo necesitamos algo que recorrer con map.
const esqueletos = [1, 2, 3, 4, 5, 6, 7, 8, 9]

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

    // Datos que llegan de la API. Empiezan vacíos porque todavía no llegan.
    const [productos, setProductos] = useState<ProductoApi[]>([])
    const [proveedores, setProveedores] = useState<ProveedorApi[]>([])
    const [categorias, setCategorias] = useState<CategoriaApi[]>([])
    // true mientras esperamos a la API. Empieza en true: apenas se abre la página ya pedimos los datos.
    const [cargando, setCargando] = useState(true)
    // Mensaje de error si algo falla. "" = no hay error.
    const [error, setError] = useState("")
    // Stock de cada producto. Llega DESPUÉS de los productos, porque hay que pedirlo de a uno.
    const [stocks, setStocks] = useState<StockApi[]>([])
    // true mientras seguimos pidiendo el stock (el catálogo ya se ve, pero el filtro "Disponibilidad" aún no sirve).
    const [cargandoStock, setCargandoStock] = useState(true)

    // useEffect = "haz esto DESPUÉS de dibujar la página".
    // El [] del final significa: hazlo UNA sola vez, cuando la página se abre.
    useEffect(() => {
        // Pide el stock de cada producto, UNO POR UNO (la API no tiene una lista con todos).
        // "for...of" + "await": espera la respuesta de un producto antes de pedir el siguiente.
        async function cargarStock(listaProductos: ProductoApi[]) {
            const encontrados: StockApi[] = []
            for (const producto of listaProductos) {
                try {
                    const respuesta = await fetch(URL_STOCK + "/" + producto.id)
                    // Si la API no tiene stock para ese producto (error 404), lo saltamos: contará como "sin stock".
                    if (respuesta.ok) {
                        const datos = await respuesta.json()
                        encontrados.push(datos)
                    }
                } catch (error) {
                    // Si falla uno, seguimos con los demás (ese producto contará como "sin stock").
                    console.error("Error al pedir stock:", error)
                }
            }
            setStocks(encontrados)       // guardamos todos juntos al final
            setCargandoStock(false)
        }

        // Para usar "await", la función debe estar marcada con "async".
        // useEffect no acepta "async" directo, por eso creamos la función adentro.
        async function cargarCatalogo() {
            try {                                             // "try" = intenta hacer todo esto...
                // 1) Pedimos los productos y esperamos la respuesta.
                const respuestaProductos = await fetch(URL_PRODUCTOS)
                // Si la respuesta no fue exitosa, lanzamos un error (saltamos directo al "catch").
                if (!respuestaProductos.ok) {
                    throw new Error("La solicitud no fue exitosa")
                }
                const datosProductos = await respuestaProductos.json()  // texto JSON → datos

                // 2) Pedimos los proveedores (para el filtro y para el nombre en cada tarjeta).
                const respuestaProveedores = await fetch(URL_PROVEEDORES)
                if (!respuestaProveedores.ok) {
                    throw new Error("La solicitud no fue exitosa")
                }
                const datosProveedores = await respuestaProveedores.json()

                // 3) Pedimos las categorías (para el filtro).
                const respuestaCategorias = await fetch(URL_CATEGORIAS)
                if (!respuestaCategorias.ok) {
                    throw new Error("La solicitud no fue exitosa")
                }
                const datosCategorias = await respuestaCategorias.json()

                // 4) Guardamos todo → React vuelve a dibujar la página.
                setProductos(datosProductos)
                setProveedores(datosProveedores)
                setCategorias(datosCategorias)

                // 5) Ahora pedimos el stock. NO usamos "await" aquí: así el catálogo se muestra
                // de inmediato y el stock llega un poco después (son muchas peticiones).
                cargarStock(datosProductos)
            } catch (error) {
                // ...y si algo falla, entra aquí (la API está caída o no hay internet).
                console.error("Error:", error)
                setError("No pudimos cargar los productos. Intenta más tarde.")
            }
            setCargando(false)                                // 6) haya salido bien o mal, ya terminó de cargar
        }

        cargarCatalogo()                                      // la llamamos
    }, [])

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

    // ¿El producto tiene stock? Busca su stock en la lista; si no está o es 0, no tiene.
    function tieneStock(idProducto: number) {
        const stock = stocks.find((s) => s.productoId === idProducto)
        if (stock) {
            return stock.cantidad > 0
        }
        return false
    }

    // Tipos de conservación que existen en los productos, sin repetir. Ej: ["Ambiente", "Refrigerado"]
    const conservaciones: string[] = []
    for (const producto of productos) {
        if (!conservaciones.includes(producto.tipoConservacion)) {
            conservaciones.push(producto.tipoConservacion)
        }
    }

    // 1) FILTRAR: un producto pasa si cumple LOS CUATRO filtros (categoría, productor, conservación y disponibilidad).
    // Si un filtro no tiene nada elegido, no hace nada (deja pasar todo).
    const productosFiltrados = productos.filter((producto) => {
        const pasaCategoria = categoriasElegidas.length === 0 || categoriasElegidas.includes(producto.categoriaId)
        const pasaProductor = productorElegido === 0 || producto.proveedorId === productorElegido
        const pasaConservacion = conservacionElegida === "" || producto.tipoConservacion === conservacionElegida
        const pasaDisponibilidad = disponibilidadElegida === ""
            || (disponibilidadElegida === "con-stock" && tieneStock(producto.id))
            || (disponibilidadElegida === "sin-stock" && !tieneStock(producto.id))
        return pasaCategoria && pasaProductor && pasaConservacion && pasaDisponibilidad
    })

    // 2) ORDENAR: "sort" cambia la lista original, por eso primero hacemos una copia con [...].
    // sort recibe una función que compara dos productos (a y b):
    //   número negativo → a va primero · número positivo → b va primero
    const productosOrdenados = [...productosFiltrados]
    if (orden === "mejor-evaluados") {
        // Los de más estrellas primero.
        productosOrdenados.sort((a, b) => b.valoracion - a.valoracion)
    } else if (orden === "precio-menor") {
        productosOrdenados.sort((a, b) => a.precio - b.precio)
    } else if (orden === "precio-mayor") {
        productosOrdenados.sort((a, b) => b.precio - a.precio)
    } else if (orden === "nombre") {
        // localeCompare compara textos en orden alfabético (respetando tildes y la ñ)
        productosOrdenados.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
    }

    // 3) PAGINAR: de la lista ordenada tomamos solo los 9 de la página actual.
    // Math.ceil redondea hacia arriba: 11 productos / 9 = 1,2 → 2 páginas. Mínimo 1 página.
    const totalPaginas = Math.max(1, Math.ceil(productosOrdenados.length / PRODUCTOS_POR_PAGINA))
    // Ej: página 2 → desde el producto 9 hasta el 18 (slice no incluye el último).
    const inicio = (pagina - 1) * PRODUCTOS_POR_PAGINA
    const productosVisibles = productosOrdenados.slice(inicio, inicio + PRODUCTOS_POR_PAGINA)

    // Mostramos esqueletos mientras llegan los productos, y también mientras llega el stock
    // SI hay un filtro de disponibilidad elegido (si no, el filtro mostraría resultados equivocados).
    const esperando = cargando || (disponibilidadElegida !== "" && cargandoStock)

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
        conservaciones={conservaciones}
        conservacionElegida={conservacionElegida}
        onCambiarConservacion={cambiarConservacion}
        disponibilidadElegida={disponibilidadElegida}
        onCambiarDisponibilidad={cambiarDisponibilidad}
      ></FiltrosCatalogo>

      <div>
        <CabeceraCatalogo
          cantidad={esperando ? 0 : productosOrdenados.length}
          orden={orden}
          onCambiarOrden={cambiarOrden}
        ></CabeceraCatalogo>

        {/* Si hubo error, mostramos el mensaje */}
        {error && <p className="texto-muted">{error}</p>}
        {/* Si ya cargó, no hubo error y ningún producto pasa los filtros, avisamos */}
        {!esperando && !error && productosOrdenados.length === 0 && (
          <p className="texto-muted">No hay productos con esos filtros.</p>
        )}

        <section className="grilla-productos" aria-label="Productos" aria-busy={esperando}>
        {/* Mientras esperamos a la API: 9 tarjetas "esqueleto" (cuadros grises) */}
        {esperando && esqueletos.map((numero) => (
          <EsqueletoTarjetaProducto key={numero}></EsqueletoTarjetaProducto>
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
            No la mostramos mientras carga, si hubo error o si ningún producto pasa los filtros. */}
        {!esperando && !error && productosOrdenados.length > 0 && (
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
