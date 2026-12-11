// RESUMEN: lo que comparten las páginas del panel que muestran usuarios (Resumen A1 y Usuarios A5):
// - Los 3 roles, con su nombre para mostrar ("ADMIN" → "Administrador") y el color de su etiqueta.
// - Las reglas para revisar el formulario "Nuevo usuario" / "Editar usuario" (Figma A5.1, A5.2 y A5.1b).
// Al CREAR, la API pide además teléfono y contraseña (el Figma no los tiene).
import { z } from "zod"  // Zod: librería para revisar (validar) que los datos tengan el formato correcto
import { soloDigitosTelefono } from "./checkout"

// ---------- Roles ----------

// Los 3 roles que acepta la API (Swagger: enum de "rol"), en el orden del filtro del Figma.
const ROLES = [
    { valor: "ADMIN", texto: "Administrador" },
    { valor: "CLIENTE", texto: "Cliente" },
    { valor: "PROVEEDOR", texto: "Productor" },
]

// Nombre del rol para mostrar. Ej: "ADMIN" → "Administrador"
function textoRol(rol: string) {
    for (const opcion of ROLES) {
        if (opcion.valor === rol) {
            return opcion.texto
        }
    }
    return rol   // un rol que no conocemos: lo mostramos tal cual
}

// Clases de la etiqueta del rol (la forma y el punto vienen de .badge-estado en cuenta.css):
// azul = Administrador, verde = Productor, crema = Cliente (colores del Figma).
function claseRol(rol: string) {
    if (rol === "ADMIN") {
        return "badge-estado badge-admin"
    }
    if (rol === "PROVEEDOR") {
        return "badge-estado badge-activa"
    }
    return "badge-estado badge-preparacion"
}

// ---------- Formulario ----------

const LARGO_MINIMO_CONTRASENA = 8
const LARGO_MAXIMO_CONTRASENA = 72

// Lo que se escribe en el formulario (todo es texto, así llega desde los <input> y <select>).
type FormularioUsuario = {
    nombre: string
    apellido: string
    email: string
    rol: string          // "" = todavía no elige
    telefono: string     // solo al crear
    password: string     // solo al crear
}

const usuarioVacio: FormularioUsuario = {
    nombre: "",
    apellido: "",
    email: "",
    rol: "",
    telefono: "",
    password: "",
}

// Reglas de los datos que se ven al crear Y al editar (mensajes del Figma A5.1b).
const esquemaDatos = z.object({
    nombre: z.string().trim().min(1, "Ingresa nombre"),
    apellido: z.string().trim().min(1, "Ingresa apellido"),
    email: z.email("Ingresa un email válido (ej: nombre@correo.cl)"),
    rol: z.string().min(1, "Selecciona un rol"),
})

// Reglas que solo se revisan al CREAR.
const esquemaCuenta = z.object({
    telefono: z.string().refine(
        (texto) => soloDigitosTelefono(texto).length === 9,
        "Ingresa un teléfono válido de 9 dígitos",
    ),
    password: z.string()
        .min(LARGO_MINIMO_CONTRASENA, "La contraseña debe tener al menos " + LARGO_MINIMO_CONTRASENA + " caracteres")
        .max(LARGO_MAXIMO_CONTRASENA, "La contraseña puede tener como máximo " + LARGO_MAXIMO_CONTRASENA + " caracteres"),
})

type ErroresUsuario = {
    nombre?: string
    apellido?: string
    email?: string
    rol?: string
    telefono?: string
    password?: string
}

// Revisa el formulario y devuelve los errores encontrados ({} = todo bien).
// esNuevo = true revisa también teléfono y contraseña.
function validarUsuario(formulario: FormularioUsuario, esNuevo: boolean): ErroresUsuario {
    const errores: ErroresUsuario = {}

    // Junta los problemas de un safeParse en "errores" (solo el primero de cada campo).
    function anotar(issues: z.core.$ZodIssue[]) {
        for (const problema of issues) {
            const campo = problema.path[0] as keyof ErroresUsuario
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

export type { FormularioUsuario, ErroresUsuario }
export { ROLES, textoRol, claseRol, usuarioVacio, validarUsuario }
