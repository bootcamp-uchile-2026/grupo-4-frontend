// RESUMEN: acordeón "Reseñas" de la ficha de producto (Figma "4. Ficha de producto", bajo las fotos).
// Pide las reseñas a la API (GET /resenas?productoId=) y muestra cada una como el Figma "Ítem de reseña":
// círculo con las iniciales, nombre y "Hace 2 semanas", estrellas y comentario. Abajo, el botón "Agregar reseña +".
// Diferencias con el Figma: el título de la reseña (lo pide el formulario) va en negrita sobre el comentario,
// y no hay "Compra verificada" (no hay cómo comprobarlo). Si una reseña no trae nombre, el círculo lleva
// un ícono de persona; si no trae fecha (reseñas antiguas), no se muestra.
// "Agregar reseña" sin sesión abre "Inicia sesión para dejar tu reseña" y después el modal de acceso;
// con sesión abre el formulario (modal_resena.tsx).
import { useEffect, useState } from "react"
import { Estrellas } from "../catalogo/estrellas"
import { ModalResena } from "./modal_resena"
import { ModalPedirSesion } from "../cuenta/modal_pedir_sesion"
import { ModalAcceso } from "../cuenta/modal_acceso"
import type { Pantalla } from "../cuenta/modal_acceso"
import { pedirResenas, inicialesDe, textoHace } from "../../datos/resenas"
import type { ResenaApi } from "../../datos/resenas"
import type { Usuario } from "../../datos/usuario"
import iconoArriba from "../../assets/iconos/chevron-arriba.svg"
import iconoAbajo from "../../assets/iconos/chevron-abajo-20.svg"
import iconoMas from "../../assets/iconos/mas-verde.svg"
import iconoUsuario from "../../assets/iconos/usuario-verde.svg"
import "./resenas.css"

type ResenasProductoProps = {
    productoId: number
    nombreProducto: string
    usuario: Usuario | null                          // null = no ha iniciado sesión
    onSesionIniciada: (usuario: Usuario) => void     // le entrega a App el usuario que ingresó
    onResenaCreada: (estrellas: number) => void      // avisa a la ficha para que actualice las estrellas de arriba
}

// Las reseñas que llegaron y de qué producto son (así, al pasar a otro producto, no se ven las del anterior).
type ResenasCargadas = {
    productoId: number
    lista: ResenaApi[]
}

