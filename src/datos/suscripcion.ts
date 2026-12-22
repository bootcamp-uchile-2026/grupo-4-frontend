// RESUMEN: datos de la suscripción: la forma de un plan, los 3 planes del diseño (Figma),
// los regalos del kit de bienvenida, el borrador de los 3 pasos y la forma de "mi suscripción".
// Desde dic 2026 la suscripción vive en la API (/usuarios/me/suscripcion, ver suscripcion_api.ts):
// los días de entrega son DÍAS DEL MES (1 a 28), la dirección y la tarjeta son ids de la cuenta.

// Las fotos se importan como si fueran código: Vite nos devuelve su dirección para usarla en <img src={...}>.
import fotoPicoteo from "../assets/suscripcion/plan-picoteo.jpg"
import fotoSobremesa from "../assets/suscripcion/plan-sobremesa.jpg"
import fotoFiesta from "../assets/suscripcion/plan-fiesta.jpg"
import fotoManta from "../assets/suscripcion/regalo-manta.png"
import fotoTote from "../assets/suscripcion/regalo-tote.png"
import fotoCooler from "../assets/suscripcion/regalo-cooler.png"
import fotoVasos from "../assets/suscripcion/regalo-vasos.png"
import fotoPortavelas from "../assets/suscripcion/regalo-portavelas.png"
import fotoDescorchador from "../assets/suscripcion/regalo-descorchador.png"
import fotoIndividuales from "../assets/suscripcion/regalo-individuales.png"
import fotoCopas from "../assets/suscripcion/regalo-copas.png"
import fotoEstiloPicnic from "../assets/suscripcion/estilo-picnic.jpg"
import fotoEstiloCasa from "../assets/suscripcion/estilo-casa.jpg"

// Forma que tiene cada plan de suscripción.
type Plan = {
    id: string              // id del plan del Figma ("1", "2" o "3")
    idApi: number           // id del plan en la API (GET /suscripciones). 0 = la API no lo tiene
    nombre: string          // ej: "El picoteo"
    descripcion: string     // frase corta, ej: "Para los que nunca llegan con las manos vacías."
    precio: number          // precio mensual, ej: 29990
    productosMes: number    // cuántos productos llegan al mes (se muestra como "4 PRODUCTOS AL MES")
    beneficios: string[]    // la lista con ✓ de la tarjeta ("string[]" = lista de textos)
    imagen: string          // dirección de la foto ("" = sin foto, se ve el cuadro gris)
    regalosIncluidos: number    // cuántos regalos del kit puede elegir (1, 2 o 3)
    nombreKit: string           // ej: "Kit de bienvenida PRO"
    entregasMaximas: number     // en cuántas entregas al mes puede dividir sus productos (1 o 2)
    beneficioExclusivo: string  // texto del beneficio extra ("" = el plan no tiene)
}

// Los dos estilos del kit de bienvenida.
// "|" = uno u otro: un Estilo solo puede ser "picnic" o "casa".
type Estilo = "picnic" | "casa"

// BORRADOR: lo que el usuario va eligiendo en los 3 pasos (Personaliza → Entregas → Pago).
// Vive en App (y se guarda en el navegador), así no se pierde al pasar de un paso a otro ni al recargar.
type BorradorSuscripcion = {
    plan: Plan | null         // null = todavía no elige plan
    estilo: Estilo | null     // null = todavía no elige estilo
    regalos: string[]         // nombres de los regalos elegidos
    entregas: number[]        // un número por entrega: el día del mes (ej: [10] o [5, 20])
    direccionId: number       // id de la dirección guardada en la cuenta. 0 = todavía no la elige
}

// El borrador "vacío", para empezar o para limpiar después de pagar.
const borradorVacio: BorradorSuscripcion = {
    plan: null,
    estilo: null,
    regalos: [],
    entregas: [],
    direccionId: 0,
}

// Estado de una suscripción: "activa" (llegan cajas y se cobra) o "pausada" (no llega nada ni se cobra).
type EstadoSuscripcion = "activa" | "pausada"

// Forma de "mi suscripción" ya contratada, tal como la usa el front.
// Sale de lo que responde la API (ver suscripcionDesdeApi en suscripcion_api.ts).
type Suscripcion = {
    plan: Plan
    estado: EstadoSuscripcion
    pausaHasta: string          // fecha "2027-03-01" (primer día en que vuelve a estar activa). "" = no está pausada
    estilo: Estilo | null
    regalos: string[]
    entregas: number[]          // días del mes, ej: [10] o [5, 20]
    direccionId: number         // 0 = sin dirección
    metodoPagoId: number        // 0 = sin tarjeta
    proximaEntrega: string      // fecha "2027-01-10" calculada por la API. "" = no hay
    proximoCobro: string        // fecha "2027-01-22" calculada por la API. "" = no hay
}

