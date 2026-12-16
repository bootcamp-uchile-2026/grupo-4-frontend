// RESUMEN: pie de página verde de todas las páginas (Figma "Footer desktop"): Ayuda, Legal,
// Síguenos (Instagram y Facebook) y "Recibe novedades" con el campo de email y su botón con flecha.
// Como en el Figma, "Política de privacidad" va antes que "Términos" y no hay línea de copyright.
import "../estilos/estilos.css"
import "../Header/header.css"
// Íconos de redes sociales descargados del Figma ("Footer desktop")
import iconoInstagram from "../../assets/iconos/instagram.svg"
import iconoFacebook from "../../assets/iconos/facebook.svg"
import iconoFlecha from "../../assets/iconos/chevron-derecha-crema-16.svg"   // flecha ">" del botón, del Figma

function Footer() {

    return(
      <footer className="pie-pagina">
      <div className="contenedor columnas-footer">
        <div className="columna-footer">
          <h4>Ayuda</h4>
          <a href="faq.html">Preguntas frecuentes</a>
          <a href="envios.html">Envíos</a>
          <a href="devoluciones.html">Devoluciones</a>
          <a href="contacto.html">Contacto</a>
        </div>
        <div className="columna-footer">
          <h4>Legal</h4>
          <a href="privacidad.html">Política de privacidad</a>
          <a href="terminos.html">Términos y condiciones</a>
        </div>
        <div className="columna-footer">
          <h4>Síguenos</h4>
          <div className="iconos-redes">
            {/* aria-label dice a dónde lleva (la imagen es solo decorativa: alt="") */}
            <a href="https://instagram.com" className="boton-red-social" target="_blank" rel="noopener" aria-label="Instagram">
              <img src={iconoInstagram} alt="" width="20" height="20" />
            </a>
            <a href="https://facebook.com" className="boton-red-social" target="_blank" rel="noopener" aria-label="Facebook">
              <img src={iconoFacebook} alt="" width="20" height="20" />
            </a>
          </div>
        </div>
        <div className="columna-footer">
          <h4>Recibe novedades</h4>
          <form action="#" className="formulario-boletin">
            {/* htmlFor une la etiqueta (escondida) con el campo: el lector de pantalla lee "Tu email" */}
            <label htmlFor="email-boletin" className="sr-only">Tu email</label>
            <input id="email-boletin" type="email" className="campo" placeholder="Tu email" required/>
            <button type="submit" className="boton boton-primario boton-icono" aria-label="Suscribirme">
              <img src={iconoFlecha} alt="" width="16" height="16" />
            </button>
          </form>
        </div>
      </div>
    </footer>
    )
}

export {Footer}