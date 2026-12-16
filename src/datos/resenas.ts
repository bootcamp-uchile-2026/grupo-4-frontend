// RESUMEN: todo lo de las reseñas de un producto (Figma "4. Ficha de producto" → acordeón "Reseñas").
// - pedirResenas: GET /resenas?productoId=3 (público, sin sesión).
// - crearResena: POST /resenas con el token (solo una cuenta CLIENTE puede, y una vez por producto).
// - validarResena: revisa el formulario "Agregar reseña" con Zod antes de enviarlo.
// OJO: la API no manda el nombre de quien escribió ni la fecha (el Figma muestra "María C." y "Hace 2 semanas").
// Por eso la ficha muestra el TÍTULO de la reseña en ese lugar (decidido con el equipo; está en el doc de backend).
import { z } from "zod"  // Zod: librería para revisar (validar) que los datos tengan el formato correcto
import { URL_BASE, fetchConLimite, leerMensajeError, MENSAJE_SESION_EXPIRADA } from "./api"

// Dirección de las reseñas en la API (Swagger).
const URL_RESENAS = URL_BASE + "/resenas"

// Forma de cada reseña que devuelve la API (copiada de Swagger: ResenaResponseDto).
type ResenaApi = {
    id: number
    clienteId: number         // id de quien la escribió (la API no manda su nombre)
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
    if (respuesta.status === 403) {
        throw new Error("Solo las cuentas de cliente pueden dejar reseñas.")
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

export type { ResenaApi, FormularioResena, ErroresResena }
export { pedirResenas, crearResena, validarResena }