// Los 3 planes del diseño (Figma: "Elige cómo quieres tu sobremesa").
// Sus textos, fotos y beneficios son del Figma. De la API se toman el id, el precio y las reglas
// (productos al mes, regalos y entregas): ver planDesdeApi en suscripcion_api.ts.
const planes: Plan[] = [
    {
        id: "1",
        idApi: 0,
        nombre: "El picoteo",
        descripcion: "Para los que nunca llegan con las manos vacías.",
        precio: 29990,
        productosMes: 4,
        beneficios: [
            "4 productos artesanales seleccionados por nosotros cada mes.",
            "1 entrega mensual incluida.",
            "Kit de bienvenida chill: 1 regalo a elección (outdoor o indoor).",
        ],
        imagen: fotoPicoteo,
        regalosIncluidos: 1,
        nombreKit: "Kit de bienvenida chill",
        entregasMaximas: 1,
        beneficioExclusivo: "",
    },
    {
        id: "2",
        idApi: 0,
        nombre: "La mismísima sobremesa",
        descripcion: "Para quienes saben que lo mejor viene después de comer.",
        precio: 49990,
        productosMes: 8,
        beneficios: [
            "8 productos artesanales seleccionados por nosotros cada mes.",
            "1 entrega mensual o 2 entregas de 4 productos.",
            "Kit de bienvenida cool: 2 regalos a elección (outdoor o indoor).",
        ],
        imagen: fotoSobremesa,
        regalosIncluidos: 2,
        nombreKit: "Kit de bienvenida cool",
        entregasMaximas: 2,
        beneficioExclusivo: "",
    },
    {
        id: "3",
        idApi: 0,
        nombre: "Los malos pa' la fiesta",
        descripcion: "Para los que dicen 'algo piola' y terminan poniendo la tremenda mesa.",
        precio: 69990,
        productosMes: 12,
        beneficios: [
            "12 productos artesanales seleccionados por nosotros cada mes.",
            "1 entrega mensual o 2 entregas de 6 productos.",
            "Kit de bienvenida PRO: 3 regalos a elección (outdoor o indoor).",
            "1 despacho gratis al mes en una compra adicional, con un beneficio máximo de $5.000.",
        ],
        imagen: fotoFiesta,
        regalosIncluidos: 3,
        nombreKit: "Kit de bienvenida PRO",
        entregasMaximas: 2,
        beneficioExclusivo: "1 despacho gratis adicional al mes",
    },
]

// Busca, entre los 3 planes del diseño, el que tiene el mismo nombre que un plan de la API.
// La API no trae foto, beneficios ni reglas del kit: por eso la página usa el plan local y solo le copia el precio.
// Comparamos sin mayúsculas ni tildes, así "La mismisima sobremesa" (API) = "La mismísima sobremesa" (local).
// Devuelve el plan local, o undefined si ninguno se llama igual.
function buscarPlanLocal(nombre: string) {
    return planes.find((plan) => normalizar(plan.nombre) === normalizar(nombre))
}

// Deja un texto listo para comparar: minúsculas, sin tildes y sin espacios a los lados.
// normalize("NFD") separa la letra de su tilde ("í" → "i" + "´") y replace borra las tildes sueltas.
function normalizar(texto: string) {
    return texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim()
}

// Forma de un regalo del kit de bienvenida.
type Regalo = {
    nombre: string
    estilo: Estilo
    imagen: string
}

// Los 8 regalos del kit (Figma: "Prepárate para elegir tu kit de bienvenida").
const regalos: Regalo[] = [
    { nombre: "Manta picnic", estilo: "picnic", imagen: fotoManta },
    { nombre: "Tote bag", estilo: "picnic", imagen: fotoTote },
    { nombre: "Cooler", estilo: "picnic", imagen: fotoCooler },
    { nombre: "Pack vasos plásticos", estilo: "picnic", imagen: fotoVasos },
    { nombre: "Porta velas colores", estilo: "casa", imagen: fotoPortavelas },
    { nombre: "Descorchador", estilo: "casa", imagen: fotoDescorchador },
    { nombre: "Pack 4 individuales", estilo: "casa", imagen: fotoIndividuales },
    { nombre: "Pack 4 copas colores", estilo: "casa", imagen: fotoCopas },
]

// Los 2 estilos, con sus textos y fotos (Figma: "Card de estilo desktop").
// Los usan el kit de bienvenida (página de planes) y el paso "Personaliza".
const estilos = [
    { id: "picnic" as Estilo, antetitulo: "Outdoor", titulo: "Picnic", descripcion: "Para disfrutar y compartir al aire libre.", imagen: fotoEstiloPicnic },
    { id: "casa" as Estilo, antetitulo: "Indoor", titulo: "En casa", descripcion: "Para armar una buena mesa en casa.", imagen: fotoEstiloCasa },
]

// Las opciones de día de entrega: del día 1 al 28 de cada mes.
// Llegamos hasta el 28 porque febrero no tiene 29, 30 ni 31 (así todos los meses tienen ese día).
const opcionesEntrega: number[] = []
for (let dia = 1; dia <= 28; dia++) {
    opcionesEntrega.push(dia)
}

// Texto de un día de entrega. Ej: textoEntrega(10) → "Día 10 de cada mes".
function textoEntrega(dia: number) {
    return "Día " + dia + " de cada mes"
}

// Texto del beneficio que va debajo, en letra chica (Figma: "Tope de $5.000 · Actívalo desde Mi cuenta").
const detalleBeneficio = "Tope de $5.000 · Actívalo desde Mi cuenta"

export type {Plan, Estilo, BorradorSuscripcion, EstadoSuscripcion, Suscripcion, Regalo}
export {planes, regalos, estilos, opcionesEntrega, textoEntrega, borradorVacio, detalleBeneficio, buscarPlanLocal}
