// RESUMEN: las 3 tarjetas con números del Resumen de Mi cuenta (Figma C1, "Accesos rápidos"):
// cuántos pedidos hizo, cuántos favoritos tiene y cuántas direcciones guardó en Mis datos.
// "Favoritos" y "Direcciones" son enlaces (a Favoritos y a Mis datos, donde se editan las direcciones).
import { Link } from "react-router"
import "../estilos/estilos.css"
import "./cuenta.css"
// Íconos verdes de 24px descargados del Figma
import iconoPaquete from "../../assets/iconos/paquete-verde.svg"
import iconoCorazon from "../../assets/iconos/corazon-verde.svg"
import iconoUbicacion from "../../assets/iconos/ubicacion-verde.svg"

type AccesosRapidosProps = {
    cantidadPedidos: number
    cantidadFavoritos: number
    cantidadDirecciones: number
}

// Lo que va DENTRO de cada tarjeta (ícono, número, título y bajada).
// Lo separamos para no repetirlo en las 3 tarjetas.
type ContenidoAccesoProps = {
    icono: string
    numero: number
    titulo: string
    bajada: string
}

function ContenidoAcceso({ icono, numero, titulo, bajada }: ContenidoAccesoProps) {
    return (
      <>
        {/* alt="" porque el título ya dice qué es */}
        <img src={icono} alt="" width="24" height="24" />
        <span className="numero-acceso">{numero}</span>
        <span className="titulo-acceso">{titulo}</span>
        <span className="bajada-acceso">{bajada}</span>
      </>
    )
}

function AccesosRapidos({ cantidadPedidos, cantidadFavoritos, cantidadDirecciones }: AccesosRapidosProps) {
    return (
      <section className="grilla-accesos" aria-label="Accesos rápidos">
        <div className="tarjeta-acceso">
          <ContenidoAcceso icono={iconoPaquete} numero={cantidadPedidos} titulo="Pedidos" bajada="pedidos realizados"></ContenidoAcceso>
        </div>

        {/* Favoritos sí tiene página: toda la tarjeta es un enlace */}
        <Link to="/cuenta/favoritos" className="tarjeta-acceso tarjeta-acceso-enlace">
          <ContenidoAcceso icono={iconoCorazon} numero={cantidadFavoritos} titulo="Favoritos" bajada="productos guardados"></ContenidoAcceso>
        </Link>

        {/* Las direcciones se ven y se editan en Mis datos */}
        <Link to="/cuenta/mis-datos" className="tarjeta-acceso tarjeta-acceso-enlace">
          <ContenidoAcceso icono={iconoUbicacion} numero={cantidadDirecciones} titulo="Direcciones" bajada="direcciones guardadas"></ContenidoAcceso>
        </Link>
      </section>
    )
}

export {AccesosRapidos}
