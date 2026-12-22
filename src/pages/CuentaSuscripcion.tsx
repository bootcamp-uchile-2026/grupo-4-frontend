// RESUMEN: página "Mi cuenta → Mi suscripción" (/cuenta/suscripcion).
// Figma: "C4. Mi suscripción activa" y "C5. Mi suscripción pausada".
// Muestra el plan, su estado (Activa / Pausada), las fechas, el kit de bienvenida
// y los botones para cancelar, pausar (o reactivar) y gestionar, a la derecha como en el Figma.
// Desde dic 2026 todo es con la API (/usuarios/me/suscripcion): App la pide al iniciar sesión,
// y aquí se pausa (PATCH estado "pausada" + pausaHasta), se reactiva (PATCH estado "activa") o se cancela (DELETE).
// La dirección y la tarjeta se muestran buscando sus ids entre las guardadas en la cuenta.
// Mientras llega la suscripción se ve el esqueleto "C4.0".

import { useEffect, useState } from "react"
import { Link } from "react-router"
import { MenuLateral } from "../components/cuenta/menu_lateral"
import { AccesoCuenta } from "../components/cuenta/acceso_cuenta"
import { PausarSuscripcion } from "../components/cuenta/pausar_suscripcion"
import { CancelarSuscripcion } from "../components/cuenta/cancelar_suscripcion"
import { EsqueletoMiSuscripcion } from "../components/cuenta/esqueleto_suscripcion"
import { formatoPrecio } from "../components/carrito/formato_precio"
import { Footer } from "../components/footer/footer"
import "../components/cuenta/cuenta.css"
import "../components/suscripcion/suscripcion.css"
import { estilos, textoEntrega } from "../datos/suscripcion"
import type { Suscripcion } from "../datos/suscripcion"
import { cancelarSuscripcion, editarSuscripcion } from "../datos/suscripcion_api"
import { pedirMetodosPago, textoTarjeta } from "../datos/compra_api"
import type { MetodoPagoApi } from "../datos/compra_api"
import { direccionCompleta } from "../datos/checkout"
import type { DireccionGuardada } from "../datos/direcciones"
import { fechaDentroDe, fechaDesdeApi, fechaLarga, fechaParaApi } from "../datos/fechas"
import type { Usuario } from "../datos/usuario"

type CuentaSuscripcionProps = {
    usuario: Usuario | null
    suscripcion: Suscripcion | null
    cargando: boolean                      // true = la suscripción todavía llega de la API
    error: string                          // error al pedirla ("" = sin error)
    direcciones: DireccionGuardada[]       // para escribir la dirección de despacho
    onCuentaCreada: (usuario: Usuario) => void
    onCerrarSesion: () => void
    // Guarda la suscripción cambiada en App (o null para cancelarla).
    onCambiarSuscripcion: (suscripcion: Suscripcion | null) => void
}

