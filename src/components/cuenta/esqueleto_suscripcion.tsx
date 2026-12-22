// RESUMEN: esqueleto de carga de "Mi cuenta → Mi suscripción" (Figma "C4.0 ... cargando (skeleton)"):
// piezas grises mientras responde la API. Arriba el nombre del plan con su estado a la derecha,
// la tarjeta "Información de tu suscripción" (2 columnas), la del kit de bienvenida y los 3 botones.
// aria-hidden: el lector de pantalla no lee las piezas grises (el contenedor ya dice "Cargando...").
import "../esqueleto/esqueleto.css"
import "./cuenta.css"

function EsqueletoMiSuscripcion() {
    return (
        <div className="lista-esqueleto-pedidos" aria-busy="true" aria-label="Cargando tu suscripción">
          {/* Encabezado: "Plan contratado", nombre del plan y precio; el estado a la derecha */}
          <div className="encabezado-mi-suscripcion" aria-hidden="true">
            <div className="textos-esqueleto-suscripcion">
              <span className="esqueleto esqueleto-linea" style={{ width: "96px" }}></span>
              <span className="esqueleto esqueleto-titulo-suscripcion"></span>
              <span className="esqueleto esqueleto-linea" style={{ width: "190px" }}></span>
            </div>
            <span className="esqueleto esqueleto-linea esqueleto-badge"></span>
          </div>

          {/* "Información de tu suscripción": título y 4 datos en 2 columnas */}
          <div className="tarjeta-base tarjeta-paso" aria-hidden="true">
            <span className="esqueleto esqueleto-linea" style={{ width: "240px" }}></span>
            <div className="grilla-esqueleto-suscripcion">
              {[1, 2, 3, 4].map((numero) => (
                <div key={numero} className="textos-esqueleto-suscripcion">
                  <span className="esqueleto esqueleto-linea"></span>
                  <span className="esqueleto esqueleto-linea"></span>
                </div>
              ))}
            </div>
          </div>

          {/* "Tu kit de bienvenida": 2 líneas y el estado a la derecha */}
          <div className="tarjeta-base tarjeta-paso kit-mi-suscripcion" aria-hidden="true">
            <div className="textos-esqueleto-suscripcion">
              <span className="esqueleto esqueleto-linea"></span>
              <span className="esqueleto esqueleto-linea"></span>
            </div>
            <span className="esqueleto esqueleto-linea" style={{ width: "104px" }}></span>
          </div>

          {/* Los 3 botones a la derecha: Cancelar · Pausar · Gestionar */}
          <div className="acciones-suscripcion" aria-hidden="true">
            <span className="esqueleto esqueleto-boton-suscripcion" style={{ width: "210px" }}></span>
            <span className="esqueleto esqueleto-boton-suscripcion" style={{ width: "195px" }}></span>
            <span className="esqueleto esqueleto-boton-suscripcion" style={{ width: "215px" }}></span>
          </div>
        </div>
    )
}

export {EsqueletoMiSuscripcion}
