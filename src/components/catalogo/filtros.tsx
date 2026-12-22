// RESUMEN: panel de filtros de la izquierda del catálogo (Figma "Categorías checkbox" + "Filtros desktop").
// Arriba: las categorías con cuadritos para marcar, más la opción "Todos".
// Abajo: los selectores de Productor, Conservación y Disponibilidad (con o sin stock).
// No guardan nada: solo muestran lo que les dice la página y le avisan cuando cambia algo.
import "../estilosPLP/estilosPLP.css"
import type { CategoriaApi, ProveedorApi } from "../../datos/api"
import { nombreConservacion } from "../../datos/conservacion"

type FiltrosCatalogoProps = {
    categorias: CategoriaApi[]                   // las categorías que llegaron de la API
    categoriasElegidas: number[]                 // id de las categorías marcadas, ej: [1]
    onCambiarCategoria: (id: number) => void     // se llama al marcar o desmarcar una categoría
    onTodasLasCategorias: () => void             // se llama al marcar "Todos" (desmarca las demás)
    proveedores: ProveedorApi[]                  // los productores que llegaron de la API
    productorElegido: number                     // id del productor elegido (0 = todos)
    onCambiarProductor: (id: number) => void     // se llama al elegir otro productor
    conservaciones: string[]                     // tipos de conservación que existen, ej: ["AMBIENTE", "REFRIGERADO"]
    conservacionElegida: string                  // la elegida ("" = todas)
    onCambiarConservacion: (tipo: string) => void
    disponibilidadElegida: string                // "con-stock", "sin-stock" o "" (= todos)
    onCambiarDisponibilidad: (disponibilidad: string) => void
}

function FiltrosCatalogo({
    categorias, categoriasElegidas, onCambiarCategoria, onTodasLasCategorias,
    proveedores, productorElegido, onCambiarProductor,
    conservaciones, conservacionElegida, onCambiarConservacion,
    disponibilidadElegida, onCambiarDisponibilidad,
}: FiltrosCatalogoProps){
    return(
        <aside className="filtros" aria-label="Filtros">
        <fieldset className="grupo-filtros">
          <legend>Categorías</legend>
          {/* "Todos" está marcado cuando no hay ninguna categoría elegida */}
          <label className="filtro-opcion">
            <input
              type="checkbox"
              name="categoria"
              checked={categoriasElegidas.length === 0}
              onChange={onTodasLasCategorias}
            /> Todos
          </label>
          {categorias.map((categoria) => (
            <label key={categoria.id} className="filtro-opcion">
              {/* Está marcada si su id está en la lista de elegidas */}
              <input
                type="checkbox"
                name="categoria"
                value={categoria.id}
                checked={categoriasElegidas.includes(categoria.id)}
                onChange={() => onCambiarCategoria(categoria.id)}
              /> {categoria.nombre}
            </label>
          ))}
        </fieldset>

        <div className="bloque-selectores">
          <h2 className="titulo-filtros">Filtros</h2>

          <label className="selector-filtro">
            Productor
            {/* El value de un <select> siempre es texto: Number() lo pasa a número ("2" → 2) */}
            <select className="campo-select" value={productorElegido} onChange={(evento) => onCambiarProductor(Number(evento.target.value))}>
              <option value={0}>Seleccionar</option>
              {proveedores.map((proveedor) => (
                <option key={proveedor.id} value={proveedor.id}>{proveedor.nombre}</option>
              ))}
            </select>
          </label>

          <label className="selector-filtro">
            Conservación
            <select className="campo-select" value={conservacionElegida} onChange={(evento) => onCambiarConservacion(evento.target.value)}>
              <option value="">Seleccionar</option>
              {conservaciones.map((tipo) => (
                <option key={tipo} value={tipo}>{nombreConservacion(tipo)}</option>
              ))}
            </select>
          </label>

          <label className="selector-filtro">
            Disponibilidad
            <select className="campo-select" value={disponibilidadElegida} onChange={(evento) => onCambiarDisponibilidad(evento.target.value)}>
              <option value="">Seleccionar</option>
              <option value="con-stock">Con stock</option>
              <option value="sin-stock">Sin stock</option>
            </select>
          </label>
        </div>
      </aside>

    )
}

export {FiltrosCatalogo}
