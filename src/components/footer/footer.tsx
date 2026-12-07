import "../estilos/estilos.css"
import "../Header/header.css"
// Íconos de redes sociales descargados del Figma ("Footer desktop")
import iconoInstagram from "../../assets/iconos/instagram.svg"
import iconoFacebook from "../../assets/iconos/facebook.svg"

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
          <a href="terminos.html">Términos y condiciones</a>
          <a href="privacidad.html">Política de privacidad</a>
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
            <label className="sr-only">Tu email</label>
            <input id="email-boletin" type="email" className="campo" placeholder="Tu email" required/>
            <button type="submit" className="boton boton-primario boton-icono" aria-label="Suscribirme">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
            </button>
          </form>
        </div>
      </div>
      <div className="contenedor copyright">
        <p>© 2025 La Sobremesa. Todos los derechos reservados.</p>
      </div>
    </footer>
    )
}

export {Footer}