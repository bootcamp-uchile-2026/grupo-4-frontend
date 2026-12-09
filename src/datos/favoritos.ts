// RESUMEN: forma de la función "marcar favorito" que App pasa a las páginas y tarjetas.
//
// OJO: la API todavía no guarda favoritos POR USUARIO (su campo "favorito" es uno solo
// para todos). Mientras backend no lo agregue, los favoritos se guardan en el navegador
// (useEstadoGuardado en App.tsx), como una lista de ids de productos. Ej: [3, 8]

// Recibe el id del producto al que le apretaron el ♡.
// Si no hay sesión, App abre el modal "Inicia sesión para guardar tus favoritos".
type MarcarFavorito = (idProducto: number) => void

export type {MarcarFavorito}
