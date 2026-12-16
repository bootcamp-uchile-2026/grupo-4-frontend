// RESUMEN: franja "Newsletter" del Home (Figma "Barra newsletter desktop"): fondo verde, el texto
// "Suscríbete a nuestra caja gourmet mensual" a la izquierda, el botón "Quiero saber más"
// (lleva a /suscripcion) a la derecha y el dibujo de una copa asomándose en el borde derecho.
import "../estilos/estilos.css"
import "../Header/header.css"
import { Link } from "react-router"
import dibujoCopa from "../../assets/copa-newsletter.svg"   // dibujo crema del Figma ("POST 1")

function Newsletter() {

    return(
        <section className="banda-newsletter">
      {/* alt="" porque el dibujo es solo decoración */}
      <img src={dibujoCopa} alt="" className="copa-newsletter" width="113" height="207" />
      <div className="contenedor banda-newsletter-interior">
        <div>
          <p className="texto-eyebrow">Newsletter</p>
          <h2>Suscríbete a nuestra caja gourmet mensual</h2>
          <p className="banda-newsletter-bajada">Descubre nuevos sabores cada mes.</p>
        </div>
        <Link to="/suscripcion" className="boton boton-primario boton-newsletter">Quiero saber más</Link>
      </div>
    </section>
    )
}

export {Newsletter}
