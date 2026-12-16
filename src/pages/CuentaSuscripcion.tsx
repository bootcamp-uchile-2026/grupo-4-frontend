// RESUMEN: página "Mi cuenta → Mi suscripción" (/cuenta/suscripcion).
// Figma: "C4. Mi suscripción activa" y "C5. Mi suscripción pausada".
// Muestra el plan, su estado (Activa / Pausada), las fechas, el kit de bienvenida
// y los botones para cancelar, pausar (o reactivar) y gestionar, a la derecha como en el Figma.
// Todo es LOCAL (se guarda en el navegador): la API todavía no tiene suscripciones de usuario.

import { useState } from "react"
import { Link } from "react-router"
import { MenuLateral } from "../components/cuenta/menu_lateral"
import { AccesoCuenta } from "../components/cuenta/acceso_cuenta"
import { PausarSuscripcion } from "../components/cuenta/pausar_suscripcion"
import { CancelarSuscripcion } from "../components/cuenta/cancelar_suscripcion"
import { formatoPrecio } from "../components/carrito/formato_precio"
import { Footer } from "../components/footer/footer"
import "../components/cuenta/cuenta.css"
import "../components/suscripcion/suscripcion.css"
import { estilos } from "../datos/suscripcion"
import type { Suscripcion } from "../datos/suscripcion"
import { fechaDentroDe, fechaLarga, primeraEntrega } from "../datos/fechas"
import type { Usuario } from "../datos/usuario"

type CuentaSuscripcionProps = {
    usuario: Usuario | null
    suscripcion: Suscripcion | null
    onCuentaCreada: (usuario: Usuario) => void
    onCerrarSesion: () => void
    // Guarda la suscripción cambiada en App (o null para cancelarla).
    onCambiarSuscripcion: (suscripcion: Suscripcion | null) => void
}

function CuentaSuscripcion({ usuario, suscripcion, onCuentaCreada, onCerrarSesion, onCambiarSuscripcion }: CuentaSuscripcionProps) {
    // Qué panel se ve debajo de los botones: "" (ninguno), "pausar" o "cancelar".
    const [panel, setPanel] = useState("")
    // Mensaje de confirmación después de una acción (ej: "Tu suscripción quedó pausada..."). "" = ninguno.
    const [aviso, setAviso] = useState("")

    // Sin sesión: mostramos el ingreso (igual que en Mi cuenta).
    if (!usuario) {
        return (
            <>
            <main className="contenedor contenedor-principal-centrado">
              <AccesoCuenta titulo="Crea tu cuenta para ver tu suscripción" modoInicial="ingresar" onCuentaCreada={onCuentaCreada}></AccesoCuenta>
            </main>
            <Footer></Footer>
            </>
        )
    }

    // ---------- Acciones ----------

    // Pausa la suscripción por "meses" meses (cada mes = 30 días).
    function pausar(meses: number) {
        if (!suscripcion) {
            return
        }
        const hasta = fechaLarga(fechaDentroDe(meses * 30), false)
        // "...suscripcion" copia todo, y después cambiamos solo el estado y la fecha.
        onCambiarSuscripcion({ ...suscripcion, estado: "pausada", pausadaHasta: hasta })
        setPanel("")
        setAviso("Tu suscripción quedó pausada hasta el " + hasta + ".")
    }

    // Reactiva una suscripción pausada: calculamos de nuevo la próxima caja y el próximo cobro.
    function reactivar() {
        if (!suscripcion) {
            return
        }
        onCambiarSuscripcion({
            ...suscripcion,
            estado: "activa",
            pausadaHasta: "",
            proximaCaja: fechaLarga(primeraEntrega(suscripcion.entregas), true),
            proximoCobro: fechaLarga(fechaDentroDe(30), false),
        })
        setPanel("")
        setAviso("¡Qué bueno tenerte de vuelta! Tu suscripción está activa otra vez.")
    }

    // Cancela: la suscripción deja de existir (null).
    function cancelar() {
        onCambiarSuscripcion(null)
        setPanel("")
        setAviso("Tu suscripción fue cancelada. Ya no recibirás cajas ni se te cobrará.")
    }

    // ---------- Lo que se muestra ----------
    return (
        <>
        <main className="contenedor contenedor-perfil">
          <MenuLateral paginaActual="suscripcion" usuario={usuario} onCerrarSesion={onCerrarSesion}></MenuLateral>

          <section className="panel-contenido panel-suscripcion">
            {/* role="status": el lector de pantalla lee el aviso apenas aparece */}
            {aviso !== "" && <p className="aviso-accion" role="status">{aviso}</p>}

            {/* Sin suscripción (nunca tuvo, o la acaba de cancelar) */}
            {!suscripcion && (
              <div className="tarjeta-base tarjeta-paso sin-suscripcion">
                <h2 className="titulo-tarjeta-paso">Aún no tienes una suscripción</h2>
                <p className="texto-muted">Elige un plan y recibe cada mes productos artesanales en tu casa.</p>
                <Link to="/suscripcion" className="boton boton-primario boton-lg">Ver planes</Link>
              </div>
            )}

            {suscripcion && (
              <DetalleSuscripcion
                suscripcion={suscripcion}
                panel={panel}
                onAbrirPanel={(nombre) => { setPanel(nombre); setAviso("") }}
                onPausar={pausar}
                onReactivar={reactivar}
                onCancelar={cancelar}
              ></DetalleSuscripcion>
            )}
          </section>
        </main>
        <Footer></Footer>
        </>
    )
}

