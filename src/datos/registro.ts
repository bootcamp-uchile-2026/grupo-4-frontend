// RESUMEN: reglas y ayudas para crear una cuenta (Figma "8.5 Crear cuenta" y "8.7 Completa tu perfil").
// - RUT: revisa el dígito verificador (el número después del guion) y lo arma como lo pide la API.
// - Fecha de nacimiento: listas de días, meses y años para los 3 menús, y la fecha "AAAA-MM-DD" para la API.
// - Formulario "Completa tu perfil": revisa RUT, teléfono, fecha y la casilla de términos con Zod.
// Lo usan el modal de acceso (Crear cuenta) y el modal "Nuevo usuario" del panel de administración.
import { z } from "zod"
import { telefonoValido } from "./checkout"

// ---------- RUT ----------

// Deja solo números y la K (en mayúscula). Ej: "12.345.678-k" → "12345678K"
function limpiarRut(rut: string) {
    // [^0-9kK] = "cualquier cosa que NO sea un número ni una k". La "g" = todas las veces.
    return rut.replace(/[^0-9kK]/g, "").toUpperCase()
}

// Calcula el dígito verificador de un RUT con el "módulo 11" (la regla oficial de Chile).
// Ej: "12345678" → "5"
// Se recorren los números de DERECHA a IZQUIERDA multiplicándolos por 2, 3, 4, 5, 6, 7, 2, 3...
// Después: 11 - (la suma dividida por 11, lo que sobra). Si da 11 es "0" y si da 10 es "K".
function digitoVerificador(cuerpo: string) {
    let suma = 0
    let multiplicador = 2
    for (let i = cuerpo.length - 1; i >= 0; i = i - 1) {
        suma = suma + Number(cuerpo[i]) * multiplicador
        multiplicador = multiplicador + 1
        if (multiplicador > 7) {
            multiplicador = 2
        }
    }
    const resultado = 11 - (suma % 11)   // % = lo que sobra de la división
    if (resultado === 11) {
        return "0"
    }
    if (resultado === 10) {
        return "K"
    }
    return String(resultado)
}

// ¿El RUT está bien escrito y su dígito verificador calza? Acepta con o sin puntos y guion.
function rutValido(rut: string) {
    const limpio = limpiarRut(rut)
    // Un RUT tiene de 7 a 8 números + 1 dígito verificador.
    if (limpio.length < 8 || limpio.length > 9) {
        return false
    }
    const cuerpo = limpio.slice(0, -1)    // todo menos el último
    const digito = limpio.slice(-1)       // el último
    // El cuerpo tiene que ser solo números (la K solo puede ir al final).
    if (!/^[0-9]+$/.test(cuerpo)) {
        return false
    }
    return digitoVerificador(cuerpo) === digito
}

// Arma el RUT como lo pide la API: sin puntos y con guion. Ej: "12.345.678-5" → "12345678-5"
function rutParaApi(rut: string) {
    const limpio = limpiarRut(rut)
    return limpio.slice(0, -1) + "-" + limpio.slice(-1)
}

// ---------- Fecha de nacimiento ----------

const DIAS: string[] = []
for (let dia = 1; dia <= 31; dia = dia + 1) {
    DIAS.push(String(dia))
}

// value = el número del mes (1 a 12) y texto = el nombre que se ve en el menú.
const MESES = [
    { valor: "1", texto: "Enero" }, { valor: "2", texto: "Febrero" }, { valor: "3", texto: "Marzo" },
    { valor: "4", texto: "Abril" }, { valor: "5", texto: "Mayo" }, { valor: "6", texto: "Junio" },
    { valor: "7", texto: "Julio" }, { valor: "8", texto: "Agosto" }, { valor: "9", texto: "Septiembre" },
    { valor: "10", texto: "Octubre" }, { valor: "11", texto: "Noviembre" }, { valor: "12", texto: "Diciembre" },
]

