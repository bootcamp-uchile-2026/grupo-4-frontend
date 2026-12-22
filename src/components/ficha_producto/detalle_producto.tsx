// RESUMEN: los tres bloques de detalle de la ficha de producto (Figma 551:52518 "Detalle del queso"):
// - "Perfil sensorial": una fila por atributo (ej: Intensidad ●●●●○ Intensa) y la nota abajo.
// - "Lote y fechas": Elaborado, Consumir antes de y Lote.
// - "Ideal para acompañar": chips verdes (ej: Vino tinto, Membrillo).
// Los datos vienen de la API (desde diciembre de 2026). Cada bloque solo aparece si el producto
// tiene esos datos: así los productos que todavía no los tienen no muestran cajas vacías.
import type { ProductoApi } from "../../datos/api"

type DetalleProductoProps = {
    producto: ProductoApi
}

// Los 5 puntos de la escala. Solo necesitamos algo que recorrer con map.
const PUNTOS_ESCALA = [1, 2, 3, 4, 5]

// Pasa una fecha de la API a "12/09/2026". "" si no hay fecha.
// timeZone "UTC": sin esto, al pasarla a la hora de Chile la medianoche retrocede un día.
function fechaCorta(fecha: string | null) {
    if (!fecha) {
        return ""
    }
    // toLocaleDateString la escribe a la chilena ("12-09-2026") y replaceAll cambia los "-" por "/".
    return new Date(fecha).toLocaleDateString("es-CL", { timeZone: "UTC" }).replaceAll("-", "/")
}

function DetalleProducto({ producto }: DetalleProductoProps) {
    // "|| []": si la API no manda la lista, usamos una vacía (así .length no falla).
    const perfil = producto.perfilSensorial || []
    const acompanamientos = producto.acompanamientos || []
    const elaborado = fechaCorta(producto.fechaElaboracion)
    const vence = fechaCorta(producto.fechaVencimiento)

    // ¿Hay algo que mostrar en cada bloque?
    const hayPerfil = perfil.length > 0 || Boolean(producto.nota)
    const hayFechas = elaborado !== "" || vence !== "" || Boolean(producto.lote)

    return (
        <>
          {hayPerfil && (
            <div className="caja-ficha">
              <h2>Perfil sensorial</h2>
              {perfil.map((atributo) => (
                <div key={atributo.nombre} className="fila-perfil">
                  <span className="nombre-perfil">{atributo.nombre}</span>
                  {/* Escala de 5 puntos: los primeros "nivel" van pintados. La lee el texto de al lado. */}
                  <span className="escala-perfil" aria-hidden="true">
                    {PUNTOS_ESCALA.map((punto) => (
                      <span key={punto} className={punto <= atributo.nivel ? "punto-perfil lleno" : "punto-perfil"}></span>
                    ))}
                  </span>
                  {/* Para lectores de pantalla: "4 de 5" */}
                  <span className="sr-only">{atributo.nivel} de 5:</span>
                  <strong className="texto-perfil">{atributo.texto}</strong>
                </div>
              ))}
              {producto.nota && <p className="nota-ficha">{producto.nota}</p>}
            </div>
          )}

          {hayFechas && (
            <div className="caja-ficha">
              <h2>Lote y fechas</h2>
              <div className="fechas-ficha">
                {elaborado !== "" && (
                  <div className="dato-ficha">
                    <span>Elaborado</span>
                    <strong>{elaborado}</strong>
                  </div>
                )}
                {vence !== "" && (
                  <div className="dato-ficha">
                    <span>Consumir antes de</span>
                    <strong>{vence}</strong>
                  </div>
                )}
                {producto.lote && (
                  <div className="dato-ficha">
                    <span>Lote</span>
                    <strong>{producto.lote}</strong>
                  </div>
                )}
              </div>
              <p className="nota-ficha">Las fechas corresponden al lote que se despacha.</p>
            </div>
          )}

          {acompanamientos.length > 0 && (
            <div className="acompanar-ficha">
              <h2>Ideal para acompañar</h2>
              <ul className="chips-ficha">
                {acompanamientos.map((texto) => (
                  <li key={texto} className="chip-ficha">{texto}</li>
                ))}
              </ul>
            </div>
          )}
        </>
    )
}

export { DetalleProducto }
