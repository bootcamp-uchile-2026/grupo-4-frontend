// RESUMEN: reglas para revisar el formulario "Nuevo producto" / "Editar producto" del panel
// de administración (Figma A2.1, A2.2 y A2.1b "Error de validación").
// Los mensajes de error son los del Figma. Los campos que el Figma no tiene (Ingredientes y
// que la Descripción sea obligatoria) los pide la API, por eso también se revisan aquí.
// "Destacar en la tienda" tampoco está en el Figma: sirve para elegir qué productos salen en el Home.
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
    tipoConservacion: string   // "" = todavía no elige; si no: "Ambiente", "Refrigerado" o "Congelado"
    ingredientes: string
    descripcion: string
    destacado: boolean         // true = sale en "Productos destacados" del Home
}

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
    descripcion: "",
    destacado: false,
}

// Las 3 conservaciones que acepta la API (Swagger: tipoConservacion).
const CONSERVACIONES = ["Ambiente", "Refrigerado", "Congelado"]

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
    descripcion: z.string().trim().min(1, "Ingresa una descripción"),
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
    descripcion?: string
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
    return errores
}

export type { FormularioProducto, ErroresProducto }
export { productoVacio, CONSERVACIONES, validarProducto }
