// RESUMEN: modal "Nueva categoría" / "Editar categoría" del panel de administración
// (Figma A3.1 Nueva, A3.2 Editar y A3.1b Error de validación).
// - Sin categoría = crea una (POST /categorias). Con categoría = la edita (PATCH /categorias/{id}).
// - Diferencia con el Figma: la API de categorías solo guarda el NOMBRE. No tiene imagen ni
//   descripción, así que esos dos campos del Figma no se muestran (quedan anotados para backend).
import { useEffect, useId, useRef, useState } from "react"
import { CampoTexto } from "../cuenta/campos_modal"
import { URL_CATEGORIAS, fetchConLimite, leerMensajeError } from "../../datos/api"
import type { CategoriaApi } from "../../datos/api"
import iconoCerrar from "../../assets/iconos/cerrar.svg"
import "../estilos/estilos.css"
import "../cuenta/modal_acceso.css"
import "./admin.css"

// Largo máximo del nombre según Swagger (CreateCategoriaDto: maxLength 100).
const LARGO_MAXIMO_NOMBRE = 100

type ModalCategoriaProps = {
    categoria: CategoriaApi | null                 // null = "Nueva categoría"; si no, la que se edita
    token: string                                  // la "pulsera" del ADMIN: sin ella la API responde 401
    onGuardado: (categoria: CategoriaApi) => void  // la página cierra el modal y actualiza la tabla
    onCerrar: () => void                           // la X, "Cancelar", la tecla Esc o un clic afuera
}

function ModalCategoria({ categoria, token, onGuardado, onCerrar }: ModalCategoriaProps) {
    const idTitulo = useId()
    const refDialogo = useRef<HTMLDialogElement>(null)

    // Al editar, el campo empieza con el nombre actual. Al crear, vacío.
    let nombreInicial = ""
    if (categoria !== null) {
        nombreInicial = categoria.nombre
    }
    const [nombre, setNombre] = useState(nombreInicial)
    const [errorNombre, setErrorNombre] = useState("")
    const [guardando, setGuardando] = useState(false)
    const [errorGeneral, setErrorGeneral] = useState("")

    // Abrimos el <dialog> como "modal" al aparecer (igual que los otros modales).
    useEffect(() => {
        const dialogo = refDialogo.current
        if (dialogo && !dialogo.open) {
            dialogo.showModal()
        }
    }, [])

    function clicEnDialogo(evento: React.MouseEvent<HTMLDialogElement>) {
        if (evento.target === evento.currentTarget) {
            onCerrar()
        }
    }

    // Es un solo campo con dos reglas, así que lo revisamos con if (sin Zod), igual que en "Crear cuenta".
    // Devuelve el mensaje de error, o "" si está bien.
    function revisarNombre(texto: string) {
        if (texto.trim() === "") {
            return "Ingresa nombre de la categoría"
        }
        if (texto.trim().length > LARGO_MAXIMO_NOMBRE) {
            return "Usa como máximo " + LARGO_MAXIMO_NOMBRE + " letras"
        }
        return ""
    }

    async function guardar(evento: React.FormEvent<HTMLFormElement>) {
        evento.preventDefault()   // evita que el navegador recargue la página

        const error = revisarNombre(nombre)
        setErrorNombre(error)
        if (error !== "") {
            return
        }

        setGuardando(true)
        setErrorGeneral("")

        // Nueva = POST a /categorias. Editar = PATCH a /categorias/{id}.
        let url = URL_CATEGORIAS
        let metodo = "POST"
        if (categoria !== null) {
            url = URL_CATEGORIAS + "/" + categoria.id
            metodo = "PATCH"
        }

        // Desde diciembre de 2026 la API recibe la categoría como formulario con archivos (multipart/form-data),
        // igual que los productos, porque ahora también puede llevar imagen y descripción.
        // FormData arma ese formulario: append agrega cada campo con su nombre.
        const datos = new FormData()
        datos.append("nombre", nombre.trim())

        try {
            const respuesta = await fetchConLimite(url, {
                method: metodo,
                // Sin "Content-Type": con FormData el navegador lo pone solo (con el separador que necesita).
                headers: { "Authorization": "Bearer " + token },
                body: datos,
            })
            if (respuesta.status === 401) {
                throw new Error("Tu sesión expiró. Cierra sesión y vuelve a ingresar para guardar.")
            }
            // 409 = "conflicto": ya existe una categoría con ese nombre. Lo marcamos en el campo (en rojo).
            if (respuesta.status === 409) {
                setErrorNombre("Ya existe una categoría con ese nombre")
                setGuardando(false)
                return
            }
            if (!respuesta.ok) {
                throw new Error(await leerMensajeError(respuesta))
            }
            const guardada: CategoriaApi = await respuesta.json()
            onGuardado(guardada)
        } catch (errorApi) {
            console.error("Error:", errorApi)
            if (errorApi instanceof Error) {
                setErrorGeneral(errorApi.message)
            } else {
                setErrorGeneral(String(errorApi))
            }
        }
        setGuardando(false)
    }

    // Textos que cambian entre Nueva y Editar (Figma A3.1 y A3.2).
    let titulo = "Nueva categoría"
    let descripcion = "Completa los datos de la categoría. Los campos con * son obligatorios."
    let textoBoton = "Guardar categoría"
    if (categoria !== null) {
        titulo = "Editar categoría"
        descripcion = "Actualiza los datos de la categoría " + categoria.nombre + "."
        textoBoton = "Guardar cambios"
    }
    // Si hay error, la descripción pide revisarlo (Figma A3.1b).
    if (errorNombre !== "") {
        descripcion = "Revisa los campos marcados en rojo antes de guardar."
    }

    return (
        <dialog
            ref={refDialogo}
            className="modal-acceso modal-admin"
            aria-labelledby={idTitulo}
            onClose={onCerrar}
            onClick={clicEnDialogo}
        >
          {/* noValidate: los errores los mostramos nosotros (en rojo, como el Figma), no el navegador */}
          <form className="modal-acceso-interior" onSubmit={guardar} noValidate>
            <div className="modal-acceso-encabezado">
              <h2 id={idTitulo} className="modal-acceso-titulo">{titulo}</h2>
              <button type="button" className="boton-cerrar-modal" aria-label="Cerrar" onClick={onCerrar}>
                <img src={iconoCerrar} alt="" width="24" height="24" />
              </button>
            </div>

            <p className="modal-acceso-descripcion">{descripcion}</p>

            <CampoTexto id="categoria-nombre" etiqueta="Nombre de la categoría *" tipo="text"
              valor={nombre} onCambiar={setNombre}
              placeholder="Ej: Quesos" error={errorNombre} />

            {errorGeneral && <p className="mensaje-error-modal" role="alert">{errorGeneral}</p>}

            <div className="acciones-modal-admin">
              <button type="button" className="boton boton-secundario boton-modal" onClick={onCerrar}>Cancelar</button>
              <button type="submit" className="boton boton-primario boton-modal" disabled={guardando}>
                {guardando ? "Guardando..." : textoBoton}
              </button>
            </div>
          </form>
        </dialog>
    )
}

export { ModalCategoria }
