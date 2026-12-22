// RESUMEN: las direcciones de entrega de cada cuenta ("Mi cuenta → Mis datos", Figma C6).
// Desde dic 2026 viven en la API (/direcciones, solo con sesión): las pedimos, creamos, editamos y borramos
// con las funciones de abajo. Antes vivían en el navegador; esas ya no se usan.
// Además de región, comuna, calle, número y depto, cada dirección puede tener (no están en el Figma):
// alias ("Casa"), quién recibe, teléfono, instrucciones de entrega y si es la predeterminada.
// En el checkout (paso Entrega) se eligen para no escribirlas de nuevo; la predeterminada sale elegida.
import { z } from "zod"
import { URL_BASE, fetchConLimite, leerMensajeError, MENSAJE_SESION_EXPIRADA } from "./api"
import { validarDireccion, telefonoValido } from "./checkout"
import type { DatosDireccion, BorradorCheckout } from "./checkout"
import { telefonoParaApi, formatoTelefono } from "./mis_datos"

const URL_DIRECCIONES = URL_BASE + "/direcciones"

// Una dirección tal como la manda la API (Swagger: DireccionResponseDto). Lo opcional puede venir null.
type DireccionApi = {
    id: number
    calle: string
    numero: string
    comuna: string
    ciudad: string | null
    region: string
    depto: string | null
    alias: string | null
    nombreReceptor: string | null
    telefono: string | null
    instrucciones: string | null
    esPredeterminado: boolean
}

// Lo que se escribe en el formulario de dirección de Mis datos. Todo texto ("" = vacío),
// salvo "esPredeterminado", que viene de una casilla.
// Tiene los mismos 5 campos de DatosDireccion, así que sirve también para el checkout.
type FormularioDireccionCuenta = {
    region: string
    comuna: string
    calle: string
    numero: string
    depto: string
    alias: string           // Ej: "Casa", "Oficina"
    nombreReceptor: string  // quién recibe, si no es la misma persona
    telefono: string        // de quien recibe, ej: "+56 9 1234 5678"
    instrucciones: string   // ej: "Dejar con conserje"
    esPredeterminado: boolean
}

// Una dirección ya guardada en la API: los mismos campos del formulario + su id.
type DireccionGuardada = {
    id: number
    region: string
    comuna: string
    calle: string
    numero: string
    depto: string
    alias: string
    nombreReceptor: string
    telefono: string
    instrucciones: string
    esPredeterminado: boolean
}

// Una dirección vacía: así empieza el formulario de "Agregar dirección".
const direccionVacia: FormularioDireccionCuenta = {
    region: "",
    comuna: "",
    calle: "",
    numero: "",
    depto: "",
    alias: "",
    nombreReceptor: "",
    telefono: "",
    instrucciones: "",
    esPredeterminado: false,
}

// Pasa una dirección de la API a la forma del front: los null pasan a "" (así .trim() no falla).
function desdeApi(direccion: DireccionApi): DireccionGuardada {
    return {
        id: direccion.id,
        region: direccion.region,
        comuna: direccion.comuna,
        calle: direccion.calle,
        numero: direccion.numero,
        depto: direccion.depto || "",
        alias: direccion.alias || "",
        nombreReceptor: direccion.nombreReceptor || "",
        // La API lo guarda como "+56912345678"; lo mostramos como "+56 9 1234 5678".
        telefono: direccion.telefono ? formatoTelefono(direccion.telefono) : "",
        instrucciones: direccion.instrucciones || "",
        esPredeterminado: direccion.esPredeterminado,
    }
}

// "" → null; si no, el texto sin espacios en los bordes. (null = "no tiene"; al editar borra lo que tenía.)
function textoONull(texto: string) {
    return texto.trim() === "" ? null : texto.trim()
}

// Pasa el formulario a lo que pide la API (Swagger: CreateDireccionDto).
function paraApi(datos: FormularioDireccionCuenta) {
    return {
        region: datos.region,
        comuna: datos.comuna,
        calle: datos.calle.trim(),
        numero: datos.numero.trim(),
        depto: textoONull(datos.depto),
        alias: textoONull(datos.alias),
        nombreReceptor: textoONull(datos.nombreReceptor),
        telefono: datos.telefono.trim() === "" ? null : telefonoParaApi(datos.telefono),
        instrucciones: textoONull(datos.instrucciones),
        esPredeterminado: datos.esPredeterminado,
    }
}

// Revisa la respuesta de la API: si falló, lanza un Error con un texto claro.
async function revisarRespuesta(respuesta: Response) {
    if (respuesta.status === 401) {
        throw new Error(MENSAJE_SESION_EXPIRADA)
    }
    if (!respuesta.ok) {
        throw new Error(await leerMensajeError(respuesta))
    }
}

