// RESUMEN: los tipos de conservación de los productos (Swagger: tipoConservacion).
// Desde diciembre de 2026 la API los manda en mayúsculas ("AMBIENTE", "REFRIGERADO", "CONGELADO").
// Aquí está la lista que se manda a la API y dos funciones para usarlos en pantalla:
// - nombreConservacion: "REFRIGERADO" → "Refrigerado" (lo que lee la persona).
// - esConservacionFria: si el producto necesita frío (lleva el copo de nieve y va refrigerado).
// Las dos aceptan también el formato antiguo ("Refrigerado"), porque los carritos y pedidos
// guardados en el navegador antes del cambio todavía lo tienen.

// Los 3 valores que acepta la API, tal como hay que mandarlos (filtros del catálogo y panel).
const CONSERVACIONES = ["AMBIENTE", "REFRIGERADO", "CONGELADO"]

// Pasa el valor de la API a un texto para la pantalla: primera letra mayúscula y el resto minúscula.
// Ej: "REFRIGERADO" → "Refrigerado". Si viene vacío, devuelve "".
function nombreConservacion(valor: string) {
    if (valor === "") {
        return ""
    }
    // charAt(0) = la primera letra; slice(1) = todo lo que viene después.
    return valor.charAt(0).toUpperCase() + valor.slice(1).toLowerCase()
}

// true si el producto es refrigerado o congelado.
// toUpperCase() deja el valor en mayúsculas, así "Refrigerado" (antiguo) y "REFRIGERADO" (nuevo) dan lo mismo.
function esConservacionFria(valor: string) {
    const mayusculas = valor.toUpperCase()
    return mayusculas === "REFRIGERADO" || mayusculas === "CONGELADO"
}

export { CONSERVACIONES, nombreConservacion, esConservacionFria }
