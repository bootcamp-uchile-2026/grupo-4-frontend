// RESUMEN: editor del "Perfil sensorial" dentro del modal de producto del panel de administración.
// Muestra una fila por atributo (Nombre, Nivel del 1 al 5 y Texto) con un botón "Quitar",
// y abajo "+ Agregar atributo". No está en el Figma del modal: lo pide la ficha de la página del producto.
// No guarda nada solo: cada cambio le entrega la lista nueva al modal (onCambiar).
import { CampoTexto, CampoSelect } from "../cuenta/campos_modal"
import { filaPerfilVacia } from "../../datos/admin_productos"
import type { FilaPerfil } from "../../datos/admin_productos"

// Las opciones del menú "Nivel".
const NIVELES = ["1", "2", "3", "4", "5"]

type EditorPerfilSensorialProps = {
    filas: FilaPerfil[]
    onCambiar: (filas: FilaPerfil[]) => void
    error?: string          // un solo mensaje para toda la lista (ej: "Cada atributo necesita un nombre")
}

function EditorPerfilSensorial({ filas, onCambiar, error }: EditorPerfilSensorialProps) {

    // Cambia un dato de UNA fila. map arma una lista nueva: la fila "posicion" va con el cambio,
    // las demás quedan iguales.
    function cambiarFila(posicion: number, campo: keyof FilaPerfil, valor: string) {
        const nuevas = filas.map((fila, indice) => {
            if (indice === posicion) {
                return { ...fila, [campo]: valor }
            }
            return fila
        })
        onCambiar(nuevas)
    }

    // Quita la fila "posicion": filter se queda con todas las demás.
    function quitarFila(posicion: number) {
        onCambiar(filas.filter((_fila, indice) => indice !== posicion))
    }

    // Agrega una fila vacía al final ([...filas] copia la lista).
    function agregarFila() {
        onCambiar([...filas, filaPerfilVacia])
    }

    return (
        <fieldset className="editor-perfil">
          <legend className="etiqueta-editor-perfil">Perfil sensorial</legend>

          {filas.length === 0 && (
            <p className="texto-editor-perfil">Sin atributos. Ej: Intensidad 4 de 5, "Marcada".</p>
          )}

          {/* key = posición: las filas no tienen id propio */}
          {filas.map((fila, indice) => (
            <div key={indice} className="fila-editor-perfil">
              <CampoTexto id={"perfil-nombre-" + indice} etiqueta={"Atributo " + (indice + 1)} tipo="text"
                valor={fila.nombre} onCambiar={(valor) => cambiarFila(indice, "nombre", valor)}
                placeholder="Ej: Intensidad" marcarError={Boolean(error) && fila.nombre.trim() === ""} />
              <CampoSelect id={"perfil-nivel-" + indice} etiqueta="Nivel (1-5)"
                valor={fila.nivel} onCambiar={(valor) => cambiarFila(indice, "nivel", valor)}>
                {NIVELES.map((nivel) => (
                  <option key={nivel} value={nivel}>{nivel}</option>
                ))}
              </CampoSelect>
              <CampoTexto id={"perfil-texto-" + indice} etiqueta="Texto" tipo="text"
                valor={fila.texto} onCambiar={(valor) => cambiarFila(indice, "texto", valor)}
                placeholder="Ej: Marcada" />
              <button type="button" className="boton boton-terciario boton-quitar-perfil"
                aria-label={"Quitar atributo " + (indice + 1)} onClick={() => quitarFila(indice)}>
                Quitar
              </button>
            </div>
          ))}

          {error && <p className="campo-modal-error" role="alert">{error}</p>}

          <button type="button" className="boton boton-terciario boton-agregar-perfil" onClick={agregarFila}>
            + Agregar atributo
          </button>
        </fieldset>
    )
}

export { EditorPerfilSensorial }
