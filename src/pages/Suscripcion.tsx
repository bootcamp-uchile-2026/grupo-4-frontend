// RESUMEN: página de suscripción (/suscripcion), según el Figma "2. Suscripción: elige el plan".
// Secciones: ¿Cómo funciona? · planes · kit de bienvenida · preguntas frecuentes.
// Muestra SIEMPRE los 3 planes del Figma (El picoteo, La mismísima sobremesa y Los malos pa' la fiesta),
// con sus textos, fotos y beneficios del diseño. De la API (GET /suscripciones) solo toma:
// - el precio, si hay un plan con el mismo nombre (así backend puede cambiarlo), y
// - si ese plan está desactivado ("activa": false), lo esconde.
// Los planes de la API que no están en el Figma (ej: "Caja Básica - Vinos", de prueba) no se muestran.
// Mientras llegan los planes muestra 3 tarjetas "esqueleto" (Figma "2.0 ... cargando").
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
import { borradorVacio, buscarPlanLocal, planes } from "../datos/suscripcion"
import type { BorradorSuscripcion, Plan, Suscripcion } from "../datos/suscripcion"
import type { Usuario } from "../datos/usuario"
import { URL_BASE } from "../datos/api"                                         // dirección base del servidor

// id de la sección de planes: lo usa el botón "Elegir mi plan" para llegar hasta ella.
const ID_PLANES = "planes"

// Dirección de la API de suscripciones (la que se ve en Swagger).
const URL_SUSCRIPCIONES = URL_BASE + "/suscripciones"

// Forma de cada suscripción que devuelve la API (copiada de Swagger).
type SuscripcionApi = {
    id: number | string   // hoy la API manda números (1, 2, 3); Swagger decía texto
    nombre: string
    descripcion: string
    precio: number
    productosId: string[]
    activa: boolean       // false = el plan está deshabilitado
}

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

    // Los planes que se muestran: los 3 del Figma. Cuando llega la API, se les actualiza el precio.
    const [listaPlanes, setListaPlanes] = useState<Plan[]>(planes)
    // true mientras esperamos a la API. Empieza en true: apenas se abre la página ya pedimos los planes.
    const [cargando, setCargando] = useState(true)

    // useEffect = "haz esto DESPUÉS de dibujar la página".
    // El [] del final significa: hazlo UNA sola vez, cuando la página se abre.
    useEffect(() => {
        // Para usar "await", la función debe estar marcada con "async".
        // useEffect no acepta "async" directo, por eso creamos la función adentro.
        async function cargarPlanesApi() {
            try {                                         // "try" = intenta hacer todo esto...
                const respuesta = await fetch(URL_SUSCRIPCIONES)  // 1) le pedimos los datos a la API y esperamos la respuesta
                // Si la respuesta no fue exitosa, lanzamos un error (saltamos directo al "catch").
                if (!respuesta.ok) {
                    throw new Error("La solicitud no fue exitosa")
                }
                const datos: SuscripcionApi[] = await respuesta.json()  // 2) convertimos el texto JSON a datos de JavaScript

                // 3) Recorremos los 3 planes del Figma y buscamos cada uno en la API por su nombre.
                const actualizados: Plan[] = []
                for (const plan of planes) {
                    // "find" busca el plan de la API que se llama igual (sin fijarse en mayúsculas ni tildes:
                    // "La mismisima sobremesa" de la API = "La mismísima sobremesa" del Figma).
                    const deLaApi = datos.find((s) => buscarPlanLocal(s.nombre) === plan)
                    if (!deLaApi) {
                        actualizados.push(plan)                  // no está en la API: queda tal cual
                    } else if (deLaApi.activa) {
                        // Está y está activo: usamos su precio ({...plan} copia todo lo demás del Figma).
                        actualizados.push({ ...plan, precio: deLaApi.precio })
                    }
                    // Si está pero desactivado, no lo agregamos: así se esconde.
                }
                setListaPlanes(actualizados)
            } catch (error) {
                // ...y si algo falla, entra aquí: no hay internet o la API está caída.
                // No avisamos nada: se ven los 3 planes del Figma con su precio de siempre.
                console.error("Error:", error)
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
        // Empezamos un borrador NUEVO con este plan (si había uno de antes, se descarta).
        onCambiarBorrador({ ...borradorVacio, plan: plan })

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
                    // Comparamos por NOMBRE: las suscripciones guardadas antes pueden tener el id de la API.
                    // "?." revisa primero que suscripcion no sea null antes de leer .plan
                    // buscarPlanLocal da el plan del Figma con ese nombre; comparamos su id con el de esta tarjeta.
                    esActual={buscarPlanLocal(suscripcion?.plan.nombre || "")?.id === plan.id}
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
