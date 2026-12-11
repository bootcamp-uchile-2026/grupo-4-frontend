// RESUMEN: el "borrador" del checkout (Flujo 7) y las reglas para revisar los datos de contacto.
// El borrador guarda lo que el comprador va llenando en los pasos Datos → Entrega → Pago,
// así no se pierde al avanzar, volver o recargar la página (igual que el borrador de la suscripción).
// soloDigitosTelefono también la usa "Mis datos" (Mi cuenta) para revisar el teléfono.
import { z } from "zod"  // Zod: librería para revisar (validar) que los datos tengan el formato correcto

type BorradorCheckout = {
    nombre: string        // nombre completo, ej: "Camila Rojas"
    email: string
    telefono: string      // tal como lo escribió, ej: "+56 9 1234 5678"
    crearCuenta: boolean  // marcó "Crear una cuenta con estos datos": se le ofrece al final de la compra
}

// Cómo empieza el borrador: todo vacío.
const borradorCheckoutVacio: BorradorCheckout = {
    nombre: "",
    email: "",
    telefono: "",
    crearCuenta: false,
}

// Deja solo los números del teléfono y le quita el "56" de Chile si lo escribió.
// Ej: "+56 9 1234 5678" → "912345678"   ·   "9 1234 5678" → "912345678"
function soloDigitosTelefono(telefono: string) {
    // \D = "cualquier cosa que NO sea un número". La "g" = "todas las veces que aparezca".
    const digitos = telefono.replace(/\D/g, "")
    if (digitos.length === 11 && digitos.startsWith("56")) {
        return digitos.slice(2)  // slice(2) = desde la tercera letra en adelante
    }
    return digitos
}

// Las reglas de cada campo, con los mensajes de error del Figma ("Datos · Error de validación").
const esquemaDatosContacto = z.object({
    // Nombre completo: al menos dos palabras (nombre y apellido), ej: "Camila Rojas".
    // .refine(...) agrega una regla propia: split(/\s+/) corta el texto en cada espacio.
    nombre: z.string().trim().refine(
        (texto) => texto.split(/\s+/).length >= 2 && texto.length >= 5,
        "Ingresa tu nombre completo",
    ),
    email: z.email("Ingresa un email válido (ej: nombre@correo.cl)"),
    // Teléfono: 9 números (un celular chileno), con o sin +56 y espacios.
    telefono: z.string().refine(
        (texto) => soloDigitosTelefono(texto).length === 9,
        "Ingresa un teléfono válido de 9 dígitos",
    ),
})

// Un mensaje por campo. El "?" significa que el campo puede no tener error.
type ErroresDatosContacto = {
    nombre?: string
    email?: string
    telefono?: string
}

// Revisa los datos y devuelve los errores encontrados ({} = todo bien).
function validarDatosContacto(nombre: string, email: string, telefono: string): ErroresDatosContacto {
    // safeParse NO lanza error: devuelve success = true (todo bien) o false (algo falló).
    const resultado = esquemaDatosContacto.safeParse({ nombre, email: email.trim(), telefono })
    const errores: ErroresDatosContacto = {}
    if (!resultado.success) {
        // resultado.error.issues es la lista de problemas. path[0] = el nombre del campo malo.
        for (const problema of resultado.error.issues) {
            const campo = problema.path[0] as keyof ErroresDatosContacto
            if (!errores[campo]) {
                errores[campo] = problema.message  // guardamos solo el primer error de cada campo
            }
        }
    }
    return errores
}

export { borradorCheckoutVacio, validarDatosContacto, soloDigitosTelefono }
export type { BorradorCheckout, ErroresDatosContacto }
