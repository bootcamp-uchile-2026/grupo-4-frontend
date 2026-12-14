// useState: para recordar la lista de categorías, si está cargando y si hubo error.
// useEffect: para llamar a la API apenas se abre la página.
import { useEffect, useState } from "react"
import { Footer } from "../components/footer/footer"
import { ErrorConexion } from "../components/aviso_error/aviso_error"
import { URL_CATEGORIAS } from "../datos/api"
import type { CategoriaApi } from "../datos/api"
import "../components/Header/header.css"

// RESUMEN: página pública /categorias: muestra la lista de categorías de la API.
// Si la API no responde, muestra el error E2 del Figma ("Algo salió mal").
// Crear, editar y eliminar categorías se hace en el panel (/admin/categorias), porque necesita token de ADMIN.
function PaginaCategorias() {
    // Categorías que llegan de la API. Empieza vacía: todavía no llegan.
    const [categorias, setCategorias] = useState<CategoriaApi[]>([])
    // true mientras esperamos a la API. Empieza en true: apenas se abre la página ya pedimos los datos.
    const [cargando, setCargando] = useState(true)
    // Mensaje de error si la API falla. "" = sin error.
    const [error, setError] = useState("")

    // Al abrir la página, pedimos la lista (GET).
    // El [] del final significa: hazlo UNA sola vez, cuando la página se abre.
    useEffect(() => {
        async function cargarCategorias() {
            try {                                         // "try" = intenta hacer todo esto...
                const respuesta = await fetch(URL_CATEGORIAS)   // 1) le pedimos los datos a la API
                if (!respuesta.ok) {
                    throw new Error("La solicitud no fue exitosa")
                }
                const datos = await respuesta.json()      // 2) texto JSON → datos
                setCategorias(datos)                      // 3) guardamos la lista → React la dibuja
            } catch (error) {
                // ...y si algo falla, entra aquí: no hay internet o la API está caída.
                console.error("Error:", error)
                setError("No pudimos cargar las categorías. Intenta más tarde.")
            }
            setCargando(false)                            // 4) haya salido bien o mal, ya terminó de cargar
        }

        cargarCategorias()                                // la llamamos
    }, [])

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

    return (
        <>
        <main className="contenedor">
            <h1>Categorías</h1>

            {cargando && <p className="texto-muted">Cargando categorías...</p>}
            {/* Si ya cargó y la lista está vacía, avisamos */}
            {!cargando && categorias.length === 0 && (
                <p className="texto-muted">Todavía no hay categorías.</p>
            )}

            <ul>
                {categorias.map((categoria) => (
                    <li key={categoria.id}>{categoria.id} — {categoria.nombre}</li>
                ))}
            </ul>
        </main>
        <Footer></Footer>
        </>
    )
}

export {PaginaCategorias}