function ResenasProducto({ productoId, nombreProducto, usuario, onSesionIniciada, onResenaCreada }: ResenasProductoProps) {
    const [cargadas, setCargadas] = useState<ResenasCargadas>({ productoId: 0, lista: [] })
    const [error, setError] = useState("")
    // true = el acordeón está abierto (empieza abierto, como en el Figma).
    const [abierto, setAbierto] = useState(true)
    // Qué modal está abierto: el formulario, el chico de "Inicia sesión" o el de acceso (null = cerrado).
    const [formularioAbierto, setFormularioAbierto] = useState(false)
    const [pidiendoSesion, setPidiendoSesion] = useState(false)
    const [pantallaAcceso, setPantallaAcceso] = useState<Pantalla | null>(null)
    // Aviso verde después de publicar. "" = ninguno.
    const [aviso, setAviso] = useState("")

    // Si lo guardado es de otro producto, todavía estamos cargando.
    const cargando = cargadas.productoId !== productoId
    const resenas = cargadas.lista

    // Pedimos las reseñas al abrir la ficha y cada vez que cambia el producto.
    useEffect(() => {
        // "vigente" pasa a false si cambiamos de producto antes de que llegue la respuesta.
        let vigente = true
        async function cargar() {
            try {
                const lista = await pedirResenas(productoId)
                if (vigente) {
                    setCargadas({ productoId: productoId, lista: lista })
                    setError("")
                }
            } catch (problema) {
                console.error("Error:", problema)
                if (vigente) {
                    setError("No pudimos cargar las reseñas. Intenta más tarde.")
                    setCargadas({ productoId: productoId, lista: [] })
                }
            }
        }
        cargar()
        return () => {
            vigente = false
        }
    }, [productoId])

    // "Agregar reseña": con sesión abre el formulario; sin sesión, primero pide iniciarla.
    function agregar() {
        setAviso("")
        if (usuario) {
            setFormularioAbierto(true)
        } else {
            setPidiendoSesion(true)
        }
    }

    // En el modal chico eligió "Iniciar sesión" o "Crear cuenta".
    function elegirAcceso(pantalla: Pantalla) {
        setPidiendoSesion(false)
        setPantallaAcceso(pantalla)
    }

    // Inició sesión (o creó su cuenta): avisamos a App y abrimos el formulario.
    function sesionLista(nuevoUsuario: Usuario) {
        setPantallaAcceso(null)
        onSesionIniciada(nuevoUsuario)
        setFormularioAbierto(true)
    }

    // La API guardó la reseña: la ponemos primera en la lista, cerramos el formulario y avisamos.
    function resenaCreada(resena: ResenaApi) {
        setCargadas({ productoId: productoId, lista: [resena, ...resenas] })
        setFormularioAbierto(false)
        setAbierto(true)
        setAviso("¡Gracias! Publicamos tu reseña.")
        onResenaCreada(resena.estrellas)
    }

    return (
        <section className="resenas-producto" aria-label="Reseñas">
          {/* Título del acordeón (Figma "Acordeón desktop" con "Reseñas") */}
          <button
            type="button"
            className="resenas-titulo"
            aria-expanded={abierto}
            onClick={() => setAbierto(!abierto)}
          >
            Reseñas
            <img src={abierto ? iconoArriba : iconoAbajo} alt="" width="20" height="20" />
          </button>

          {abierto && (
            <>
              {cargando && <p className="resenas-mensaje">Cargando reseñas…</p>}
              {!cargando && error && <p className="resenas-mensaje">{error}</p>}
              {!cargando && !error && resenas.length === 0 && (
                <p className="resenas-mensaje">Este producto todavía no tiene reseñas. ¡Cuéntanos qué te pareció!</p>
              )}

              {/* Una por cada reseña (Figma "Ítem de reseña") */}
              {!cargando && resenas.length > 0 && (
                <ul className="lista-resenas">
                  {resenas.map((resena) => {
                    // "|| """: por si alguna reseña llega sin nombre (así no se rompe la página).
                    const iniciales = inicialesDe(resena.clienteNombre || "")
                    const hace = textoHace(resena.fechaCreacion)
                    return (
                      <li key={resena.id} className="item-resena">
                        <div className="item-resena-encabezado">
                          {/* Círculo con las iniciales (aria-hidden: el nombre ya se lee al lado) */}
                          <span className="item-resena-avatar" aria-hidden="true">
                            {iniciales !== "" ? iniciales : <img src={iconoUsuario} alt="" width="16" height="16" />}
                          </span>
                          <div className="item-resena-autor">
                            <p className="item-resena-nombre">{resena.clienteNombre || "Cliente"}</p>
                            {/* Las reseñas antiguas no tienen fecha: no dejamos la línea vacía */}
                            {hace !== "" && <p className="item-resena-fecha">{hace}</p>}
                          </div>
                          <Estrellas valoracion={resena.estrellas}></Estrellas>
                        </div>
                        <p className="item-resena-titulo">{resena.titulo}</p>
                        {/* El comentario es opcional: si no hay, no dejamos el espacio vacío */}
                        {resena.detalle && <p className="item-resena-texto">{resena.detalle}</p>}
                      </li>
                    )
                  })}
                </ul>
              )}
            </>
          )}

          {aviso && <p className="resenas-aviso" role="status">{aviso}</p>}

          {/* Botón secundario del Figma: "Agregar reseña +" alineado a la derecha */}
          <div className="resenas-acciones">
            <button type="button" className="boton boton-secundario boton-agregar-resena" onClick={agregar}>
              Agregar reseña
              <img src={iconoMas} alt="" width="20" height="20" />
            </button>
          </div>

          {/* Los modales solo existen mientras están abiertos */}
          {formularioAbierto && usuario && (
            <ModalResena
              productoId={productoId}
              nombreProducto={nombreProducto}
              token={usuario.token}
              onCreada={resenaCreada}
              onCerrar={() => setFormularioAbierto(false)}
            ></ModalResena>
          )}
          {pidiendoSesion && (
            <ModalPedirSesion
              titulo="Inicia sesión para dejar tu reseña"
              descripcion="Necesitas una cuenta para contarle a otras personas qué te pareció este producto."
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
        </section>
    )
}

export { ResenasProducto }
