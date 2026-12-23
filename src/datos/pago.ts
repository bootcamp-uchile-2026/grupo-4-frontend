// RESUMEN: reglas del paso 3 "Pago" del checkout (Figma Flujo 7: "Método de pago").
// - Detectar la marca de la tarjeta por sus primeros números (Visa, Mastercard, American Express).
// - Dar formato mientras se escribe: "4242424242424242" → "4242 4242 4242 4242" y "1228" → "12 / 28".
// - Revisar los datos de la tarjeta con Zod, con los mensajes del Figma ("Error de validación").
//   Desde dic 2026 el número también debe pasar la prueba de Luhn (pasaLuhn), igual que en la API:
//   así un número mal escrito se marca al tiro, sin esperar la respuesta de POST /tarjetas.
// - OPCION_NUEVA: el valor de "Ingresar nueva tarjeta" en el paso Pago de la suscripción.
// IMPORTANTE: desde dic 2026 el checkout paga con la API (pasarela simulada de backend, ver compra_api.ts):
// los datos de la tarjeta se envían UNA vez a POST /tarjetas, que los descarta. El front nunca los guarda.
// La tarjeta terminada en 0002 la rechaza la API.
import { z } from "zod"

// Las marcas que se muestran arriba del número de tarjeta.
const MARCAS = ["Visa", "Mastercard", "American Express", "Redcompra"]

// Deja solo los números. \D = "cualquier cosa que NO sea un número"; la "g" = todas las veces.
function soloDigitos(texto: string) {
    return texto.replace(/\D/g, "")
}

// Adivina la marca por cómo empieza el número (los bancos usan estos comienzos):
// Visa empieza con 4 · Mastercard con 51 a 55 o con 2 · American Express con 34 o 37.
// Devuelve "" si todavía no se sabe. (Redcompra no se puede adivinar por el número.)
function detectarMarca(numero: string) {
    const digitos = soloDigitos(numero)
    if (digitos.startsWith("34") || digitos.startsWith("37")) {
        return "American Express"
    }
    if (digitos.startsWith("4")) {
        return "Visa"
    }
    const dosPrimeros = Number(digitos.slice(0, 2))   // slice(0, 2) = los 2 primeros números
    if ((dosPrimeros >= 51 && dosPrimeros <= 55) || digitos.startsWith("2")) {
        return "Mastercard"
    }
    return ""
}

// ¿El número pasa la prueba de Luhn? Es la cuenta que usan todas las tarjetas para detectar
// un número mal escrito (un dígito cambiado o dos dígitos al revés). La API hace la misma prueba.
// Cómo se calcula, recorriendo el número de DERECHA a IZQUIERDA:
// 1. Uno sí y uno no se multiplica por 2 (el último número no, el penúltimo sí, y así).
// 2. Si al multiplicar queda de 2 cifras (ej: 7 × 2 = 14), se le resta 9 (14 − 9 = 5).
// 3. Se suman todos. Si la suma termina en 0 (se divide justo por 10), el número es válido.
// Ej: "4242 4242 4242 4242" sí pasa; "1234 5678 9012 3456" no.
function pasaLuhn(numero: string) {
    const digitos = soloDigitos(numero)
    let suma = 0
    let duplicar = false   // el último número (el primero que miramos) no se duplica
    for (let i = digitos.length - 1; i >= 0; i--) {
        let valor = Number(digitos[i])
        if (duplicar) {
            valor = valor * 2
            if (valor > 9) {
                valor = valor - 9
            }
        }
        suma = suma + valor
        duplicar = !duplicar   // ! = lo contrario: va alternando true, false, true...
    }
    return suma % 10 === 0   // % 10 = el resto al dividir por 10
}

// Cuántos números tiene la tarjeta: American Express 15, las demás 16.
function largoTarjeta(numero: string) {
    if (detectarMarca(numero) === "American Express") {
        return 15
    }
    return 16
}

// Cuántos números tiene el CVV: American Express 4, las demás 3.
function largoCvv(numero: string) {
    if (detectarMarca(numero) === "American Express") {
        return 4
    }
    return 3
}

