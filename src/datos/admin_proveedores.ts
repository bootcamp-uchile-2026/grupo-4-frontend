// RESUMEN: reglas para revisar el formulario "Nuevo productor" / "Editar productor" del panel
// de administración (Figma A4.1, A4.2 y A4.1b "Error de validación").
// Los mensajes de error son los del Figma. Al CREAR un productor la API además le crea su cuenta,
// así que pide 3 datos que el Figma no tiene: nombre y apellido del responsable, y una contraseña.
import { z } from "zod"  // Zod: librería para revisar (validar) que los datos tengan el formato correcto
import { soloDigitosTelefono } from "./checkout"

// Largo de la contraseña según Swagger (CreateProveedorDto: minLength 8, maxLength 72).
const LARGO_MINIMO_CONTRASENA = 8
const LARGO_MAXIMO_CONTRASENA = 72

// Lo que se escribe en el formulario (todo es texto, así llega desde los <input>).
type FormularioProveedor = {
    nombre: string
    email: string
    telefono: string
    descripcion: string          // en el Figma se llama "Historia del productor"
    nombreResponsable: string    // solo al crear
    apellido: string             // solo al crear
    password: string             // solo al crear
}

const proveedorVacio: FormularioProveedor = {
    nombre: "",
    email: "",
    telefono: "",
    descripcion: "",
    nombreResponsable: "",
    apellido: "",
    password: "",
}

// Reglas de los datos que se ven al crear Y al editar.
const esquemaDatos = z.object({
    nombre: z.string().trim().min(1, "Ingresa nombre del productor"),
    email: z.email("Ingresa un email válido (ej: nombre@correo.cl)"),
    // Teléfono: 9 números (un celular chileno), con o sin +56 y espacios. Igual que en el checkout.
    telefono: z.string().refine(
        (texto) => soloDigitosTelefono(texto).length === 9,
        "Ingresa un teléfono válido de 9 dígitos",
    ),
    descripcion: z.string().trim().min(1, "Ingresa la historia del productor"),
})

// Reglas de la cuenta del productor: solo se revisan al CREAR.
const esquemaCuenta = z.object({
    nombreResponsable: z.string().trim().min(1, "Ingresa el nombre del responsable"),
    apellido: z.string().trim().min(1, "Ingresa el apellido del responsable"),
    password: z.string()
        .min(LARGO_MINIMO_CONTRASENA, "La contraseña debe tener al menos " + LARGO_MINIMO_CONTRASENA + " caracteres")
        .max(LARGO_MAXIMO_CONTRASENA, "La contraseña puede tener como máximo " + LARGO_MAXIMO_CONTRASENA + " caracteres"),
})

// Un mensaje por campo. El "?" significa que el campo puede no tener error.
type ErroresProveedor = {
    nombre?: string
    email?: string
    telefono?: string
    descripcion?: string
    nombreResponsable?: string
    apellido?: string
    password?: string
}

// Revisa el formulario y devuelve los errores encontrados ({} = todo bien).
// esNuevo = true revisa también la cuenta (responsable y contraseña).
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
    }
    return errores
}

export type { FormularioProveedor, ErroresProveedor }
export { proveedorVacio, validarProveedor }
