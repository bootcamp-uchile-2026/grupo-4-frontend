// RESUMEN: carrusel del Home (Figma "Desktop ready for dev" → Flujo 1 → las 3 pantallas "1. Inicio").
// Tiene 3 diapositivas en el orden del Figma: Suscripción (verde), Productos (naranjo) y Productores (amarillo).
// Cada una tiene su color, texto, botón "Ver más", foto en forma de píldora y dibujos blancos encima.
// Se cambia de diapositiva con las flechas o con los puntos, y además avanza sola cada 6 segundos.
// El avance automático se detiene mientras el mouse o el teclado están en el carrusel, con el botón
// de pausa, o si la persona pidió "reducir movimiento" en su computador (accesibilidad).
import { useEffect, useState } from "react"
import { Link } from "react-router"
import fotoSuscripcion from "../../assets/carrusel/foto-suscripcion-pildora.png"
import fotoProductos from "../../assets/carrusel/foto-productos.png"
import fotoProductores from "../../assets/carrusel/foto-productores-pildora.png"
import dibujoVela1 from "../../assets/carrusel/dibujo-vela-1.svg"
import dibujoVela2 from "../../assets/carrusel/dibujo-vela-2.svg"
import dibujoBotella from "../../assets/carrusel/dibujo-botella.svg"
import dibujoCopa from "../../assets/carrusel/dibujo-copa.svg"
import dibujoTabla from "../../assets/carrusel/dibujo-tabla.svg"
import iconoChevron from "../../assets/iconos/chevron-derecha-crema.svg"
import iconoFlechaIzquierda from "../../assets/iconos/flecha-circulo-izquierda.svg"
import iconoFlechaDerecha from "../../assets/iconos/flecha-circulo-derecha.svg"
import iconoPausa from "../../assets/iconos/pausa-circulo.svg"
import iconoReproducir from "../../assets/iconos/reproducir-circulo.svg"
import "../estilos/estilos.css"
import "./carrusel.css"

// Los datos de cada diapositiva. Para agregar una, basta con sumarla a esta lista.
// clase = la clase CSS que le da el color de fondo (ver carrusel.css).
// dibujos = los dibujos blancos que van encima de la foto. Cada uno tiene su imagen
//           y su clase CSS, que dice dónde va (las posiciones salen del Figma).
// Cada cuánto avanza solo (en milisegundos: 6000 = 6 segundos).
const TIEMPO_DIAPOSITIVA = 6000

const diapositivas = [
    {
        clase: "carrusel-suscripcion",
        eyebrow: "Suscripción",
        titulo: "¿Ganas de una buena sobremesa todos los meses?",
        descripcion: "Descubre una selección de productos para compartir, probar y disfrutar.",
        enlace: "/suscripcion",
        foto: fotoSuscripcion,
        dibujos: [
            { imagen: dibujoVela1, clase: "carrusel-dibujo-vela-1" },
            { imagen: dibujoVela2, clase: "carrusel-dibujo-vela-2" },
        ],
    },
    {
        clase: "carrusel-productos",
        eyebrow: "Productos",
        titulo: "Productos artesanales que vale la pena descubrir",
        descripcion: "Sabores de productores locales, seleccionados para llegar directo a tu mesa",
        enlace: "/catalogo",
        foto: fotoProductos,
        dibujos: [
            { imagen: dibujoBotella, clase: "carrusel-dibujo-botella" },
            { imagen: dibujoCopa, clase: "carrusel-dibujo-copa" },
        ],
    },
    {
        clase: "carrusel-productores",
        eyebrow: "Productores",
        titulo: "Detrás de cada producto hay una historia",
        descripcion: "Conoce quién lo hace, de dónde viene y por qué son tan especiales cada uno de sus productos.",
        enlace: "/productores",
        foto: fotoProductores,
        dibujos: [
            { imagen: dibujoTabla, clase: "carrusel-dibujo-tabla" },
        ],
    },
]

