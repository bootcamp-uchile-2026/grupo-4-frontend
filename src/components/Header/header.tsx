// RESUMEN: barra de navegación de arriba. Se dibuja UNA sola vez, en App.tsx, para todas las páginas.
// Si el usuario es ADMIN, agrega el menú desplegable "Administrar" con los 4 CRUD.
// Si nadie ha iniciado sesión, el ícono de usuario abre primero el modal chico
// "Inicia sesión en La Sobremesa" (Figma 8.0) y desde ahí el de "Iniciar sesión / Crear cuenta".
// El 🛒 muestra cuántas unidades hay en el carrito y abre su previsualización (Figma Flujo 5).
// El ♡ lleva a Mi cuenta → Favoritos (/cuenta/favoritos).
import { useState } from "react"
import { Link, useNavigate } from "react-router"
import { ModalAcceso } from "../cuenta/modal_acceso"
import type { Pantalla } from "../cuenta/modal_acceso"
import { ModalPedirSesion } from "../cuenta/modal_pedir_sesion"
import { PrevisualizacionCarrito } from "../carrito/previsualizacion_carrito"
import type { Usuario } from "../../datos/usuario"
import type { Producto } from "../../datos/carrito"
import iconoCarrito from "../../assets/iconos/carrito.svg"
import "./header.css"
import "../estilos/estilos.css"

// Opciones del menú "Administrar". Para agregar una, basta con sumarla a esta lista.
const opcionesAdmin = [
    { texto: "Productos", enlace: "/admin/productos" },
    { texto: "Categorías", enlace: "/admin/categorias" },
    { texto: "Productores", enlace: "/admin/proveedores" },
    { texto: "Usuarios", enlace: "/admin/usuarios" },
]

type EncabezadoProps = {
    usuario: Usuario | null                         // quien inició sesión (null = nadie)
    onSesionIniciada: (usuario: Usuario) => void    // le entrega a App el usuario que ingresó
    productosCarrito: Producto[]                    // lo que hay en el carrito (para el número y la previsualización)
}

function Encabezado({ usuario, onSesionIniciada, productosCarrito }: EncabezadoProps){
    // true = el menú desplegable está abierto.
    const [menuAbierto, setMenuAbierto] = useState(false)
    // true = se ve el modal chico "Inicia sesión en La Sobremesa" (Figma 8.0).
    const [pidiendoSesion, setPidiendoSesion] = useState(false)
    // Qué pantalla del modal de acceso mostrar ("ingresar" o "crear"). null = está cerrado.
    const [pantallaAcceso, setPantallaAcceso] = useState<Pantalla | null>(null)
    // true = la previsualización del carrito está abierta.
    const [carritoAbierto, setCarritoAbierto] = useState(false)
    // useNavigate permite cambiar de página desde el código (sin que el usuario haga clic en un Link).
    const navegar = useNavigate()

    // Solo los ADMIN ven el menú "Administrar".
    const esAdmin = usuario !== null && usuario.rol === "ADMIN"

    // Cuántas unidades hay en el carrito: sumamos la cantidad de cada producto.
    let unidadesCarrito = 0
    for (const producto of productosCarrito) {
        unidadesCarrito = unidadesCarrito + producto.cantidad
    }

    // En el modal chico eligió "Iniciar sesión" o "Crear cuenta": lo cerramos y abrimos el de acceso.
    function elegirAcceso(pantalla: Pantalla) {
        setPidiendoSesion(false)
        setPantallaAcceso(pantalla)
    }

    // Cuando inicia sesión desde el modal: avisamos a App, cerramos el modal y vamos a "Mi cuenta".
    function sesionLista(nuevoUsuario: Usuario) {
        onSesionIniciada(nuevoUsuario)
        setPantallaAcceso(null)
        navegar("/cuenta")
    }

    return(
        <header className="encabezado">
        <div className="contenedor encabezado-interior">
          <Link to="/" className="logo">La Sobremesa</Link>

          <nav className="menu-navegacion" aria-label="Principal">
            <Link to="/catalogo">Productos</Link>
            <Link to="/productores">Productores</Link>
            <Link to="/suscripcion">Suscripción</Link>

            {/* Solo los ADMIN ven este menú */}
            {esAdmin && (
              <div className="menu-administrar">
                <button
                  type="button"
                  className="boton-administrar"
                  aria-expanded={menuAbierto}
                  onClick={() => setMenuAbierto(!menuAbierto)}
                >
                  Administrar {menuAbierto ? "▲" : "▼"}
                </button>

                {/* La lista solo se dibuja si el menú está abierto */}
                {menuAbierto && (
                  <ul className="submenu-administrar">
                    {opcionesAdmin.map((opcion) => (
                      <li key={opcion.enlace}>
                        {/* Al elegir una opción, cerramos el menú */}
                        <Link to={opcion.enlace} onClick={() => setMenuAbierto(false)}>{opcion.texto}</Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </nav>

          {/* En React los atributos de los dibujos (SVG) se escriben juntos: strokeWidth, no stroke-width */}
          <div className="iconos-usuario">
            <Link to="/catalogo" className="boton boton-terciario boton-icono boton-sm" aria-label="Buscar">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            </Link>
            {/* ♡ lleva a Mi cuenta → Favoritos (sin sesión, esa página pide iniciar sesión) */}
            <Link to="/cuenta/favoritos" className="boton boton-terciario boton-icono boton-sm" aria-label="Favoritos">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z"/></svg>
            </Link>
            {/* Con sesión iniciada: enlace a "Mi cuenta". Sin sesión: botón que abre el modal. */}
            {usuario ? (
              <Link to="/cuenta" className="boton boton-terciario boton-icono boton-sm" aria-label="Mi cuenta">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>
              </Link>
            ) : (
              <button type="button" className="boton boton-terciario boton-icono boton-sm" aria-label="Iniciar sesión" onClick={() => setPidiendoSesion(true)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>
              </button>
            )}
            {/* 🛒 Abre la previsualización del carrito (ya no lleva directo a /carrito) */}
            <button
              type="button"
              className="boton boton-terciario boton-icono boton-sm boton-carrito-header"
              aria-label={"Carrito: " + unidadesCarrito + (unidadesCarrito === 1 ? " producto" : " productos")}
              onClick={() => setCarritoAbierto(true)}
            >
              <img src={iconoCarrito} alt="" />
              {/* El número naranjo solo aparece si hay algo en el carrito */}
              {unidadesCarrito > 0 && <span className="contador-carrito" aria-hidden="true">{unidadesCarrito}</span>}
            </button>
          </div>
        </div>

        {/* La previsualización del carrito solo existe mientras está abierta */}
        {carritoAbierto && (
          <PrevisualizacionCarrito
            productos={productosCarrito}
            onCerrar={() => setCarritoAbierto(false)}
          ></PrevisualizacionCarrito>
        )}

        {/* Los modales solo existen mientras están abiertos.
            1) Modal chico (Figma 8.0) → 2) modal de acceso en la pantalla elegida. */}
        {pidiendoSesion && (
          <ModalPedirSesion
            titulo="Inicia sesión en La Sobremesa"
            descripcion="Accede a tus pedidos, favoritos y suscripción desde Mi cuenta."
            onCerrar={() => setPidiendoSesion(false)}
            onElegirAcceso={elegirAcceso}
          ></ModalPedirSesion>
        )}
        {pantallaAcceso !== null && (
          <ModalAcceso
            pantallaInicial={pantallaAcceso}
            onCerrar={() => setPantallaAcceso(null)}
            onSesionIniciada={sesionLista}
          ></ModalAcceso>
        )}
      </header>
    )
}

export {Encabezado}
