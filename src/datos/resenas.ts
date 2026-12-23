// RESUMEN: todo lo de las reseñas de un producto (Figma "4. Ficha de producto" → acordeón "Reseñas").
// - pedirResenas: GET /resenas?productoId=3 (público, sin sesión).
// - crearResena: POST /resenas con el token (solo una cuenta CLIENTE con un pedido ENTREGADO
//   que incluya el producto, y una vez por producto).
// - validarResena: revisa el formulario "Agregar reseña" con Zod antes de enviarlo.
// - inicialesDe y textoHace: las iniciales del círculo ("Andrea" → "A") y la fecha como "Hace 2 semanas".
// Desde diciembre de 2026 la API manda el nombre de quien escribió (clienteNombre) y la fecha (fechaCreacion);
// las reseñas antiguas pueden venir sin fecha (null).
import { z } from "zod"  // Zod: librería para revisar (validar) que los datos tengan el formato correcto
import { URL_BASE, fetchConLimite, leerMensajeError, MENSAJE_SESION_EXPIRADA } from "./api"

// Dirección de las reseñas en la API (Swagger).
const URL_RESENAS = URL_BASE + "/resenas"

// Forma de cada reseña que devuelve la API (copiada de Swagger: ResenaResponseDto).
type ResenaApi = {
    id: number
    clienteId: number         // id de quien la escribió
    clienteNombre: string     // su nombre, sin apellidos (ej: "Andrea")
    fechaCreacion: string | null   // ej: "2026-12-01T15:30:00Z"; null en reseñas antiguas
    productoId: number
    titulo: string            // ej: "El mejor queso"
    detalle: string | null    // el comentario (es opcional)
    estrellas: number         // de 1 a 5
}

// Lo que se escribe en el formulario "Agregar reseña".
type FormularioResena = {
    estrellas: number   // 0 = todavía no elige
    titulo: string
    detalle: string     // "" = sin comentario
}

// Los mensajes de error de cada campo ({} = todo bien).
type ErroresResena = {
    estrellas?: string
    titulo?: string
    detalle?: string
}

// Largos máximos. La API no los pide, pero así nadie pega un texto gigante.
const LARGO_MAXIMO_TITULO = 100
const LARGO_MAXIMO_DETALLE = 500

// Reglas del formulario.
const esquemaResena = z.object({
    estrellas: z.number().min(1, "Elige de 1 a 5 estrellas").max(5, "Elige de 1 a 5 estrellas"),
    titulo: z.string().trim()
        .min(1, "Escribe un título")
        .max(LARGO_MAXIMO_TITULO, "El título puede tener como máximo " + LARGO_MAXIMO_TITULO + " caracteres"),
    detalle: z.string().trim()
        .max(LARGO_MAXIMO_DETALLE, "El comentario puede tener como máximo " + LARGO_MAXIMO_DETALLE + " caracteres"),
})

// Revisa el formulario y devuelve los errores encontrados ({} = todo bien).
function validarResena(formulario: FormularioResena): ErroresResena {
    const errores: ErroresResena = {}
    // safeParse NO lanza error: devuelve success = true (todo bien) o false (algo falló).
    const resultado = esquemaResena.safeParse(formulario)
    if (!resultado.success) {
        for (const problema of resultado.error.issues) {
            const campo = problema.path[0] as keyof ErroresResena
            if (!errores[campo]) {            // guardamos solo el primer error de cada campo
                errores[campo] = problema.message
            }
        }
    }
    return errores
}

// Pide las reseñas de un producto. Las más nuevas primero (la API las manda de la más vieja a la más nueva).
async function pedirResenas(productoId: number) {
    const respuesta = await fetchConLimite(URL_RESENAS + "?productoId=" + productoId)
    if (!respuesta.ok) {
        throw new Error("No pudimos cargar las reseñas.")
    }
    const resenas: ResenaApi[] = await respuesta.json()
    // reverse() da vuelta la lista: la última pasa a ser la primera. [...] = copia, para no cambiar la original.
    return [...resenas].reverse()
}

// Crea una reseña. Devuelve la reseña guardada, o lanza un Error con un texto claro para mostrar.
async function crearResena(token: string, productoId: number, formulario: FormularioResena) {
    const respuesta = await fetchConLimite(URL_RESENAS, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + token,
        },
        body: JSON.stringify({
            productoId: productoId,
            titulo: formulario.titulo.trim(),
            // Si no escribió comentario, mandamos null (la API lo acepta así).
            detalle: formulario.detalle.trim() === "" ? null : formulario.detalle.trim(),
            estrellas: formulario.estrellas,
        }),
    })
    // Los errores que documenta Swagger, con un texto para la persona.
    if (respuesta.status === 401) {
        throw new Error(MENSAJE_SESION_EXPIRADA)
    }
    // 403 = la API no da permiso: además de ser CLIENTE, hay que tener un pedido propio
    // ENTREGADO que incluya este producto (Swagger: POST /resenas).
    if (respuesta.status === 403) {
        throw new Error("Solo puedes dejar una reseña de productos que compraste y ya recibiste.")
    }
    if (respuesta.status === 409) {
        throw new Error("Ya dejaste una reseña de este producto.")
    }
    if (!respuesta.ok) {
        throw new Error(await leerMensajeError(respuesta))
    }
    const creada: ResenaApi = await respuesta.json()
    return creada
}

// Iniciales para el círculo de la reseña: la primera letra de cada palabra, máximo 2.
// Ej: "Andrea" → "A", "María José" → "MJ". Si no hay nombre, devuelve "".
function inicialesDe(nombre: string) {
    // split(" ") separa por espacios; filter quita los pedazos vacíos (si había dos espacios seguidos).
    const palabras = nombre.trim().split(" ").filter((palabra) => palabra !== "")
    let iniciales = ""
    for (const palabra of palabras.slice(0, 2)) {
        iniciales = iniciales + palabra.charAt(0).toUpperCase()
    }
    return iniciales
}

// Cuánto tiempo pasó desde la fecha, como en el Figma: "Hoy", "Ayer", "Hace 3 días", "Hace 2 semanas"...
// Si no hay fecha (reseñas antiguas), devuelve "".
function textoHace(fecha: string | null) {
    if (!fecha) {
        return ""
    }
    // getTime() da la fecha en milisegundos; la resta es cuánto tiempo pasó.
    const milisegundos = Date.now() - new Date(fecha).getTime()
    // 1000 ms × 60 s × 60 min × 24 h = un día. Math.floor redondea hacia abajo (1,9 días = 1 día).
    const dias = Math.floor(milisegundos / (1000 * 60 * 60 * 24))
    if (dias <= 0) {
        return "Hoy"
    }
    if (dias === 1) {
        return "Ayer"
    }
    if (dias < 7) {
        return "Hace " + dias + " días"
    }
    if (dias < 30) {
        const semanas = Math.floor(dias / 7)
        return semanas === 1 ? "Hace 1 semana" : "Hace " + semanas + " semanas"
    }
    if (dias < 365) {
        const meses = Math.floor(dias / 30)
        return meses === 1 ? "Hace 1 mes" : "Hace " + meses + " meses"
    }
    const anios = Math.floor(dias / 365)
    return anios === 1 ? "Hace 1 año" : "Hace " + anios + " años"
}

export type { ResenaApi, FormularioResena, ErroresResena }
export { pedirResenas, crearResena, validarResena, inicialesDe, textoHace }
