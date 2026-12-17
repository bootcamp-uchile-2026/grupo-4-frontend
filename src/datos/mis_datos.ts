// RESUMEN: reglas para revisar los formularios de "Mi cuenta → Mis datos" (Figma C6):
// - Editar datos: nombre, apellido y teléfono.
// - Cambiar contraseña: la actual, la nueva y su repetición (y solo la nueva para Recuperar contraseña).
// También arma el teléfono como lo pide la API (+56912345678) y como se muestra ("+56 9 1234 5678"),
// y el RUT como se muestra ("12.345.678-5").
import { z } from "zod"  // Zod: librería para revisar (validar) que los datos tengan el formato correcto
import { soloDigitosTelefono, telefonoValido } from "./checkout"

// Largo de la contraseña según Swagger (UpdateMiPerfilDto: minLength 8, maxLength 72).
const LARGO_MINIMO_CONTRASENA = 8
const LARGO_MAXIMO_CONTRASENA = 72

// ---------- Editar datos ----------

const esquemaDatosPersonales = z.object({
    // trim() quita los espacios de los bordes; min(2) = al menos 2 letras.
    nombre: z.string().trim().min(2, "Ingresa tu nombre"),
    apellido: z.string().trim().min(2, "Ingresa tu apellido"),
    // Teléfono: 9 números que empiezan con 9 (celular) o 2 (fijo), con o sin +56 y espacios. Igual que en el checkout.
    telefono: z.string().refine(
        (texto) => telefonoValido(texto),
        "Ingresa un teléfono válido de 9 dígitos",
    ),
})

// Un mensaje por campo. El "?" significa que el campo puede no tener error.
type ErroresDatosPersonales = {
    nombre?: string
    apellido?: string
    telefono?: string
}

// Revisa los datos y devuelve los errores encontrados ({} = todo bien).
function validarDatosPersonales(nombre: string, apellido: string, telefono: string): ErroresDatosPersonales {
    // safeParse NO lanza error: devuelve success = true (todo bien) o false (algo falló).
    const resultado = esquemaDatosPersonales.safeParse({ nombre, apellido, telefono })
    const errores: ErroresDatosPersonales = {}
    if (!resultado.success) {
        // resultado.error.issues es la lista de problemas. path[0] = el nombre del campo malo.
        for (const problema of resultado.error.issues) {
            const campo = problema.path[0] as keyof ErroresDatosPersonales
            if (!errores[campo]) {
                errores[campo] = problema.message  // guardamos solo el primer error de cada campo
            }
        }
    }
    return errores
}

// ---------- Cambiar contraseña ----------

type ErroresContrasena = {
    actual?: string
    nueva?: string
    repetir?: string
}

// Revisa que escribió la contraseña actual, la nueva y que la repetición sea igual ({} = todo bien).
// Son reglas simples, así que las revisamos con if (sin Zod), igual que en "Crear cuenta".
function validarContrasenas(actual: string, nueva: string, repetir: string): ErroresContrasena {
    const errores = validarNuevaContrasena(nueva, repetir)
    if (actual === "") {
        errores.actual = "Ingresa tu contraseña actual"
    }
    return errores
}

// Revisa solo la contraseña nueva y su repetición. La usan "Cambiar contraseña" (arriba)
// y "Crea tu nueva contraseña" de Recuperar contraseña (que no pide la actual).
function validarNuevaContrasena(nueva: string, repetir: string): ErroresContrasena {
    const errores: ErroresContrasena = {}
    if (nueva.length < LARGO_MINIMO_CONTRASENA) {
        errores.nueva = "La contraseña debe tener al menos " + LARGO_MINIMO_CONTRASENA + " caracteres"
    } else if (nueva.length > LARGO_MAXIMO_CONTRASENA) {
        errores.nueva = "La contraseña puede tener como máximo " + LARGO_MAXIMO_CONTRASENA + " caracteres"
    }
    if (repetir !== nueva) {
        errores.repetir = "Las contraseñas no coinciden"
    }
    return errores
}

// ---------- Teléfono ----------

// Arma el teléfono como lo guardamos en la API: "+56" + los 9 números. Ej: "+56912345678"
function telefonoParaApi(telefono: string) {
    return "+56" + soloDigitosTelefono(telefono)
}

// Arma el teléfono para mostrarlo. Ej: "+56912345678" → "+56 9 1234 5678"
// Si no tiene 9 números, lo dejamos tal cual llegó.
function formatoTelefono(telefono: string) {
    const digitos = soloDigitosTelefono(telefono)
    if (digitos.length !== 9) {
        return telefono
    }
    // slice(a, b) = el pedazo de texto desde la posición a hasta antes de b.
    return "+56 " + digitos.slice(0, 1) + " " + digitos.slice(1, 5) + " " + digitos.slice(5)
}

// El RUT con puntos y guion para mostrarlo. Ej: "12345678-5" → "12.345.678-5"
function formatoRut(rut: string) {
    // Dejamos solo números y la K (el dígito verificador puede ser K).
    const limpio = rut.replace(/[^0-9kK]/g, "").toUpperCase()
    if (limpio.length < 2) {
        return rut   // muy corto: lo mostramos tal cual
    }
    const cuerpo = limpio.slice(0, -1)       // todo menos el último. Ej: "12345678"
    const verificador = limpio.slice(-1)     // el último. Ej: "5"
    // Recorremos el cuerpo y ponemos un punto cada 3 números, contando desde la derecha.
    let conPuntos = ""
    for (let i = 0; i < cuerpo.length; i++) {
        conPuntos = conPuntos + cuerpo[i]
        const quedan = cuerpo.length - i - 1   // cuántos números quedan a la derecha
        if (quedan > 0 && quedan % 3 === 0) {
            conPuntos = conPuntos + "."
        }
    }
    return conPuntos + "-" + verificador
}

export { validarDatosPersonales, validarContrasenas, validarNuevaContrasena, telefonoParaApi, formatoTelefono, formatoRut }
export type { ErroresDatosPersonales, ErroresContrasena }
