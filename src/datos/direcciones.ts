// RESUMEN: las direcciones de entrega que cada cuenta guarda en "Mi cuenta → Mis datos" (Figma C6).
// La API todavía no guarda direcciones, así que viven en el navegador (localStorage, desde App).
// Todas las cuentas comparten la misma lista; cada dirección lleva el email de su dueño
// y con direccionesDe() sacamos solo las de quien inició sesión.
// Se pueden agregar, editar y eliminar, y en el checkout (paso Entrega) se eligen para no escribirlas de nuevo.
import type { DatosDireccion } from "./checkout"

// Una dirección guardada: los datos de siempre (región, comuna, calle, número, depto) + id + dueño.
type DireccionGuardada = {
    id: number        // número único para reconocerla (la hora exacta en que se creó, Date.now())
    email: string     // de qué cuenta es
    region: string
    comuna: string
    calle: string
    numero: string
    depto: string     // opcional: "" si no tiene
}

// Una dirección vacía: así empieza el formulario de "Agregar dirección".
const direccionVacia: DatosDireccion = {
    region: "",
    comuna: "",
    calle: "",
    numero: "",
    depto: "",
}

// Solo las direcciones de una cuenta. Ej: direccionesDe(todas, "ana@correo.cl")
function direccionesDe(todas: DireccionGuardada[], email: string) {
    // filter deja pasar solo las que cumplen la condición
    return todas.filter((direccion) => direccion.email === email)
}

// ¿Esta dirección guardada es igual a lo que está escrito en el formulario?
// Sirve en el checkout para saber cuál marcar como elegida.
function mismaDireccion(guardada: DireccionGuardada, datos: DatosDireccion) {
    return guardada.region === datos.region
        && guardada.comuna === datos.comuna
        && guardada.calle.trim() === datos.calle.trim()
        && guardada.numero.trim() === datos.numero.trim()
        && guardada.depto.trim() === datos.depto.trim()
}

export { direccionVacia, direccionesDe, mismaDireccion }
export type { DireccionGuardada }