// ---------------------------------------------------------------------
// DetalleSuscripcion: todo lo que se ve cuando SÍ hay suscripción.
// Lo separamos en otra función para que la página de arriba quede más corta y fácil de leer.
// ---------------------------------------------------------------------
type DetalleSuscripcionProps = {
    suscripcion: Suscripcion
    panel: string                              // "", "pausar" o "cancelar"
    onAbrirPanel: (nombre: string) => void     // abre un panel ("" lo cierra)
    onPausar: (meses: number) => void
    onReactivar: () => void
    onCancelar: () => void
}

function DetalleSuscripcion({ suscripcion, panel, onAbrirPanel, onPausar, onReactivar, onCancelar }: DetalleSuscripcionProps) {
    const plan = suscripcion.plan
    const estaPausada = suscripcion.estado === "pausada"

    // Texto del kit. Ej: "Indoor — En casa: Descorchador, Pack 4 individuales y Pack 4 copas colores."
    let nombreEstilo = ""
    for (const opcion of estilos) {
        if (opcion.id === suscripcion.estilo) {
            nombreEstilo = opcion.antetitulo + " — " + opcion.titulo
        }
    }
    const textoKit = nombreEstilo + ": " + unirConY(suscripcion.regalos) + "."

    return (
        <>
        {/* Encabezado: nombre del plan y el estado a la derecha */}
        <div className="encabezado-mi-suscripcion">
          <div>
            <p className="dato-etiqueta">Plan contratado</p>
            <h1>{plan.nombre}</h1>
            <p className="texto-muted">{formatoPrecio(plan.precio)}/mes · {plan.productosMes} productos</p>
          </div>
          {/* La clase cambia el color: verde si está activa, amarillo si está pausada */}
          <span className={estaPausada ? "badge-estado badge-pausada" : "badge-estado badge-activa"}>
            {estaPausada ? "Pausada" : "Activa"}
          </span>
        </div>

        <section className="tarjeta-base tarjeta-paso">
          <h2 className="titulo-tarjeta-paso">Información de tu suscripción</h2>
          <dl className="datos-grilla datos-grilla-2">
            <div className="dato">
              <dt>Próxima entrega</dt>
              <dd>{estaPausada ? "Pausada hasta el " + suscripcion.pausadaHasta : suscripcion.proximaCaja}</dd>
            </div>
            <div className="dato">
              <dt>Próximo cobro</dt>
              <dd>{estaPausada ? "Sin cobro mientras esté pausada" : suscripcion.proximoCobro}</dd>
            </div>
            <div className="dato">
              <dt>Dirección de despacho</dt>
              <dd>{suscripcion.direccion}</dd>
            </div>
            <div className="dato">
              <dt>Método de pago</dt>
              <dd>{suscripcion.tarjeta}</dd>
            </div>
          </dl>
        </section>

        <section className="tarjeta-base tarjeta-paso kit-mi-suscripcion">
          <div className="encabezado-tarjeta-paso">
            <h2>Tu kit de bienvenida</h2>
            <p>{textoKit}</p>
          </div>
          <p className="kit-estado">En preparación</p>
        </section>

        {/* Botones a la derecha, en el orden del Figma (C4): Cancelar · Pausar · Gestionar.
            El del medio cambia: "Pausar" si está activa, "Reactivar" si está pausada. */}
        <div className="acciones-suscripcion">
          <button type="button" className="boton boton-terciario" onClick={() => onAbrirPanel("cancelar")}>
            Cancelar suscripción
          </button>
          {estaPausada ? (
            <button type="button" className="boton boton-secundario" onClick={onReactivar}>
              Reactivar suscripción
            </button>
          ) : (
            <button type="button" className="boton boton-secundario" onClick={() => onAbrirPanel("pausar")}>
              Pausar suscripción
            </button>
          )}
          {/* "Gestionar" lleva a cambiar de plan (el Figma no muestra qué hace: confirmarlo con diseño) */}
          <Link to="/suscripcion#planes" className="boton boton-primario">Gestionar suscripción</Link>
        </div>

        {/* El panel que corresponda (o ninguno) */}
        {panel === "pausar" && (
          <PausarSuscripcion onConfirmar={onPausar} onVolver={() => onAbrirPanel("")}></PausarSuscripcion>
        )}
        {panel === "cancelar" && (
          <CancelarSuscripcion nombrePlan={plan.nombre} onConfirmar={onCancelar} onVolver={() => onAbrirPanel("")}></CancelarSuscripcion>
        )}
        </>
    )
}

// Une una lista de textos con comas y una "y" antes del último.
// Ej: ["Portavelas", "Copas"] → "Portavelas y Copas"; ["A", "B", "C"] → "A, B y C".
function unirConY(lista: string[]) {
    if (lista.length <= 1) {
        return lista.join("")
    }
    const todosMenosElUltimo = lista.slice(0, -1)   // slice(0, -1) = todos menos el último
    const ultimo = lista[lista.length - 1]
    return todosMenosElUltimo.join(", ") + " y " + ultimo
}

export {CuentaSuscripcion}
