// RESUMEN: sección "Direcciones de entrega" de "Mi cuenta → Mis datos" (Figma C6, nodo 26:12936).
// Cada dirección es una tarjeta con un pin, la dirección en una línea y un lápiz para editarla.
// Si tiene alias ("Casa") va arriba en negrita, y la predeterminada lleva la etiqueta "Predeterminada"
// (las dos cosas no están en el Figma: las agrega la API de direcciones).
// Abajo va el enlace "+ Agregar dirección". Al editar o agregar, en ese lugar aparece el formulario.
// Qué formulario está abierto lo decide la página (así hay uno solo abierto a la vez en Mis datos).
// Las direcciones vienen de la API: mientras llegan dice "Cargando tus direcciones..." y si falla, lo avisa.
import { FormularioDireccion } from "./formulario_direccion"
import { direccionCompleta } from "../../datos/checkout"
import { direccionVacia } from "../../datos/direcciones"
import type { DireccionGuardada, FormularioDireccionCuenta } from "../../datos/direcciones"
import iconoPin from "../../assets/iconos/ubicacion-cafe.svg"
import iconoEditar from "../../assets/iconos/editar.svg"
import "./cuenta.css"

type DireccionesEntregaProps = {
    direcciones: DireccionGuardada[]                         // las de esta cuenta
    cargando: boolean                                        // true = todavía no llegan de la API
    error: string                                            // "" = sin error
    abierto: string                                          // qué formulario está abierto ("" = ninguno)
    onAbrir: (cual: string) => void                          // abre un formulario. Ej: "direccion-nueva"
    onCerrar: () => void                                     // cierra el formulario sin guardar
    onGuardar: (datos: FormularioDireccionCuenta, id: number) => Promise<void>   // id = 0 si es nueva
    onEliminar: (id: number) => Promise<void>
}

function DireccionesEntrega({ direcciones, cargando, error, abierto, onAbrir, onCerrar, onGuardar, onEliminar }: DireccionesEntregaProps) {
    return (
        <div className="seccion-mis-datos seccion-direcciones">
          <h2 className="titulo-seccion-mis-datos">Direcciones de entrega</h2>

          {cargando && <p className="texto-muted">Cargando tus direcciones...</p>}
          {error !== "" && <p className="texto-muted" role="alert">{error}</p>}

          {!cargando && error === "" && direcciones.length === 0 && abierto !== "direccion-nueva" && (
            <p className="texto-muted">Todavía no tienes direcciones guardadas. Agrégalas para elegirlas rápido al comprar.</p>
          )}

          {direcciones.length > 0 && (
            <ul className="lista-direcciones">
              {direcciones.map((direccion) => (
                <li key={direccion.id}>
                  {/* Si esta es la que se está editando, en vez de la tarjeta va el formulario */}
                  {abierto === "direccion-" + direccion.id ? (
                    <FormularioDireccion
                      inicial={direccion}
                      titulo="Editar dirección"
                      onGuardar={(datos) => onGuardar(datos, direccion.id)}
                      onCancelar={onCerrar}
                      onEliminar={() => onEliminar(direccion.id)}
                    ></FormularioDireccion>
                  ) : (
                    <div className="item-direccion">
                      <img src={iconoPin} alt="" width="20" height="20" />
                      <div className="texto-item-direccion">
                        {/* Alias y "Predeterminada" solo si los tiene */}
                        {(direccion.alias !== "" || direccion.esPredeterminado) && (
                          <span className="encabezado-item-direccion">
                            {direccion.alias !== "" && <strong>{direccion.alias}</strong>}
                            {direccion.esPredeterminado && <span className="etiqueta-predeterminada">Predeterminada</span>}
                          </span>
                        )}
                        <p>{direccionCompleta(direccion)}</p>
                      </div>
                      {/* aria-label dice CUÁL dirección se edita (el lápiz solo no lo dice) */}
                      <button
                        type="button"
                        className="boton-editar-direccion"
                        aria-label={"Editar dirección " + direccionCompleta(direccion)}
                        onClick={() => onAbrir("direccion-" + direccion.id)}
                      >
                        <img src={iconoEditar} alt="" width="20" height="20" />
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}

          {/* "+ Agregar dirección": al apretarlo, en su lugar aparece el formulario vacío.
              No se ofrece mientras cargan o si la API falló. */}
          {abierto === "direccion-nueva" ? (
            <FormularioDireccion
              inicial={direccionVacia}
              titulo="Nueva dirección"
              onGuardar={(datos) => onGuardar(datos, 0)}
              onCancelar={onCerrar}
            ></FormularioDireccion>
          ) : (
            !cargando && error === "" && (
              <button type="button" className="enlace-agregar-direccion" onClick={() => onAbrir("direccion-nueva")}>
                + Agregar dirección
              </button>
            )
          )}
        </div>
    )
}

export { DireccionesEntrega }
