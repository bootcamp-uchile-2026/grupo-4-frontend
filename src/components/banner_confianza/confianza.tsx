// RESUMEN: franja "por qué comprar aquí" que va bajo el carrusel del Home (Figma "banner/Desktop").
// Cuatro frases cortas, cada una con su ícono verde de línea (copa, hoja, paquete y candado),
// sobre el fondo verde claro "resaltes". Antes usaba emojis; el Figma usa estos íconos.
import "../estilos/estilos.css"
import "../Header/header.css"
import iconoCopa from "../../assets/iconos/confianza-copa.svg"
import iconoHoja from "../../assets/iconos/confianza-hoja.svg"
import iconoPaquete from "../../assets/iconos/confianza-paquete.svg"
import iconoCandado from "../../assets/iconos/confianza-candado.svg"

function Confianza() {
    return(
    <section className="franja-confianza" aria-label="Por qué comprar en La Sobremesa">
      <ul className="contenedor franja-confianza-lista">
        {/* alt="" porque el ícono solo decora: el texto ya dice lo importante */}
        <li><img src={iconoCopa} alt="" width="24" height="24" /> Productores locales</li>
        <li><img src={iconoHoja} alt="" width="24" height="24" /> Ingredientes reales</li>
        <li><img src={iconoPaquete} alt="" width="24" height="24" /> Envío cuidadoso</li>
        <li><img src={iconoCandado} alt="" width="24" height="24" /> Pago seguro</li>
      </ul>
    </section>
    )
}

export {Confianza}
