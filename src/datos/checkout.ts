// RESUMEN: el "borrador" del checkout (Flujo 7) y las reglas para revisar lo que se escribe en cada paso.
// El borrador guarda lo que el comprador va llenando en los pasos Datos → Entrega → Pago,
// así no se pierde al avanzar, volver o recargar la página (igual que el borrador de la suscripción).
// Paso 1 "Datos": nombre, email y teléfono (validarDatosContacto).
// Paso 2 "Entrega": región, comuna, calle, número, depto, indicaciones (validarDireccion)
// y el tipo de despacho: Estándar o Express, con su costo y sus días (DESPACHOS).
// soloDigitosTelefono y telefonoValido también los usan "Mis datos", Crear cuenta y el panel de administración.
// validarDireccion y direccionCompleta también las usan las direcciones guardadas de "Mis datos" (datos/direcciones.ts).
import { z } from "zod"  // Zod: librería para revisar (validar) que los datos tengan el formato correcto

type BorradorCheckout = {
    nombre: string        // nombre completo, ej: "Camila Rojas"
    email: string
    telefono: string      // tal como lo escribió, ej: "+56 9 1234 5678"
    crearCuenta: boolean  // marcó "Crear una cuenta con estos datos": se le ofrece al final de la compra
    // Paso 2 "Entrega"
    region: string        // ej: "Región Metropolitana" ("" = no ha elegido)
    comuna: string        // ej: "Ñuñoa"
    calle: string         // ej: "Avenida Irarrázaval"
    numero: string        // ej: "1234" (texto, porque puede ser "1234-B")
    depto: string         // opcional, ej: "depto 206"
    indicaciones: string  // opcional, ej: "dejar en conserjería"
    despacho: string      // "estandar", "express" o "" (no ha elegido)
}

// Cómo empieza el borrador: todo vacío.
const borradorCheckoutVacio: BorradorCheckout = {
    nombre: "",
    email: "",
    telefono: "",
    crearCuenta: false,
    region: "",
    comuna: "",
    calle: "",
    numero: "",
    depto: "",
    indicaciones: "",
    despacho: "",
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

// ¿El teléfono sirve para la API? 9 números que empiezan con 9 (celular) o 2 (fijo de Santiago),
// con o sin +56 y espacios. La API acepta "+569" o "+562" seguido de 8 números.
function telefonoValido(telefono: string) {
    const digitos = soloDigitosTelefono(telefono)
    return digitos.length === 9 && (digitos.startsWith("9") || digitos.startsWith("2"))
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
    // Teléfono: 9 números que empiezan con 9 (celular) o 2 (fijo), con o sin +56 y espacios.
    telefono: z.string().refine(
        (texto) => telefonoValido(texto),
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

// =====================================================================
// Paso 2 "Entrega"
// =====================================================================

// Los dos tipos de despacho (Figma "Tipo de despacho"). La API todavía no tiene costos de envío,
// así que los dejamos aquí. "desde" y "hasta" = en cuántos días llega, contando desde hoy.
type Despacho = {
    id: string       // lo que se guarda en el borrador: "estandar" o "express"
    nombre: string   // lo que se lee en pantalla
    costo: number
    desde: number
    hasta: number    // si es igual a "desde", llega un solo día
}

const DESPACHOS: Despacho[] = [
    { id: "estandar", nombre: "Estándar", costo: 3000, desde: 3, hasta: 5 },
    { id: "express", nombre: "Express", costo: 5000, desde: 1, hasta: 1 },
]

// Busca un despacho por su id. Devuelve undefined si no eligió ninguno (id = "").
function buscarDespacho(id: string) {
    for (const despacho of DESPACHOS) {
        if (despacho.id === id) {
            return despacho
        }
    }
    return undefined
}

// Las reglas de la dirección, con los mensajes del Figma ("Entrega · Error de validación").
// Depto e indicaciones son opcionales: no los revisamos.
const esquemaDireccion = z.object({
    region: z.string().min(1, "Selecciona una región"),
    comuna: z.string().min(1, "Selecciona una comuna"),
    calle: z.string().trim().min(1, "Ingresa calle o avenida"),
    numero: z.string().trim().min(1, "Ingresa el número de la dirección"),
})

// Los datos de una dirección. El borrador del checkout los tiene, y también cada dirección guardada.
// (Por eso validarDireccion y direccionCompleta reciben este tipo: sirven para los dos.)
type DatosDireccion = {
    region: string
    comuna: string
    calle: string
    numero: string
    depto: string
}

type ErroresDireccion = {
    region?: string
    comuna?: string
    calle?: string
    numero?: string
}

// Revisa una dirección (la del borrador o una guardada) y devuelve los errores encontrados ({} = todo bien).
function validarDireccion(direccion: DatosDireccion): ErroresDireccion {
    const resultado = esquemaDireccion.safeParse(direccion)
    const errores: ErroresDireccion = {}
    if (!resultado.success) {
        for (const problema of resultado.error.issues) {
            const campo = problema.path[0] as keyof ErroresDireccion
            if (!errores[campo]) {
                errores[campo] = problema.message
            }
        }
    }
    return errores
}

// La dirección en una sola línea (sin la región, que el pedido guarda aparte).
// Ej: "Avenida Irarrázaval 1234, depto 206, Ñuñoa"
function direccionCompleta(direccion: DatosDireccion) {
    let texto = direccion.calle.trim() + " " + direccion.numero.trim()
    if (direccion.depto.trim() !== "") {
        texto = texto + ", " + direccion.depto.trim()
    }
    return texto + ", " + direccion.comuna
}

// En cuántos días llega un despacho, en palabras. Ej: "3 a 5 días" o "llega mañana".
// La usan la Confirmación de la compra y el Detalle del pedido (Mi cuenta).
function textoDiasDespacho(despacho: Despacho) {
    if (despacho.desde === despacho.hasta && despacho.desde === 1) {
        return "llega mañana"
    }
    if (despacho.desde === despacho.hasta) {
        return despacho.desde + " días"
    }
    return despacho.desde + " a " + despacho.hasta + " días"
}

// Los borradores guardados ANTES de agregar el paso Entrega no traen región, comuna, etc.
// Esta función completa lo que falte con los valores vacíos, para que nada quede undefined.
// {...vacio, ...borrador} = parte del borrador vacío y encima copia lo que sí tenga guardado.
function completarBorrador(borrador: BorradorCheckout): BorradorCheckout {
    return { ...borradorCheckoutVacio, ...borrador }
}

export { borradorCheckoutVacio, validarDatosContacto, soloDigitosTelefono, telefonoValido }
export { DESPACHOS, buscarDespacho, validarDireccion, direccionCompleta, textoDiasDespacho, completarBorrador }
export type { BorradorCheckout, ErroresDatosContacto, Despacho, DatosDireccion, ErroresDireccion }