// GET /direcciones: las direcciones de quien inició sesión.
// Ordenamos para que la predeterminada quede primera (sort con una regla propia).
async function pedirDirecciones(token: string) {
    const respuesta = await fetchConLimite(URL_DIRECCIONES, {
        headers: { "Authorization": "Bearer " + token },
    })
    await revisarRespuesta(respuesta)
    const lista: DireccionApi[] = await respuesta.json()
    const direcciones = lista.map(desdeApi)
    // Si a es predeterminada va antes (-1); si es b, después (1); si no, quedan igual (0).
    direcciones.sort((a, b) => {
        if (a.esPredeterminado && !b.esPredeterminado) {
            return -1
        }
        if (b.esPredeterminado && !a.esPredeterminado) {
            return 1
        }
        return 0
    })
    return direcciones
}

// POST /direcciones: crea una dirección nueva.
async function crearDireccion(token: string, datos: FormularioDireccionCuenta) {
    const respuesta = await fetchConLimite(URL_DIRECCIONES, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
        body: JSON.stringify(paraApi(datos)),
    })
    await revisarRespuesta(respuesta)
}

// PATCH /direcciones/{id}: cambia una dirección que ya existe.
async function actualizarDireccion(token: string, id: number, datos: FormularioDireccionCuenta) {
    const respuesta = await fetchConLimite(URL_DIRECCIONES + "/" + id, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
        body: JSON.stringify(paraApi(datos)),
    })
    await revisarRespuesta(respuesta)
}

// DELETE /direcciones/{id}: la borra. 204 = listo (sin respuesta).
// 409 = la API no deja borrarla (por ejemplo, si un pedido la está usando).
async function eliminarDireccion(token: string, id: number) {
    const respuesta = await fetchConLimite(URL_DIRECCIONES + "/" + id, {
        method: "DELETE",
        headers: { "Authorization": "Bearer " + token },
    })
    if (respuesta.status === 409) {
        throw new Error("No podemos eliminar esta dirección porque está en uso.")
    }
    await revisarRespuesta(respuesta)
}

// ---------- Validación del formulario de Mis datos ----------

// Las reglas de los campos extra (los largos máximos son los de Swagger).
// Teléfono: opcional; si se escribe, igual que en el resto de la tienda (9 dígitos, con o sin +56).
const esquemaExtras = z.object({
    calle: z.string().trim().max(150, "Usa como máximo 150 caracteres"),
    numero: z.string().trim().max(20, "Usa como máximo 20 caracteres"),
    depto: z.string().trim().max(30, "Usa como máximo 30 caracteres"),
    alias: z.string().trim().max(50, "Usa como máximo 50 caracteres"),
    nombreReceptor: z.string().trim().max(100, "Usa como máximo 100 caracteres"),
    telefono: z.string().refine(
        (texto) => texto.trim() === "" || telefonoValido(texto),
        "Ingresa un teléfono válido de 9 dígitos",
    ),
    instrucciones: z.string().trim().max(255, "Usa como máximo 255 caracteres"),
})

// Un mensaje por campo ("?" = puede no tener error).
type ErroresDireccionCuenta = {
    region?: string
    comuna?: string
    calle?: string
    numero?: string
    depto?: string
    alias?: string
    nombreReceptor?: string
    telefono?: string
    instrucciones?: string
}

// Revisa el formulario: primero lo de siempre (validarDireccion, igual que el checkout) y después los extras.
function validarDireccionCuenta(datos: FormularioDireccionCuenta): ErroresDireccionCuenta {
    // "{ ...x }" copia los errores de validarDireccion en un objeto nuevo que podemos completar.
    const errores: ErroresDireccionCuenta = { ...validarDireccion(datos) }
    const resultado = esquemaExtras.safeParse(datos)
    if (!resultado.success) {
        for (const problema of resultado.error.issues) {
            const campo = problema.path[0] as keyof ErroresDireccionCuenta
            if (!errores[campo]) {
                errores[campo] = problema.message
            }
        }
    }
    return errores
}

// ---------- Para el checkout ----------

// ¿Esta dirección guardada es igual a lo que está escrito en el formulario del checkout?
// Sirve para saber cuál marcar como elegida.
function mismaDireccion(guardada: DireccionGuardada, datos: DatosDireccion) {
    return guardada.region === datos.region
        && guardada.comuna === datos.comuna
        && guardada.calle.trim() === datos.calle.trim()
        && guardada.numero.trim() === datos.numero.trim()
        && guardada.depto.trim() === datos.depto.trim()
}

// El borrador del checkout con los datos de una dirección guardada. Las instrucciones de entrega pasan a
// "Indicaciones" (si la dirección no tiene, dejamos lo que ya había escrito).
function conGuardada(borrador: BorradorCheckout, direccion: DireccionGuardada): BorradorCheckout {
    return {
        ...borrador,
        region: direccion.region,
        comuna: direccion.comuna,
        calle: direccion.calle,
        numero: direccion.numero,
        depto: direccion.depto,
        indicaciones: direccion.instrucciones !== "" ? direccion.instrucciones : borrador.indicaciones,
    }
}

export { conGuardada, direccionVacia, mismaDireccion, pedirDirecciones, crearDireccion, actualizarDireccion, eliminarDireccion, validarDireccionCuenta }
export type { DireccionGuardada, FormularioDireccionCuenta, ErroresDireccionCuenta }
