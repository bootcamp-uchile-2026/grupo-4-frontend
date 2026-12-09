// RESUMEN: datos de la suscripción: la forma de un plan, los 3 planes del diseño (Figma)
// y los regalos del kit de bienvenida.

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
    id: string              // texto, porque la API usa ids como "ee63f9e1-..."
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
    entregas: number[]        // un número por entrega: qué viernes del mes (1, 2, 3 o 4 = último)
    direccion: string         // "" = todavía no la elige
}

// El borrador "vacío", para empezar o para limpiar después de pagar.
const borradorVacio: BorradorSuscripcion = {
    plan: null,
    estilo: null,
    regalos: [],
    entregas: [],
    direccion: "",
}

// Estado de una suscripción: "activa" (llegan cajas y se cobra) o "pausada" (no llega nada ni se cobra).
type EstadoSuscripcion = "activa" | "pausada"

// Forma de una suscripción ya pagada: todo lo que eligió, su estado y sus próximas fechas.
type Suscripcion = {
    plan: Plan
    estado: EstadoSuscripcion
    pausadaHasta: string   // ej: "3 de octubre de 2026" ("" = no está pausada)
    estilo: Estilo
    regalos: string[]
    entregas: number[]
    direccion: string
    tarjeta: string        // solo el texto que se muestra, ej: "Visa terminada en 4242"
    proximaCaja: string    // ej: "viernes, 27 de noviembre de 2026"
    proximoCobro: string   // ej: "18 de diciembre de 2026"
}

// Los 3 planes del diseño (Figma: "Elige cómo quieres tu sobremesa").
// Se usan mientras la API de suscripciones no tenga planes cargados.
const planes: Plan[] = [
    {
        id: "1",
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
// La API no trae foto, beneficios ni reglas del kit: con esto los sacamos del plan local.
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

// Las 3 fotos de planes, en orden. Se usan para los planes de la API que no se llaman
// como ninguno del diseño (para que no queden con el cuadro gris).
const fotosPlanes = [fotoPicoteo, fotoSobremesa, fotoFiesta]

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

// Las opciones de día de entrega. "numero" es qué viernes del mes: 1 = primero ... 4 = último.
const opcionesEntrega = [
    { numero: 1, texto: "Primer viernes de cada mes" },
    { numero: 2, texto: "Segundo viernes de cada mes" },
    { numero: 3, texto: "Tercer viernes de cada mes" },
    { numero: 4, texto: "Último viernes de cada mes" },
]

// Devuelve el texto de una opción de entrega. Ej: textoEntrega(4) → "Último viernes de cada mes".
function textoEntrega(numero: number) {
    for (const opcion of opcionesEntrega) {
        if (opcion.numero === numero) {
            return opcion.texto
        }
    }
    return ""
}

// Texto del beneficio que va debajo, en letra chica (Figma: "Tope de $5.000 · Actívalo desde Mi cuenta").
const detalleBeneficio = "Tope de $5.000 · Actívalo desde Mi cuenta"

export type {Plan, Estilo, BorradorSuscripcion, EstadoSuscripcion, Suscripcion, Regalo}
export {planes, regalos, estilos, opcionesEntrega, textoEntrega, borradorVacio, detalleBeneficio, buscarPlanLocal, fotosPlanes}
