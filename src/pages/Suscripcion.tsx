// RESUMEN: página de suscripción (/suscripcion), según el Figma "2. Suscripción: elige el plan".
// Secciones: ¿Cómo funciona? · planes · kit de bienvenida · preguntas frecuentes.
// Muestra los 3 planes del Figma (El picoteo, La mismísima sobremesa y Los malos pa' la fiesta),
// con sus textos, fotos y beneficios del diseño, y de la API (GET /suscripciones) toma el id del plan
// (para contratarlo), el precio y las reglas. Esconde los que la API tiene desactivados ("activa": false)
// y los que la API no tiene (no se podrían contratar).
// Los planes de la API que no están en el Figma (ej: "Caja Básica - Vinos", de prueba) no se muestran.
// Mientras llegan los planes muestra 3 tarjetas "esqueleto" (Figma "2.0 ... cargando");
// si la API no responde, muestra el error E2 "Algo salió mal" en lugar de los planes.
// Si ya tiene suscripción, su plan sale marcado y elegir otro sirve para cambiar de plan (mismo flujo de 3 pasos).
// Al apretar "Suscribirme": si tiene sesión, pasa al paso 1 (Personaliza);
// si no, abre el modal "Inicia sesión para suscribirte" (Figma "2.1 Suscripción: suscribirse sin sesión"),
// y al iniciar sesión o crear la cuenta pasa al paso 1.

// useState permite que la página recuerde qué plan se eligió.
// useEffect permite llamar a la API apenas se abre la página.
import { useEffect, useState } from "react"
// useNavigate permite cambiar de página desde una función (ej: al apretar "Suscribirme").
// useLocation dice en qué dirección estamos (la usamos para leer el "#planes" del final).
import { useLocation, useNavigate } from "react-router"

// Componentes que arman la página. Cada uno es una parte de la pantalla.
import { ComoFunciona } from "../components/suscripcion/como_funciona"             // "¿Cómo funciona?" (4 pasos)
import { TarjetaPlan } from "../components/suscripcion/tarjeta_plan"               // tarjeta de cada plan
import { ModalPedirSesion } from "../components/cuenta/modal_pedir_sesion"        // "Inicia sesión para suscribirte"
import { ModalAcceso } from "../components/cuenta/modal_acceso"                    // iniciar sesión / crear cuenta
import type { Pantalla } from "../components/cuenta/modal_acceso"
import { EsqueletoPlan } from "../components/esqueleto/esqueleto"                  // tarjeta gris mientras carga
import { KitBienvenida } from "../components/suscripcion/kit_bienvenida"           // los 8 regalos del kit
import { PreguntasFrecuentes } from "../components/suscripcion/preguntas_frecuentes" // acordeón + "Elegir mi plan"
import "../components/suscripcion/suscripcion.css"
import { Footer } from "../components/footer/footer"                               // pie de página
import { ErrorConexion } from "../components/aviso_error/aviso_error"           // E2 "Algo salió mal"
import { borradorVacio, planes } from "../datos/suscripcion"
import type { BorradorSuscripcion, Plan, Suscripcion } from "../datos/suscripcion"
import { pedirPlanes, planDesdeApi } from "../datos/suscripcion_api"
import type { Usuario } from "../datos/usuario"

// id de la sección de planes: lo usa el botón "Elegir mi plan" para llegar hasta ella.
const ID_PLANES = "planes"

// La página recibe desde App.tsx el usuario, la suscripción y las funciones para cambiarlos.
type SuscripcionPageProps = {
    usuario: Usuario | null                            // null = no ha creado cuenta
    suscripcion: Suscripcion | null                    // null = no está suscrito
    onCuentaCreada: (usuario: Usuario) => void         // guarda el usuario nuevo en App
    onCambiarBorrador: (borrador: BorradorSuscripcion) => void  // guarda el plan elegido en el borrador de App
}