function Carrusel(){
    // Cuál diapositiva se ve: 0 = la primera, 1 = la segunda, 2 = la tercera.
    const [actual, setActual] = useState(0)
    // true = la persona apretó el botón de pausa
    const [pausado, setPausado] = useState(false)
    // true = el mouse está encima o el foco del teclado está dentro del carrusel
    const [encima, setEncima] = useState(false)

    // matchMedia revisa una preferencia del computador. true = pidió "reducir movimiento".
    const reducirMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    // Solo avanza sola si nada la detiene.
    const avanzaSola = !pausado && !encima && !reducirMovimiento

    // useEffect se ejecuta después de dibujar. Aquí programa el cambio a la siguiente diapositiva.
    // Se vuelve a ejecutar cada vez que cambia "actual" o "avanzaSola" (la lista del final),
    // así que al apretar una flecha o un punto los 6 segundos empiezan de nuevo.
    useEffect(() => {
        if (!avanzaSola) {
            return
        }
        // setTimeout espera TIEMPO_DIAPOSITIVA y después cambia la diapositiva.
        const temporizador = setTimeout(() => {
            if (actual === diapositivas.length - 1) {
                setActual(0)
            } else {
                setActual(actual + 1)
            }
        }, TIEMPO_DIAPOSITIVA)
        // Esta función "limpia": cancela el temporizador si la diapositiva cambia antes
        // o si la persona sale del Home (así no queda un temporizador suelto).
        return () => clearTimeout(temporizador)
    }, [actual, avanzaSola])

    // La diapositiva que se está viendo (sacada de la lista por su posición).
    const diapositiva = diapositivas[actual]

    // Flecha izquierda: va a la anterior. Si estamos en la primera, salta a la última.
    function irAnterior() {
        if (actual === 0) {
            setActual(diapositivas.length - 1)
        } else {
            setActual(actual - 1)
        }
    }

    // Flecha derecha: va a la siguiente. Si estamos en la última, vuelve a la primera.
    function irSiguiente() {
        if (actual === diapositivas.length - 1) {
            setActual(0)
        } else {
            setActual(actual + 1)
        }
    }

    return(
        // La clase cambia el color de fondo según la diapositiva. Ej: "carrusel carrusel-suscripcion"
        // onMouseEnter/onMouseLeave: el mouse entra o sale. onFocus/onBlur: el teclado entra o sale.
        <section
          className={"carrusel " + diapositiva.clase}
          aria-label="Destacados de La Sobremesa"
          onMouseEnter={() => setEncima(true)}
          onMouseLeave={() => setEncima(false)}
          onFocus={() => setEncima(true)}
          onBlur={() => setEncima(false)}
        >
      <div className="contenedor carrusel-interior">
        {/* aria-live="polite": al cambiar de diapositiva, el lector de pantalla lee el texto nuevo.
            Mientras avanza sola usamos "off" para no interrumpir cada 6 segundos. */}
        <div aria-live={avanzaSola ? "off" : "polite"}>
          <p className="carrusel-eyebrow">{diapositiva.eyebrow}</p>
          <h1>{diapositiva.titulo}</h1>
          <p className="carrusel-descripcion">{diapositiva.descripcion}</p>
          <Link to={diapositiva.enlace} className="carrusel-boton">
            {/* En el Figma las 3 diapositivas dicen "Ver más" */}
            Ver más
            <img src={iconoChevron} alt="" />
          </Link>

          <div className="carrusel-controles">
            <button type="button" className="carrusel-flecha" aria-label="Diapositiva anterior" onClick={irAnterior}>
              <img src={iconoFlechaIzquierda} alt="" />
            </button>
            <div className="carrusel-puntos">
              {/* Un punto por diapositiva. "indice" es su posición: 0, 1 o 2.
                  El punto de la diapositiva actual lleva la clase "activo" (es más largo). */}
              {diapositivas.map((item, indice) => (
                <button
                  key={item.clase}
                  type="button"
                  className={indice === actual ? "carrusel-punto activo" : "carrusel-punto"}
                  aria-label={"Ir a la diapositiva " + (indice + 1)}
                  aria-current={indice === actual}
                  onClick={() => setActual(indice)}
                ></button>
              ))}
            </div>
            <button type="button" className="carrusel-flecha" aria-label="Diapositiva siguiente" onClick={irSiguiente}>
              <img src={iconoFlechaDerecha} alt="" />
            </button>
            {/* actual + 1 porque para las personas la primera es la "1", no la "0" */}
            <span className="carrusel-contador">{actual + 1} / {diapositivas.length}</span>
            {/* Botón para detener o reanudar el avance automático (no está en el Figma:
                lo pide la accesibilidad para todo lo que se mueve solo). */}
            <button
              type="button"
              className="carrusel-flecha"
              aria-label={pausado ? "Reanudar el carrusel" : "Pausar el carrusel"}
              onClick={() => setPausado(!pausado)}
            >
              <img src={pausado ? iconoReproducir : iconoPausa} alt="" />
            </button>
          </div>
        </div>

        {/* key={actual}: al cambiar de diapositiva, React crea la caja de la foto de nuevo.
            Sin esto, mientras carga la foto nueva se vería un instante la anterior. */}
        <div className="carrusel-foto" key={actual}>
          {/* La foto en forma de píldora y, encima, los dibujos de esta diapositiva */}
          <img src={diapositiva.foto} alt="" className="carrusel-foto-pildora" />
          {diapositiva.dibujos.map((dibujo) => (
            <img key={dibujo.clase} src={dibujo.imagen} alt="" className={dibujo.clase} />
          ))}
        </div>
      </div>
    </section>
    )
}

export {Carrusel}
