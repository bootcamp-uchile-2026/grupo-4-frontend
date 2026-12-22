// RESUMEN: reglas para revisar el formulario "Nuevo producto" / "Editar producto" del panel
// de administración (Figma A2.1, A2.2 y A2.1b "Error de validación").
// Los mensajes de error son los del Figma. Los campos que el Figma no tiene (Ingredientes y
// que la Descripción sea obligatoria) los pide la API, por eso también se revisan aquí.
// "Destacar en la tienda" tampoco está en el Figma: sirve para elegir qué productos salen en el Home.
// "Ficha del producto" (opcional, tampoco está en el modal del Figma): lote, fechas, perfil sensorial,
// nota y acompañamientos. Son los datos que la página del producto muestra en sus cajas.
// Los largos máximos son los de Swagger (lote 60, nota 500, atributo 80 y su texto 180).
import { z } from "zod"  // Zod: librería para revisar (validar) que los datos tengan el formato correcto

// Lo que se escribe en el formulario. Casi todo es texto porque así llega desde los <input> y <select>
// (los números se pasan a número con Number() recién al enviarlos a la API).
// "destacado" es true/false porque viene de una casilla (checkbox).
type FormularioProducto = {
    nombre: string
    proveedorId: string        // "" = todavía no elige productor
    categoriaId: string        // "" = todavía no elige categoría
    precio: string
    descuento: string
    stock: string
    tipoConservacion: string   // "" = todavía no elige; si no: "AMBIENTE", "REFRIGERADO" o "CONGELADO" (lista en datos/conservacion.ts)
    ingredientes: string
    formato: string            // "Formato o peso", opcional. Ej: "500 gr" ("" = sin formato)
    descripcion: string
    destacado: boolean         // true = sale en "Productos destacados" del Home
    // --- Ficha del producto (todo opcional) ---
    lote: string               // Ej: "DP-0912"
    fechaElaboracion: string   // "AAAA-MM-DD" (así lo entrega un <input type="date">); "" = sin fecha
    fechaVencimiento: string   // "Consumir antes de", también "AAAA-MM-DD"
    perfilSensorial: FilaPerfil[]   // una fila por atributo (Intensidad, Salinidad...)
    nota: string               // texto corto bajo el perfil sensorial
    acompanamientos: string    // separados por coma. Ej: "Vino tinto, Miel, Nueces"
}

// Una fila del perfil sensorial en el formulario. El nivel es texto porque viene de un <select>.
type FilaPerfil = {
    nombre: string             // Ej: "Intensidad"
    nivel: string              // "1" a "5"
    texto: string              // Ej: "Marcada"
}

// Fila vacía para el botón "+ Agregar atributo" (nivel 3 = al medio de la escala).
const filaPerfilVacia: FilaPerfil = { nombre: "", nivel: "3", texto: "" }

// Cómo empieza el formulario de "Nuevo producto": todo vacío y el descuento en 0.
const productoVacio: FormularioProducto = {
    nombre: "",
    proveedorId: "",
    categoriaId: "",
    precio: "",
    descuento: "0",
    stock: "",
    tipoConservacion: "",
    ingredientes: "",
    formato: "",
    descripcion: "",
    destacado: false,
    lote: "",
    fechaElaboracion: "",
    fechaVencimiento: "",
    perfilSensorial: [],
    nota: "",
    acompanamientos: "",
}

// Pasa "Vino tinto, Miel, , Nueces" a la lista ["Vino tinto", "Miel", "Nueces"]:
// split corta en cada coma, trim quita espacios y saltamos los que quedan vacíos.
function listaAcompanamientos(texto: string) {
    const lista: string[] = []
    for (const parte of texto.split(",")) {
        if (parte.trim() !== "") {
            lista.push(parte.trim())
        }
    }
    return lista
}

