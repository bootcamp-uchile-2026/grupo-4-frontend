// RESUMEN: "Productores destacados" del Home (Figma "1. Inicio"): pide los productores a la API
// y muestra los 3 primeros, cada uno con su tarjeta. Mientras carga, muestra 3 tarjetas "esqueleto".
import "../estilos/estilos.css"
import "../Header/header.css"
import { useEffect, useState } from "react"
import { Link } from "react-router"
import { URL_PROVEEDORES } from "../../datos/api"
import type { ProveedorApi } from "../../datos/api"
import { TarjetaProductorResumen } from "../productores/tarjeta_productor_resumen"
import { EsqueletoProductor, EsqueletoTitulo } from "../esqueleto/esqueleto"

// Las 3 tarjetas "esqueleto" que se ven mientras carga.
const esqueletos = [1, 2, 3]

function ProductoresBanner() {
    // Productores que llegan de la API. Empieza vacía.
    const [productores, setProductores] = useState<ProveedorApi[]>([])
    // true mientras esperamos a la API.
    const [cargando, setCargando] = useState(true)

    useEffect(() => {
        async function cargarProductores() {
            try {
                const respuesta = await fetch(URL_PROVEEDORES)
                if (!respuesta.ok) {
                    throw new Error("La solicitud no fue exitosa")
                }
                const datos = await respuesta.json()
                // slice(0, 3): en el Home mostramos solo 3 (los demás están en "Ver todos").
                setProductores(datos.slice(0, 3))
            } catch (error) {
                // Si falla, la sección queda vacía (el resto del Home sigue funcionando).
                console.error("Error:", error)
            }
            setCargando(false)   // haya salido bien o mal, ya terminó de cargar
        }
        cargarProductores()
    }, [])

    // Mientras carga: título y 3 tarjetas grises.
    if (cargando) {
        return (
            <section className="contenedor seccion" aria-busy="true">
              <EsqueletoTitulo></EsqueletoTitulo>
              <div className="grilla-productores">
                {esqueletos.map((numero) => (
                  <EsqueletoProductor key={numero}></EsqueletoProductor>
                ))}
              </div>
            </section>
        )
    }

    // Si ya cargó pero no llegó nada (o la API falló), no dibujamos la sección.
    if (productores.length === 0) {
        return null
    }

    return(
        <section className="contenedor seccion">
      <div className="cabecera-seccion">
        <h2>Productores destacados</h2>
        <Link to="/productores" className="enlace-texto">Ver todos</Link>
      </div>
      <div className="grilla-productores">
        {productores.map((productor) => (
          <TarjetaProductorResumen key={productor.id} productor={productor} conDescripcion={false}></TarjetaProductorResumen>
        ))}
      </div>
    </section>

    )
}

export {ProductoresBanner}