function CuentaSuscripcion({ usuario, suscripcion, cargando, error, direcciones, onCuentaCreada, onCerrarSesion, onCambiarSuscripcion }: CuentaSuscripcionProps) {
    // Qué panel se ve debajo de los botones: "" (ninguno), "pausar" o "cancelar".
    const [panel, setPanel] = useState("")
    // Mensaje de confirmación después de una acción (ej: "Tu suscripción quedó pausada..."). "" = ninguno.
    const [aviso, setAviso] = useState("")
    // Error de la API al pausar, reactivar o cancelar ("" = ninguno).
    const [errorAccion, setErrorAccion] = useState("")
    // true = esperando a la API (los botones se desactivan para no apretarlos dos veces).
    const [procesando, setProcesando] = useState(false)
    // Las tarjetas guardadas (para escribir "Visa terminada en 4242"), con el token que las pidió.
    const [tarjetas, setTarjetas] = useState<{ token: string, lista: MetodoPagoApi[] }>({ token: "", lista: [] })

    const token = usuario ? usuario.token : ""

    // Pedimos las tarjetas guardadas de la cuenta.
    useEffect(() => {
        if (token === "") {
            return
        }
        let vigente = true   // pasa a false si se cierra la página antes de que responda la API
        async function cargarTarjetas() {
            try {
                const lista = await pedirMetodosPago(token)
                if (vigente) {
                    setTarjetas({ token: token, lista: lista })
                }
            } catch (error) {
                console.error("Error al cargar las tarjetas:", error)
            }
        }
        cargarTarjetas()
        return () => { vigente = false }
    }, [token])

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

    // Hace una acción con la API: muestra el aviso si sale bien, o el error si falla.
    // "accion" es una función async que devuelve cómo quedó la suscripción (null = cancelada).
    async function hacerAccion(accion: () => Promise<Suscripcion | null>, textoAviso: string) {
        setAviso("")
        setErrorAccion("")
        setProcesando(true)
        try {
            const nueva = await accion()
            onCambiarSuscripcion(nueva)
            setPanel("")
            setAviso(textoAviso)
        } catch (error) {
            console.error("Error en la suscripción:", error)
            setErrorAccion(error instanceof Error ? error.message : "No pudimos guardar el cambio. Inténtalo de nuevo.")
        }
        setProcesando(false)
    }

    // Pausa la suscripción por "meses" meses (cada mes = 30 días).
    // La API pide pausaHasta = el primer día en que vuelve a estar activa, como "2027-03-01".
    function pausar(meses: number) {
        const hasta = fechaDentroDe(meses * 30)
        hacerAccion(
            () => editarSuscripcion(token, { estado: "pausada", pausaHasta: fechaParaApi(hasta) }),
            "Tu suscripción quedó pausada hasta el " + fechaLarga(hasta, false) + ".",
        )
    }

    // Reactiva una suscripción pausada (la API calcula de nuevo la próxima entrega y el próximo cobro).
    function reactivar() {
        hacerAccion(
            () => editarSuscripcion(token, { estado: "activa" }),
            "¡Qué bueno tenerte de vuelta! Tu suscripción está activa otra vez.",
        )
    }

    // Cancela: la API la borra y en App queda null.
    function cancelar() {
        hacerAccion(
            async () => {
                await cancelarSuscripcion(token)
                return null
            },
            "Tu suscripción fue cancelada. Ya no recibirás cajas ni se te cobrará.",
        )
    }

    // Los textos de la dirección y de la tarjeta, buscando sus ids entre los guardados en la cuenta.
    let textoDireccion = "Sin dirección"
    let textoMetodo = "Sin tarjeta"
    if (suscripcion) {
        for (const direccion of direcciones) {
            if (direccion.id === suscripcion.direccionId) {
                textoDireccion = direccionCompleta(direccion)
            }
        }
        if (tarjetas.token === token) {
            for (const metodo of tarjetas.lista) {
                if (metodo.id === suscripcion.metodoPagoId) {
                    textoMetodo = textoTarjeta(metodo)
                }
            }
        } else {
            textoMetodo = "Cargando..."
        }
    }

    // ---------- Lo que se muestra ----------
    return (
        <>
        <main className="contenedor contenedor-perfil">
          <MenuLateral paginaActual="suscripcion" usuario={usuario} onCerrarSesion={onCerrarSesion}></MenuLateral>

          <section className="panel-contenido panel-suscripcion">
            {/* role="status": el lector de pantalla lee el aviso apenas aparece */}
            {aviso !== "" && <p className="aviso-accion" role="status">{aviso}</p>}
            {/* role="alert": el lector de pantalla lee el error apenas aparece */}
            {errorAccion !== "" && <p className="error-accion" role="alert">{errorAccion}</p>}

            {/* Mientras llega de la API: el esqueleto "C4.0" */}
            {cargando && <EsqueletoMiSuscripcion></EsqueletoMiSuscripcion>}

            {/* No se pudo cargar (ej: la sesión expiró) */}
            {!cargando && error !== "" && <p className="error-accion" role="alert">{error}</p>}

            {/* Sin suscripción (nunca tuvo, o la acaba de cancelar) */}
            {!cargando && error === "" && !suscripcion && (
              <div className="tarjeta-base tarjeta-paso sin-suscripcion">
                <h2 className="titulo-tarjeta-paso">Aún no tienes una suscripción</h2>
                <p className="texto-muted">Elige un plan y recibe cada mes productos artesanales en tu casa.</p>
                <Link to="/suscripcion" className="boton boton-primario boton-lg">Ver planes</Link>
              </div>
            )}

            {!cargando && suscripcion && (
              <DetalleSuscripcion
                suscripcion={suscripcion}
                textoDireccion={textoDireccion}
                textoMetodo={textoMetodo}
                procesando={procesando}
                panel={panel}
                onAbrirPanel={(nombre) => { setPanel(nombre); setAviso(""); setErrorAccion("") }}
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
    textoDireccion: string                     // ej: "Calle Ejemplo 456, 402, Providencia"
    textoMetodo: string                        // ej: "Visa terminada en 4242"
    procesando: boolean                        // true = esperando a la API: botones desactivados
    panel: string                              // "", "pausar" o "cancelar"
    onAbrirPanel: (nombre: string) => void     // abre un panel ("" lo cierra)
    onPausar: (meses: number) => void
    onReactivar: () => void
    onCancelar: () => void
}

function DetalleSuscripcion({ suscripcion, textoDireccion, textoMetodo, procesando, panel, onAbrirPanel, onPausar, onReactivar, onCancelar }: DetalleSuscripcionProps) {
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

    // Las fechas vienen de la API como "2027-01-10": las pasamos a texto largo.
    let textoEntregaProxima = "Por confirmar"
    if (suscripcion.proximaEntrega !== "") {
        textoEntregaProxima = fechaLarga(fechaDesdeApi(suscripcion.proximaEntrega), true)
    }
    let textoCobro = "Por confirmar"
    if (suscripcion.proximoCobro !== "") {
        textoCobro = fechaLarga(fechaDesdeApi(suscripcion.proximoCobro), false)
    }
    let textoPausa = "Pausada"
    if (suscripcion.pausaHasta !== "") {
        textoPausa = "Pausada hasta el " + fechaLarga(fechaDesdeApi(suscripcion.pausaHasta), false)
    }
    // Los días de entrega en orden: "Día 5 de cada mes y Día 20 de cada mes".
    const textoDias = [...suscripcion.entregas].sort((a, b) => a - b).map((dia) => textoEntrega(dia)).join(" y ")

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
              <dd>
                {estaPausada ? textoPausa : textoEntregaProxima}
                <span className="dato-detalle">{textoDias}</span>
              </dd>
            </div>
            <div className="dato">
              <dt>Próximo cobro</dt>
              <dd>{estaPausada ? "Sin cobro mientras esté pausada" : textoCobro}</dd>
            </div>
            <div className="dato">
              <dt>Dirección de despacho</dt>
              <dd>{textoDireccion}</dd>
            </div>
            <div className="dato">
              <dt>Método de pago</dt>
              <dd>{textoMetodo}</dd>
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
          <button type="button" className="boton boton-terciario" onClick={() => onAbrirPanel("cancelar")} disabled={procesando}>
            Cancelar suscripción
          </button>
          {estaPausada ? (
            <button type="button" className="boton boton-secundario" onClick={onReactivar} disabled={procesando}>
              Reactivar suscripción
            </button>
          ) : (
            <button type="button" className="boton boton-secundario" onClick={() => onAbrirPanel("pausar")} disabled={procesando}>
              Pausar suscripción
            </button>
          )}
          {/* "Gestionar" lleva a los planes para cambiar de plan (los 3 pasos terminan cambiando la suscripción).
              El Figma no muestra qué hace: confirmarlo con diseño. */}
          <Link to="/suscripcion#planes" className="boton boton-primario">Gestionar suscripción</Link>
        </div>

        {/* El panel que corresponda (o ninguno) */}
        {panel === "pausar" && (
          <PausarSuscripcion procesando={procesando} onConfirmar={onPausar} onVolver={() => onAbrirPanel("")}></PausarSuscripcion>
        )}
        {panel === "cancelar" && (
          <CancelarSuscripcion nombrePlan={plan.nombre} procesando={procesando} onConfirmar={onCancelar} onVolver={() => onAbrirPanel("")}></CancelarSuscripcion>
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