function SuscripcionPage({ usuario, suscripcion, onCuentaCreada, onCambiarBorrador }: SuscripcionPageProps){
    const navigate = useNavigate()
    const location = useLocation()

    // true = se ve el modal "Inicia sesión para suscribirte" (apretó "Suscribirme" sin sesión).
    const [pidiendoSesion, setPidiendoSesion] = useState(false)
    // Qué pantalla del modal de acceso mostrar ("ingresar" o "crear"). null = el modal está cerrado.
    const [pantallaAcceso, setPantallaAcceso] = useState<Pantalla | null>(null)

    // Los planes que se muestran (los del Figma que también están en la API). Empieza vacía.
    const [listaPlanes, setListaPlanes] = useState<Plan[]>([])
    // true mientras esperamos a la API. Empieza en true: apenas se abre la página ya pedimos los planes.
    const [cargando, setCargando] = useState(true)
    // true = la API no respondió: se ve el error E2.
    const [error, setError] = useState(false)

    // useEffect = "haz esto DESPUÉS de dibujar la página".
    // El [] del final significa: hazlo UNA sola vez, cuando la página se abre.
    useEffect(() => {
        // Para usar "await", la función debe estar marcada con "async".
        // useEffect no acepta "async" directo, por eso creamos la función adentro.
        async function cargarPlanesApi() {
            try {                                         // "try" = intenta hacer todo esto...
                const datos = await pedirPlanes()         // 1) le pedimos los planes a la API

                // 2) Recorremos los 3 planes del Figma (en su orden) y buscamos cada uno en la API.
                //    planDesdeApi arma el plan con los textos del Figma y el id, precio y reglas de la API.
                const actualizados: Plan[] = []
                for (const plan of planes) {
                    for (const deLaApi of datos) {
                        const convertido = planDesdeApi(deLaApi)
                        // Es el mismo plan si planDesdeApi lo reconoció como este plan del Figma.
                        // Solo lo mostramos si está activo (si está desactivado, se esconde).
                        if (convertido.id === plan.id && deLaApi.activa) {
                            actualizados.push(convertido)
                        }
                    }
                }
                setListaPlanes(actualizados)
            } catch (error) {
                // ...y si algo falla, entra aquí: no hay internet o la API está caída.
                console.error("Error:", error)
                setError(true)
            }
            setCargando(false)                            // haya salido bien o mal, ya terminó de cargar
        }

        cargarPlanesApi()                                 // la llamamos
    }, [])

    // Si llegamos con "#planes" al final de la dirección (ej: desde "Cambiar plan"),
    // bajamos hasta la lista de planes. React Router no lo hace solo al cambiar de página.
    useEffect(() => {
        if (location.hash === "#" + ID_PLANES) {
            document.getElementById(ID_PLANES)?.scrollIntoView()
        }
    }, [location.hash])

    // Al apretar "Suscribirme" en una tarjeta.
    function elegirPlan(plan: Plan) {
        if (suscripcion) {
            // Ya tiene suscripción: va a CAMBIAR de plan. Partimos con lo que ya eligió antes
            // (estilo, regalos, días y dirección), recortando lo que el plan nuevo no permite.
            // slice(0, n) = los primeros n de la lista.
            onCambiarBorrador({
                plan: plan,
                estilo: suscripcion.estilo,
                regalos: suscripcion.regalos.slice(0, plan.regalosIncluidos),
                entregas: suscripcion.entregas.slice(0, plan.entregasMaximas),
                direccionId: suscripcion.direccionId,
            })
        } else {
            // Empezamos un borrador NUEVO con este plan (si había uno de antes, se descarta).
            onCambiarBorrador({ ...borradorVacio, plan: plan })
        }

        // Si ya inició sesión, pasa directo al paso 1.
        if (usuario) {
            navigate("/suscripcion/personaliza")
            return
        }

        // Si no, le pedimos que inicie sesión (el plan ya quedó guardado en el borrador).
        setPidiendoSesion(true)
    }

    // En el modal "Inicia sesión para suscribirte" eligió "Iniciar sesión" o "Crear cuenta":
    // cerramos ese modal y abrimos el de acceso en la pantalla elegida.
    function elegirAcceso(pantalla: Pantalla) {
        setPidiendoSesion(false)
        setPantallaAcceso(pantalla)
    }

    // Cerró cualquiera de los dos modales sin iniciar sesión.
    function cerrarModales() {
        setPidiendoSesion(false)
        setPantallaAcceso(null)
    }

    // Cuando termina de crear su cuenta (o de iniciar sesión): la guardamos en App y pasamos al paso 1.
    function cuentaLista(usuarioNuevo: Usuario) {
        setPantallaAcceso(null)
        onCuentaCreada(usuarioNuevo)
        navigate("/suscripcion/personaliza")
    }

    return(
        <>
        <main className="pagina-suscripcion">
          {/* 1. ¿Cómo funciona? */}
          <ComoFunciona></ComoFunciona>

          {/* 2. Planes. El id permite que "Elegir mi plan" lleve hasta aquí. */}
          <section id={ID_PLANES} className="suscripcion-seccion suscripcion-seccion-planes">
            <div className="contenedor">
              <div className="suscripcion-encabezado">
                <h2>Elige cómo quieres tu sobremesa</h2>
                <p>Despacho incluido en tu suscripción · Kit de bienvenida en todos los planes · Pausa o cancela cuando quieras</p>
              </div>

              {/* aria-busy="true" avisa a los lectores de pantalla que la lista todavía está cargando */}
              {/* Si la API no respondió: el error E2 en lugar de los planes */}
              {error && <ErrorConexion></ErrorConexion>}

              <div className="planes-lista" aria-busy={cargando}>
                {/* Mientras esperamos a la API: 3 tarjetas "esqueleto" (cuadros grises) */}
                {cargando && [1, 2, 3].map((numero) => (
                  <EsqueletoPlan key={numero}></EsqueletoPlan>
                ))}
                {/* Ya cargó: una tarjeta por cada plan del Figma */}
                {!cargando && listaPlanes.map((plan) => (
                  <TarjetaPlan
                    key={plan.id}
                    plan={plan}
                    // Es su plan actual si tiene suscripción con el mismo id de la API.
                    // "?." revisa primero que suscripcion no sea null antes de leer .plan
                    esActual={suscripcion?.plan.idApi === plan.idApi}
                    tieneSuscripcion={suscripcion !== null}
                    onElegir={() => elegirPlan(plan)}
                  ></TarjetaPlan>
                ))}
              </div>
            </div>
          </section>

          {/* 3. Kit de bienvenida (solo para mirar: los regalos se eligen en el paso "Personaliza") */}
          <KitBienvenida></KitBienvenida>

          {/* 4. Preguntas frecuentes + "Elegir mi plan" (sube hasta la sección de planes) */}
          <PreguntasFrecuentes idPlanes={ID_PLANES}></PreguntasFrecuentes>
        </main>

        <Footer></Footer>

        {/* Modal "Inicia sesión para suscribirte": solo existe mientras está abierto */}
        {pidiendoSesion && (
          <ModalPedirSesion
            titulo="Inicia sesión para suscribirte"
            descripcion="Necesitas una cuenta para administrar tu suscripción, tus entregas y tus pagos."
            onCerrar={cerrarModales}
            onElegirAcceso={elegirAcceso}
          ></ModalPedirSesion>
        )}
        {/* Modal de acceso que se abre desde el de arriba */}
        {pantallaAcceso !== null && (
          <ModalAcceso
            pantallaInicial={pantallaAcceso}
            onCerrar={cerrarModales}
            onSesionIniciada={cuentaLista}
          ></ModalAcceso>
        )}
        </>
    )
}

export {SuscripcionPage}