// Los años del menú: desde el año actual hacia atrás, 100 años. Ej: ["2026", "2025", ..., "1926"]
function aniosNacimiento() {
    const anios: string[] = []
    const actual = new Date().getFullYear()
    for (let anio = actual; anio >= actual - 100; anio = anio - 1) {
        anios.push(String(anio))
    }
    return anios
}

// ¿La fecha existe (ej: no "31 de febrero") y ya pasó?
function fechaNacimientoValida(dia: string, mes: string, anio: string) {
    if (dia === "" || mes === "" || anio === "") {
        return false
    }
    // new Date(año, mes - 1, día): en JavaScript los meses parten en 0 (enero = 0).
    const fecha = new Date(Number(anio), Number(mes) - 1, Number(dia))
    // Si el día no existe, JavaScript "se pasa" al mes siguiente (31 feb → 3 mar): así lo detectamos.
    if (fecha.getDate() !== Number(dia) || fecha.getMonth() !== Number(mes) - 1) {
        return false
    }
    return fecha < new Date()
}

// Arma la fecha como la pide la API: "AAAA-MM-DD". Ej: ("5", "4", "1995") → "1995-04-05"
// padStart(2, "0") agrega un 0 adelante si tiene 1 número: "5" → "05".
function fechaParaApi(dia: string, mes: string, anio: string) {
    return anio + "-" + mes.padStart(2, "0") + "-" + dia.padStart(2, "0")
}

// ---------- Paso 1: "Crear cuenta" ----------

// Lo que se escribe en el paso 1. Se guarda en el modal mientras la persona completa el paso 2.
type DatosCuenta = {
    nombre: string
    apellido: string
    email: string
    password: string
    confirmarPassword: string
}

const cuentaVacia: DatosCuenta = {
    nombre: "",
    apellido: "",
    email: "",
    password: "",
    confirmarPassword: "",
}

// ---------- Paso 2: "Completa tu perfil" ----------

// Lo que se escribe en el paso 2 (todo es texto, así llega desde los <input> y <select>).
type FormularioPerfil = {
    rut: string
    telefono: string
    dia: string        // "" = todavía no elige
    mes: string
    anio: string
    acepta: boolean    // la casilla de Términos y condiciones
}

const perfilVacio: FormularioPerfil = {
    rut: "",
    telefono: "",
    dia: "",
    mes: "",
    anio: "",
    acepta: false,
}

// Reglas de cada campo (la fecha se revisa aparte, en validarPerfil, porque son 3 menús juntos).
const esquemaPerfil = z.object({
    rut: z.string().refine((texto) => rutValido(texto), "Ingresa un RUT válido"),
    telefono: z.string().refine((texto) => telefonoValido(texto), "Ingresa un teléfono válido de 9 dígitos"),
    acepta: z.boolean().refine((valor) => valor === true, "Debes aceptar los Términos y condiciones"),
})

// Un mensaje por campo. El "?" significa que el campo puede no tener error.
type ErroresPerfil = {
    rut?: string
    telefono?: string
    fecha?: string
    acepta?: string
}

// Revisa el formulario y devuelve los errores encontrados ({} = todo bien).
function validarPerfil(formulario: FormularioPerfil): ErroresPerfil {
    const errores: ErroresPerfil = {}
    const resultado = esquemaPerfil.safeParse(formulario)
    if (!resultado.success) {
        for (const problema of resultado.error.issues) {
            const campo = problema.path[0] as keyof ErroresPerfil
            // Solo el primer error de cada campo.
            if (!errores[campo]) {
                errores[campo] = problema.message
            }
        }
    }
    // La fecha: los 3 menús tienen que formar una fecha que exista y que ya pasó.
    if (!fechaNacimientoValida(formulario.dia, formulario.mes, formulario.anio)) {
        errores.fecha = "Selecciona una fecha de nacimiento válida"
    }
    return errores
}

export type { DatosCuenta, FormularioPerfil, ErroresPerfil }
export {
    rutValido, rutParaApi, DIAS, MESES, aniosNacimiento, fechaNacimientoValida, fechaParaApi,
    cuentaVacia, perfilVacio, validarPerfil,
}
