// RESUMEN: lo que comparten las páginas del panel que muestran usuarios (Resumen A1 y Usuarios A5):
// - Los 3 roles, con su nombre para mostrar ("ADMIN" → "Administrador") y el color de su etiqueta.
// - Las reglas para revisar el formulario "Nuevo usuario" / "Editar usuario" (Figma A5.1, A5.2 y A5.1b).
// Al CREAR, la API pide además teléfono, RUT, fecha de nacimiento y contraseña (el Figma no los tiene).
// Al EDITAR, la contraseña es opcional: vacía = no se cambia; escrita = se revisa su largo.
import { z } from "zod"  // Zod: librería para revisar (validar) que los datos tengan el formato correcto
import { telefonoValido } from "./checkout"
import { rutValido, fechaNacimientoValida } from "./registro"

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
    rut: string          // solo al crear
    dia: string          // fecha de nacimiento, solo al crear ("" = todavía no elige)
    mes: string
    anio: string
    password: string     // obligatoria al crear; al editar, "" = no se cambia
    proveedorId: string  // "Productor asociado", solo al editar una cuenta PROVEEDOR ("" = Ninguno)
}

const usuarioVacio: FormularioUsuario = {
    nombre: "",
    apellido: "",
    email: "",
    rol: "",
    telefono: "",
    rut: "",
    dia: "",
    mes: "",
    anio: "",
    password: "",
    proveedorId: "",
}

// Reglas de los datos que se ven al crear Y al editar (mensajes del Figma A5.1b).
const esquemaDatos = z.object({
    nombre: z.string().trim().min(1, "Ingresa nombre"),
    apellido: z.string().trim().min(1, "Ingresa apellido"),
    email: z.email("Ingresa un email válido (ej: nombre@correo.cl)"),
    rol: z.string().min(1, "Selecciona un rol"),
})

// Regla de la contraseña (la usan crear y editar): entre 8 y 72 caracteres, como pide la API.
const reglaContrasena = z.string()
    .min(LARGO_MINIMO_CONTRASENA, "La contraseña debe tener al menos " + LARGO_MINIMO_CONTRASENA + " caracteres")
    .max(LARGO_MAXIMO_CONTRASENA, "La contraseña puede tener como máximo " + LARGO_MAXIMO_CONTRASENA + " caracteres")

// Reglas que solo se revisan al CREAR.
const esquemaCuenta = z.object({
    telefono: z.string().refine(
        (texto) => telefonoValido(texto),
        "Ingresa un teléfono válido de 9 dígitos",
    ),
    rut: z.string().refine((texto) => rutValido(texto), "Ingresa un RUT válido"),
    password: reglaContrasena,
})

type ErroresUsuario = {
    nombre?: string
    apellido?: string
    email?: string
    rol?: string
    telefono?: string
    rut?: string
    fecha?: string
    password?: string
}

// Revisa el formulario y devuelve los errores encontrados ({} = todo bien).
// esNuevo = true revisa también teléfono, RUT, fecha de nacimiento y contraseña.
// esNuevo = false revisa la contraseña solo si escribieron una (vacía = no se cambia).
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
        // La fecha son 3 menús: la revisamos aparte (tiene que existir y ya haber pasado).
        if (!fechaNacimientoValida(formulario.dia, formulario.mes, formulario.anio)) {
            errores.fecha = "Selecciona una fecha de nacimiento válida"
        }
    } else if (formulario.password !== "") {
        const resultadoContrasena = reglaContrasena.safeParse(formulario.password)
        if (!resultadoContrasena.success) {
            errores.password = resultadoContrasena.error.issues[0].message
        }
    }
    return errores
}

export type { FormularioUsuario, ErroresUsuario }
export { ROLES, textoRol, claseRol, usuarioVacio, validarUsuario }