// Formato del número mientras se escribe: un espacio cada 4 números. Ej: "4242 4242 4242 4242".
function formatearNumeroTarjeta(texto: string) {
    const digitos = soloDigitos(texto).slice(0, 16)   // como máximo 16 números
    let resultado = ""
    for (let i = 0; i < digitos.length; i++) {
        // i % 4 === 0 = cada vez que se completan 4 números (sin contar el primero)
        if (i > 0 && i % 4 === 0) {
            resultado = resultado + " "
        }
        resultado = resultado + digitos[i]
    }
    return resultado
}

// Formato del vencimiento mientras se escribe: "1228" → "12 / 28".
function formatearVencimiento(texto: string) {
    const digitos = soloDigitos(texto).slice(0, 4)   // MMAA: 4 números
    if (digitos.length <= 2) {
        return digitos
    }
    return digitos.slice(0, 2) + " / " + digitos.slice(2)
}

// ¿El vencimiento es una fecha válida y todavía no pasó? Ej: "12 / 28" = diciembre de 2028.
function vencimientoValido(texto: string) {
    const digitos = soloDigitos(texto)
    if (digitos.length !== 4) {
        return false
    }
    const mes = Number(digitos.slice(0, 2))
    const anio = 2000 + Number(digitos.slice(2))
    if (mes < 1 || mes > 12) {
        return false
    }
    // La tarjeta sirve hasta el último día de su mes: la comparamos con el mes actual.
    const hoy = new Date()
    const mesActual = hoy.getMonth() + 1   // getMonth() cuenta desde 0
    if (anio < hoy.getFullYear()) {
        return false
    }
    if (anio === hoy.getFullYear() && mes < mesActual) {
        return false
    }
    return true
}

type DatosTarjeta = {
    numero: string        // con espacios, ej: "4242 4242 4242 4242"
    vencimiento: string   // ej: "12 / 28"
    cvv: string
    nombre: string
}

// El valor de la opción "Ingresar nueva tarjeta" en el paso Pago de la suscripción
// (las tarjetas guardadas usan "guardada-" + id).
const OPCION_NUEVA = "nueva"

const tarjetaVacia: DatosTarjeta = { numero: "", vencimiento: "", cvv: "", nombre: "" }

type ErroresTarjeta = {
    numero?: string
    vencimiento?: string
    cvv?: string
    nombre?: string
}

// Revisa la tarjeta y devuelve los errores ({} = todo bien). Mensajes del Figma.
// El esquema se arma dentro de la función porque el largo del número y del CVV depende de la marca.
function validarTarjeta(tarjeta: DatosTarjeta): ErroresTarjeta {
    const esquema = z.object({
        numero: z.string().refine(
            // largo correcto para su marca + marca conocida + pasa la prueba de Luhn
            (texto) => soloDigitos(texto).length === largoTarjeta(texto) && detectarMarca(texto) !== "" && pasaLuhn(texto),
            "El número de tarjeta no es válido",
        ),
        vencimiento: z.string().refine(vencimientoValido, "Ingresa una fecha válida (MM/AA)"),
        cvv: z.string().refine(
            (texto) => soloDigitos(texto).length === largoCvv(tarjeta.numero) && soloDigitos(texto) === texto,
            "El CVV debe tener " + largoCvv(tarjeta.numero) + " dígitos",
        ),
        nombre: z.string().trim().min(1, "Ingresa nombre en la tarjeta"),
    })

    const resultado = esquema.safeParse(tarjeta)
    const errores: ErroresTarjeta = {}
    if (!resultado.success) {
        for (const problema of resultado.error.issues) {
            const campo = problema.path[0] as keyof ErroresTarjeta
            if (!errores[campo]) {
                errores[campo] = problema.message
            }
        }
    }
    return errores
}

export {
    OPCION_NUEVA,
    MARCAS, detectarMarca, largoCvv,
    formatearNumeroTarjeta, formatearVencimiento, tarjetaVacia, validarTarjeta,
}
export type { DatosTarjeta, ErroresTarjeta }
