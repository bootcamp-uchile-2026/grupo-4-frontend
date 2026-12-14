// RESUMEN: reglas para revisar el formulario "Nuevo productor" / "Editar productor" del panel
// de administración (Figma A4.1, A4.2 y A4.1b "Error de validación").
// Los mensajes de error son los del Figma. Región y comuna son obligatorias (con * en el Figma).
// "Origen" (ej: "Valle del Maipo") es opcional: el modal del Figma no lo tiene, pero la tarjeta del productor sí lo muestra.
// Al CREAR un productor la API además le crea su cuenta, así que pide datos que el Figma no tiene:
// nombre y apellido del responsable, RUT, fecha de nacimiento y una contraseña.
import { z } from "zod"  // Zod: librería para revisar (validar) que los datos tengan el formato correcto
import { telefonoValido } from "./checkout"
import { rutValido, fechaNacimientoValida } from "./registro"

// Largo de la contraseña según Swagger (CreateProveedorDto: minLength 8, maxLength 72).
const LARGO_MINIMO_CONTRASENA = 8
const LARGO_MAXIMO_CONTRASENA = 72

// Lo que se escribe en el formulario (todo es texto, así llega desde los <input>).
type FormularioProveedor = {
    nombre: string
    email: string
    telefono: string
    region: string               // "" = todavía no elige
    comuna: string
    origen: string               // opcional. Ej: "Valle del Maipo"
    descripcion: string          // en el Figma se llama "Historia del productor"
    nombreResponsable: string    // solo al crear
    apellido: string             // solo al crear
    rut: string                  // solo al crear
    dia: string                  // fecha de nacimiento del responsable, solo al crear
    mes: string
    anio: string
    password: string             // solo al crear
}

const proveedorVacio: FormularioProveedor = {
    nombre: "",
    email: "",
    telefono: "",
    region: "",
    comuna: "",
    origen: "",
    descripcion: "",
    nombreResponsable: "",
    apellido: "",
    rut: "",
    dia: "",
    mes: "",
    anio: "",
    password: "",
}

// Reglas de los datos que se ven al crear Y al editar.
const esquemaDatos = z.object({
    nombre: z.string().trim().min(1, "Ingresa nombre del productor"),
    email: z.email("Ingresa un email válido (ej: nombre@correo.cl)"),
    // Teléfono: 9 números que empiezan con 9 (celular) o 2 (fijo), con o sin +56 y espacios. Igual que en el checkout.
    telefono: z.string().refine(
        (texto) => telefonoValido(texto),
        "Ingresa un teléfono válido de 9 dígitos",
    ),
    region: z.string().min(1, "Selecciona una región"),
    comuna: z.string().trim().min(1, "Ingresa una comuna"),
    // Opcional, pero la API acepta hasta 150 letras.
    origen: z.string().trim().max(150, "El origen puede tener como máximo 150 caracteres"),
    descripcion: z.string().trim().min(1, "Ingresa la historia del productor"),
})

// Reglas de la cuenta del productor: solo se revisan al CREAR.
const esquemaCuenta = z.object({
    nombreResponsable: z.string().trim().min(1, "Ingresa el nombre del responsable"),
    apellido: z.string().trim().min(1, "Ingresa el apellido del responsable"),
    rut: z.string().refine((texto) => rutValido(texto), "Ingresa un RUT válido"),
    password: z.string()
        .min(LARGO_MINIMO_CONTRASENA, "La contraseña debe tener al menos " + LARGO_MINIMO_CONTRASENA + " caracteres")
        .max(LARGO_MAXIMO_CONTRASENA, "La contraseña puede tener como máximo " + LARGO_MAXIMO_CONTRASENA + " caracteres"),
})

// Un mensaje por campo. El "?" significa que el campo puede no tener error.
type ErroresProveedor = {
    nombre?: string
    email?: string
    telefono?: string
    region?: string
    comuna?: string
    origen?: string
    descripcion?: string
    nombreResponsable?: string
    apellido?: string
    rut?: string
    fecha?: string
    password?: string
}

// Revisa el formulario y devuelve los errores encontrados ({} = todo bien).
// esNuevo = true revisa también la cuenta (responsable, RUT, fecha de nacimiento y contraseña).
function validarProveedor(formulario: FormularioProveedor, esNuevo: boolean): ErroresProveedor {
    const errores: ErroresProveedor = {}

    // Junta los problemas de un safeParse en "errores" (solo el primero de cada campo).
    // "issues" es la lista de problemas que encontró Zod; path[0] = el nombre del campo malo.
    function anotar(issues: z.core.$ZodIssue[]) {
        for (const problema of issues) {
            const campo = problema.path[0] as keyof ErroresProveedor
            if (!errores[campo]) {
                errores[campo] = problema.message
            }
        }
    }

    const resultadoDatos = esquemaDatos.safeParse({ ...formulario, email: formulario.email.trim() })
    if (!resultadoDatos.success) {
        anotar(resultadoDatos.error.issues)
    }
    if (esNuevo) {
        const resultadoCuenta = esquemaCuenta.safeParse(formulario)
        if (!resultadoCuenta.success) {
            anotar(resultadoCuenta.error.issues)
        }
        // La fecha son 3 menús: la revisamos aparte (tiene que existir y ya haber pasado).
        if (!fechaNacimientoValida(formulario.dia, formulario.mes, formulario.anio)) {
            errores.fecha = "Selecciona una fecha de nacimiento válida"
        }
    }
    return errores
}

export type { FormularioProveedor, ErroresProveedor }
export { proveedorVacio, validarProveedor }
