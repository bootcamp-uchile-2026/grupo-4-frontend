// RESUMEN: las dos pantallas de error del Figma (sección "Errores"):
// - ErrorNoEncontrada (E1 · 404): la dirección no existe, o el producto/productor ya no está.
// - ErrorConexion (E2 · servidor): la API no respondió o respondió con error.
// El texto de E1 corta en dos líneas igual que el Figma (con <br />).
// "Volver al inicio" lleva a /tienda (el Inicio de la tienda; "/" es la portada de bienvenida).
// Las dos tienen la misma forma: círculo con ícono, título, texto y dos botones.
import { Link } from "react-router"
import iconoBuscar from "../../assets/iconos/error-buscar.svg"
import iconoServidor from "../../assets/iconos/error-servidor.svg"
import iconoCasa from "../../assets/iconos/casa-crema.svg"
import iconoReintentar from "../../assets/iconos/reintentar-crema.svg"
import "./aviso_error.css"

// E1 · "No encontramos esta página" + [Volver al inicio] [Ver productos].
function ErrorNoEncontrada() {
    return (
        <section className="aviso-error">
          {/* Círculo verde claro con la lupa tachada. Es decorativo: alt="" */}
          <div className="icono-aviso-error">
            <img src={iconoBuscar} alt="" width="40" height="40" />
          </div>
          <h1 className="titulo-aviso-error">No encontramos esta página</h1>
          <p className="texto-aviso-error">
            Puede que el enlace esté roto o que la página ya no exista.
            {/* <br /> = salto de línea, para que corte igual que en el Figma */}
            <br />
            Vuelve al inicio o explora nuestros productos.
          </p>
          <div className="acciones-aviso-error">
            <Link to="/tienda" className="boton boton-primario boton-aviso-error">
              <img src={iconoCasa} alt="" width="20" height="20" />
              Volver al inicio
            </Link>
            <Link to="/catalogo" className="boton boton-secundario boton-aviso-error">Ver productos</Link>
          </div>
        </section>
    )
}

// E2 · "Algo salió mal" + [Reintentar] [Volver al inicio].
function ErrorConexion() {
    // "Reintentar": recargamos la página completa, así se vuelven a pedir los datos a la API.
    function reintentar() {
        window.location.reload()
    }

    return (
        <section className="aviso-error" role="alert">
          {/* Círculo rojo claro con el servidor caído. Es decorativo: alt="" */}
          <div className="icono-aviso-error icono-aviso-error-conexion">
            <img src={iconoServidor} alt="" width="40" height="40" />
          </div>
          <h1 className="titulo-aviso-error">Algo salió mal</h1>
          <p className="texto-aviso-error">
            No pudimos cargar la información por un problema de conexión. Revisa tu internet e inténtalo nuevamente en unos minutos.
          </p>
          <div className="acciones-aviso-error">
            <button type="button" className="boton boton-primario boton-aviso-error" onClick={reintentar}>
              <img src={iconoReintentar} alt="" width="20" height="20" />
              Reintentar
            </button>
            <Link to="/tienda" className="boton boton-secundario boton-aviso-error">Volver al inicio</Link>
          </div>
        </section>
    )
}

export { ErrorNoEncontrada, ErrorConexion }
