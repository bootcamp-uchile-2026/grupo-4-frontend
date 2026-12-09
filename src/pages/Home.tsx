// RESUMEN: página de inicio (/) según el Figma "1. Inicio": carrusel de 3 diapositivas,
// franja de confianza, categorías, productos destacados, productores destacados, newsletter y footer.
import { Confianza } from "../components/banner_confianza/confianza"
import { ProductoresBanner } from "../components/banner_productores/banner_productores"
import { Carrusel } from "../components/carrusel/carrusel"
import { Categorias } from "../components/categorias_principales/categorias"
import { Footer } from "../components/footer/footer"
import { Newsletter } from "../components/newsletter/newsletter"
import { Destacados } from "../components/productos_destacados/productos_destacados"

function HomePage(){
    return(
        <>
        <Carrusel></Carrusel>
        <Confianza></Confianza>
        <Categorias></Categorias>
        <Destacados></Destacados>
        <ProductoresBanner></ProductoresBanner>
        <Newsletter></Newsletter>
        <Footer></Footer>
        </>
    )
}

export {HomePage}