const esquemaProducto = z.object({
    // trim() quita los espacios de los bordes; min(1) = que no quede vacío.
    nombre: z.string().trim().min(1, "Ingresa nombre del producto"),
    proveedorId: z.string().min(1, "Selecciona un productor"),
    categoriaId: z.string().min(1, "Selecciona una categoría"),
    // refine = una regla escrita por nosotros. Number("") da 0, así que vacío también falla.
    precio: z.string().refine((texto) => Number(texto) > 0, "Ingresa un precio mayor a $0"),
    // El descuento puede quedar vacío (= 0). Si se escribe algo, va de 0 a 100.
    descuento: z.string().refine(
        (texto) => Number(texto) >= 0 && Number(texto) <= 100,
        "Ingresa un descuento entre 0 y 100",
    ),
    // El stock no puede quedar vacío, y tiene que ser un número entero desde 0.
    // Number.isInteger(5) = true, Number.isInteger(2.5) = false.
    stock: z.string().refine(
        (texto) => texto.trim() !== "" && Number(texto) >= 0 && Number.isInteger(Number(texto)),
        "Ingresa el stock",
    ),
    tipoConservacion: z.string().min(1, "Selecciona una conservación"),
    ingredientes: z.string().trim().min(1, "Ingresa los ingredientes"),
    // Opcional: puede quedar vacío, pero no más de 80 caracteres (Swagger: maxLength 80).
    formato: z.string().trim().max(80, "Usa como máximo 80 caracteres"),
    descripcion: z.string().trim().min(1, "Ingresa una descripción"),
    // --- Ficha del producto (opcional) ---
    lote: z.string().trim().max(60, "Usa como máximo 60 caracteres"),
    nota: z.string().trim().max(500, "Usa como máximo 500 caracteres"),
    // z.array revisa cada fila de la lista con las reglas de z.object.
    perfilSensorial: z.array(z.object({
        nombre: z.string().trim().min(1, "Cada atributo necesita un nombre").max(80, "El nombre de un atributo tiene máximo 80 caracteres"),
        nivel: z.string(),
        texto: z.string().trim().max(180, "El texto de un atributo tiene máximo 180 caracteres"),
    })).max(50, "Agrega como máximo 50 atributos"),
    acompanamientos: z.string().refine(
        (texto) => listaAcompanamientos(texto).length <= 50,
        "Agrega como máximo 50 acompañamientos",
    ),
})

// Un mensaje por campo. El "?" significa que el campo puede no tener error.
type ErroresProducto = {
    nombre?: string
    proveedorId?: string
    categoriaId?: string
    precio?: string
    descuento?: string
    stock?: string
    tipoConservacion?: string
    ingredientes?: string
    formato?: string
    descripcion?: string
    lote?: string
    fechaElaboracion?: string
    fechaVencimiento?: string
    perfilSensorial?: string
    nota?: string
    acompanamientos?: string
}

// Revisa el formulario y devuelve los errores encontrados ({} = todo bien).
function validarProducto(formulario: FormularioProducto): ErroresProducto {
    // safeParse NO lanza error: devuelve success = true (todo bien) o false (algo falló).
    const resultado = esquemaProducto.safeParse(formulario)
    const errores: ErroresProducto = {}
    if (!resultado.success) {
        // resultado.error.issues es la lista de problemas. path[0] = el nombre del campo malo.
        for (const problema of resultado.error.issues) {
            const campo = problema.path[0] as keyof ErroresProducto
            if (!errores[campo]) {
                errores[campo] = problema.message  // guardamos solo el primer error de cada campo
            }
        }
    }
    // Regla que Zod no revisa: si están las dos fechas, la elaboración va antes del vencimiento.
    // Las fechas "AAAA-MM-DD" se pueden comparar como texto ("2026-12-01" < "2027-02-15").
    const elaboracion = formulario.fechaElaboracion
    const vencimiento = formulario.fechaVencimiento
    if (elaboracion !== "" && vencimiento !== "" && elaboracion > vencimiento) {
        errores.fechaVencimiento = "Debe ser posterior a la fecha de elaboración"
    }
    return errores
}

export type { FormularioProducto, ErroresProducto, FilaPerfil }
export { productoVacio, validarProducto, filaPerfilVacia, listaAcompanamientos }
