// RESUMEN: modal "Agregar reseña" de la ficha de producto.
// El Figma muestra el botón "Agregar reseña" pero no dibuja el formulario: lo armamos con el mismo
// estilo de los otros modales (modal_acceso.css). Pide la calificación (1 a 5 estrellas, obligatoria),
// un título (obligatorio) y un comentario (opcional). Revisa con Zod (datos/resenas.ts) y guarda con POST /resenas.
// Solo se abre con la sesión iniciada (la sección de reseñas pide iniciar sesión antes).
import { useEffect, useId, useRef, useState } from "react"
import { CampoTexto } from "../cuenta/campos_modal"
import { crearResena, validarResena } from "../../datos/resenas"
import type { ResenaApi, FormularioResena, ErroresResena } from "../../datos/resenas"
import iconoCerrar from "../../assets/iconos/cerrar.svg"
import iconoEstrella from "../../assets/iconos/estrella.svg"
import "../estilos/estilos.css"
import "../cuenta/modal_acceso.css"
import "./resenas.css"

type ModalResenaProps = {
    productoId: number
    nombreProducto: string                      // para el texto de arriba: "¿Qué te pareció ...?"
    token: string                               // la "pulsera" de la sesión: sin ella la API responde 401
    onCreada: (resena: ResenaApi) => void       // se llama cuando la API guardó la reseña
    onCerrar: () => void                        // la X, "Cancelar", la tecla Esc o un clic afuera
}

// Las 5 estrellas que se pueden elegir.
const posiciones = [1, 2, 3, 4, 5]

function ModalResena({ productoId, nombreProducto, token, onCreada, onCerrar }: ModalResenaProps) {
    const idTitulo = useId()
    const refDialogo = useRef<HTMLDialogElement>(null)

    const [formulario, setFormulario] = useState<FormularioResena>({ estrellas: 0, titulo: "", detalle: "" })
    const [errores, setErrores] = useState<ErroresResena>({})
    const [guardando, setGuardando] = useState(false)
    const [errorGeneral, setErrorGeneral] = useState("")

    // Abrimos el <dialog> como "modal" al aparecer (igual que los otros modales).
    useEffect(() => {
        const dialogo = refDialogo.current
        if (dialogo && !dialogo.open) {
            dialogo.showModal()
        }
    }, [])

    // Un clic en el fondo oscuro (fuera de la caja) cierra el modal.
    function clicEnDialogo(evento: React.MouseEvent<HTMLDialogElement>) {
        if (evento.target === evento.currentTarget) {
            onCerrar()
        }
    }

    async function guardar(evento: React.FormEvent<HTMLFormElement>) {
        evento.preventDefault()   // evita que el navegador recargue la página

        const erroresNuevos = validarResena(formulario)
        setErrores(erroresNuevos)
        if (Object.keys(erroresNuevos).length > 0) {
            return
        }

        setGuardando(true)
        setErrorGeneral("")
        try {
            const creada = await crearResena(token, productoId, formulario)
            onCreada(creada)
        } catch (error) {
            console.error("Error:", error)
            setErrorGeneral(error instanceof Error ? error.message : String(error))
            setGuardando(false)
        }
    }

    let descripcion = "Cuéntale a otras personas qué te pareció " + nombreProducto + "."
    if (Object.keys(errores).length > 0) {
        descripcion = "Revisa los campos marcados en rojo antes de publicar."
    }

    return (
        <dialog
            ref={refDialogo}
            className="modal-acceso"
            aria-labelledby={idTitulo}
            onClose={onCerrar}
            onClick={clicEnDialogo}
        >
          {/* noValidate: los errores los mostramos nosotros (en rojo), no el navegador */}
          <form className="modal-acceso-interior" onSubmit={guardar} noValidate>
            <div className="modal-acceso-encabezado">
              <h2 id={idTitulo} className="modal-acceso-titulo">Agregar reseña</h2>
              <button type="button" className="boton-cerrar-modal" aria-label="Cerrar" onClick={onCerrar}>
                <img src={iconoCerrar} alt="" width="24" height="24" />
              </button>
            </div>

            <p className="modal-acceso-descripcion">{descripcion}</p>

            <div className="formulario-modal">
              {/* Calificación: 5 botones de opción (radio) dibujados como estrellas.
                  <fieldset> + <legend> agrupan las 5 opciones bajo un solo nombre para los lectores de pantalla. */}
              <fieldset className={errores.estrellas ? "selector-estrellas con-error" : "selector-estrellas"}>
                <legend>Calificación *</legend>
                <div className="selector-estrellas-opciones">
                  {posiciones.map((posicion) => (
                    <label key={posicion} className="opcion-estrella">
                      <input
                        type="radio"
                        name="estrellas"
                        value={posicion}
                        checked={formulario.estrellas === posicion}
                        onChange={() => setFormulario({ ...formulario, estrellas: posicion })}
                      />
                      {/* Se pintan oscuras todas las estrellas hasta la elegida. Ej: elige 3 → ★★★☆☆ */}
                      <img src={iconoEstrella} alt="" className={posicion > formulario.estrellas ? "vacia" : ""} />
                      {/* Texto solo para lectores de pantalla ("sr-only" lo esconde de la vista) */}
                      <span className="sr-only">{posicion === 1 ? "1 estrella" : posicion + " estrellas"}</span>
                    </label>
                  ))}
                </div>
                {errores.estrellas && <p className="campo-modal-error">{errores.estrellas}</p>}
              </fieldset>

              <CampoTexto id="resena-titulo" etiqueta="Título *" tipo="text"
                valor={formulario.titulo} onCambiar={(valor) => setFormulario({ ...formulario, titulo: valor })}
                placeholder="Ej: Muy sabroso" error={errores.titulo} iconoError={false} />

              {/* Comentario: texto largo (<textarea>). Usa las mismas clases que los otros campos del modal. */}
              <div className={errores.detalle ? "campo-modal con-error" : "campo-modal"}>
                <label htmlFor="resena-detalle">Comentario (opcional)</label>
                <div className="campo-modal-caja campo-modal-caja-larga">
                  <textarea
                    id="resena-detalle"
                    rows={4}
                    value={formulario.detalle}
                    placeholder="¿Cómo llegó? ¿Con qué lo acompañaste?"
                    onChange={(evento) => setFormulario({ ...formulario, detalle: evento.target.value })}
                    aria-invalid={errores.detalle ? true : undefined}
                    aria-describedby={errores.detalle ? "resena-detalle-error" : undefined}
                  />
                </div>
                {errores.detalle && <p id="resena-detalle-error" className="campo-modal-error">{errores.detalle}</p>}
              </div>
            </div>

            {errorGeneral && <p className="mensaje-error-modal" role="alert">{errorGeneral}</p>}

            <div className="acciones-modal-resena">
              <button type="button" className="boton boton-secundario boton-modal" onClick={onCerrar}>Cancelar</button>
              <button type="submit" className="boton boton-primario boton-modal" disabled={guardando}>
                {guardando ? "Publicando..." : "Publicar reseña"}
              </button>
            </div>
          </form>
        </dialog>
    )
}

export { ModalResena }
