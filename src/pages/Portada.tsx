// RESUMEN: portada de bienvenida (/), según el Figma "0. home" (productos, suscripción y productores).
// Es una pantalla de color con un título grande, una foto redonda a la derecha y 3 miniaturas
// para cambiar entre las 3 versiones. "Ir a la tienda ›" lleva al Inicio con el carrusel (/tienda).
// No cambia sola: solo cambia cuando la persona aprieta una miniatura.

// useState: para recordar qué versión se está mostrando.
import { useState } from "react"
import { Link } from "react-router"
import { VERSIONES_PORTADA, VERSION_INICIAL } from "../datos/portada"
import chevronCafe from "../assets/iconos/chevron-derecha-cafe-24.svg"
import chevronCrema from "../assets/iconos/chevron-derecha-crema-24.svg"
import "../components/portada/portada.css"

function PaginaPortada() {
    // Número de la versión que se ve: 0 = Suscripción, 1 = Productos, 2 = Productores.
    const [versionActual, setVersionActual] = useState(VERSION_INICIAL)
    const version = VERSIONES_PORTADA[versionActual]

    return (
        // La clase de la versión (ej: "portada-productos") pone el color de fondo y del círculo.
        <main className={"portada portada-" + version.clave}>
          <div className="contenedor portada-interior">
            {/* Enlace café arriba a la derecha */}
            <Link to="/tienda" className="portada-ir-tienda">
              Ir a la tienda
              <img src={chevronCafe} alt="" width="24" height="24" />
            </Link>

            {/* Círculo de color de fondo y foto grande (solo adornan: alt="") */}
            <span className="portada-circulo" aria-hidden="true"></span>
            {/* La foto va girada como en el Figma: rotate(...deg) */}
            <div className="portada-foto" style={{ transform: "rotate(" + version.giroFoto + "deg)" }}>
              <img src={version.foto} alt="" />
            </div>

            <div className="portada-textos">
              <p className="portada-nombre">{version.nombre}</p>
              <h1 className="portada-titulo">
                {version.tituloLinea1}<br />{version.tituloLinea2}
              </h1>
              <p className="portada-bajada">
                {version.bajadaLinea1}<br />{version.bajadaLinea2}
              </p>
            </div>

            {/* Las 3 miniaturas. aria-pressed dice cuál está elegida. */}
            <div className="portada-miniaturas">
              {VERSIONES_PORTADA.map((otraVersion, indice) => (
                <button
                  key={otraVersion.clave}
                  type="button"
                  className={indice === versionActual ? "portada-miniatura portada-miniatura-activa" : "portada-miniatura"}
                  aria-pressed={indice === versionActual}
                  aria-label={"Ver " + otraVersion.nombre}
                  onClick={() => setVersionActual(indice)}
                >
                  {/* Las miniaturas cambian de borde en cada versión: por eso usamos las de la versión actual */}
                  <img className="portada-miniatura-foto" src={version.miniaturas[indice]} alt="" />

                  {/* Solo la miniatura elegida lleva el dibujo blanco encima */}
                  {indice === versionActual && version.dibujos.map((dibujo) => (
                    <img key={dibujo} className={"portada-dibujo portada-dibujo-" + version.clave} src={dibujo} alt="" />
                  ))}
                </button>
              ))}
            </div>

            <Link to={version.enlaceBoton} className="boton boton-primario portada-boton">
              {version.textoBoton}
              <img src={chevronCrema} alt="" width="24" height="24" />
            </Link>
          </div>
        </main>
    )
}

export { PaginaPortada }
