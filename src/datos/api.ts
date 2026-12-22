// RESUMEN: todo lo que necesitamos para hablar con la API del backend (la que se ve en Swagger):
// las direcciones (URL), la forma de los datos (tipos, incluido el stock), la función iniciarSesion
// y las de "Mis datos" (pedirMiPerfil y actualizarMiPerfil). También los pedidos y el ranking de ventas
// para el Resumen del panel de administración, y guardarStock y crearConFotos para los formularios del panel.
// También la forma de una página de productos (ProductosPaginadosApi) que usa el catálogo.
// Además: recuperar contraseña (/recuperaciones-contrasena) y campoRepetido, que lee si un 409 es por el email o el RUT.
// Y subirMiFoto, que cambia la foto de perfil de quien inició sesión (POST /usuarios/me/imagen).
// Vive en un solo archivo para no copiar lo mismo en cada página.
// Si el servidor cambia de dirección, basta con cambiar URL_BASE: las demás se arman desde ella.

import type { Usuario } from "./usuario"

// Dirección base de la API (sin "/api": esa es solo la página de Swagger). Las fotos vienen con ruta relativa ("/uploads/...")
// y hay que pegarle esto adelante para que el navegador las encuentre.
const URL_BASE = "https://13-184-190-150.sslip.io"

// Direcciones de la API. Sin filtros = traen TODOS.
const URL_PRODUCTOS = URL_BASE + "/productos"
const URL_PROVEEDORES = URL_BASE + "/proveedores"

// Forma de cada imagen de un producto (copiada de Swagger).
type ImagenApi = {
    id: number
    ruta: string           // ej: "/uploads/productos/imagen1.webp"
    esPrincipal: boolean   // true = la foto que se muestra en el catálogo
}

// Forma de cada producto que devuelve la API (copiada del "Response body" de Swagger).
type ProductoApi = {
    id: number
    nombre: string
    descripcion: string
    ingredientes: string
    valorNutricional: string
    categoriaId: number
    proveedorId: number
    precio: number
    fechaVencimiento: string      // viene como texto, ej: "2027-12-31T00:00:00.000Z"
    descuento: number             // porcentaje, ej: 10 = 10%
    precioDescuento: number       // precio ya con el descuento aplicado
    imagenes: ImagenApi[]         // al crear van junto con los datos; al editar, con POST /productos/{id}/imagenes
    tipoConservacion: string      // "AMBIENTE", "REFRIGERADO" o "CONGELADO" (ver datos/conservacion.ts)
    valoracion: number            // promedio de las reseñas, de 0 a 5
    cantidadResenas: number       // cuántas reseñas tiene
    stock: number                 // unidades disponibles (0 = sin stock)
    disponible: boolean           // true = se puede comprar
    destacado: boolean            // true = sale en "Productos destacados" (antes se llamaba "favorito")
    // Datos de la ficha (Figma "4. Ficha de producto"), desde diciembre de 2026. null o [] = sin dato.
    lote: string | null                     // ej: "DP-0912"
    fechaElaboracion: string | null         // ej: "2026-09-12"
    formato: string | null                  // ej: "500 gr", "750 ml" (va al lado del nombre)
    nota: string | null                     // nota del perfil sensorial, ej: "Leche de vaca."
    perfilSensorial: AtributoSensorialApi[] // ej: [{ nombre: "Intensidad", nivel: 4, texto: "Intensa" }]
    acompanamientos: string[]               // ej: ["Vino tinto", "Membrillo"]
    // Unidades vendidas: solo viene al pedir el ranking (?orden=ventas). El "?" la hace opcional.
    unidadesVendidas?: number
}

// Una fila del "Perfil sensorial" de la ficha (Swagger: AtributoSensorialDto).
type AtributoSensorialApi = {
    nombre: string      // ej: "Intensidad"
    nivel: number       // de 1 a 5 (los puntos pintados)
    texto: string       // ej: "Intensa"
}

// Lo que devuelve GET /productos cuando le pedimos una página (con "?pagina=1&limite=9").
// Sin "pagina", la API devuelve una lista simple de ProductoApi.
type ProductosPaginadosApi = {
    productos: ProductoApi[]      // solo los de esa página
    total: number                 // cuántos productos cumplen los filtros (contando todas las páginas)
    pagina: number                // la página que mandó, desde 1
    limite: number                // cuántos productos por página
    totalPaginas: number          // cuántas páginas hay en total
}

// Forma de cada proveedor (productor) que devuelve la API (copiada de Swagger).
type ProveedorApi = {
    id: number
    nombre: string
    descripcion: string
    email: string
    telefono: string
    origen: string | null         // ej: "Valle del Maipo" (null = no lo tiene)
    comuna: string | null         // ej: "Paine"
    region: string | null         // ej: "Región Metropolitana"
    imagenes: ImagenApi[]         // al crear van junto con los datos; al editar, con POST /proveedores/{id}/imagenes
}

// Dirección de la API de categorías (sirve para pedir la lista y para crear una nueva).
const URL_CATEGORIAS = URL_BASE + "/categorias"

// Forma de cada categoría que devuelve la API (copiada de Swagger).
type CategoriaApi = {
    id: number
    nombre: string
    descripcion: string | null    // texto opcional (null = sin descripción)
    imagen: string | null         // ruta relativa de la foto (ej: "/uploads/categorias/..."); null = sin foto
}

// El stock va dentro de cada producto: URL_PRODUCTOS + "/" + id + "/stock". Ej: ".../productos/2/stock"
// (backend cambió la ruta en dic 2026; la antigua /stock/{id} se va a borrar).
function urlStock(productoId: number) {
    return URL_PRODUCTOS + "/" + productoId + "/stock"
}

// Forma del stock de un producto que devuelve la API (copiada de Swagger).
type StockApi = {
    id: number
    productoId: number
    cantidad: number       // unidades disponibles (0 = sin stock)
    stockMinimo: number
}

// Pedidos y ranking de ventas. Los usa el Resumen del panel de administración.
// GET /pedidos está protegida (dic 2026): se pide con el token del ADMIN.
const URL_PEDIDOS = URL_BASE + "/pedidos"
// Los más vendidos: es la misma lista de productos ordenada por ventas. Se usa con "&limite=5".
// OJO: con "limite" la respuesta viene paginada: { productos: [...], total, pagina, ... }.
const URL_MAS_VENDIDOS = URL_PRODUCTOS + "?orden=ventas"

// Cada producto dentro de un pedido de la API (copiado de Swagger).
type PedidoItemApi = {
    productoId: number
    productoNombre: string
    precioUnitario: number
    cantidad: number
    subtotal: number
}

// Forma de cada pedido que devuelve GET /pedidos (copiada de Swagger).
type PedidoApi = {
    id: number
    usuarioId: number
    items: PedidoItemApi[]
    totalItems: number
    totalPrice: number
    estado: string          // "PENDIENTE", "CONFIRMADO", "EN_PREPARACION", "EN_DESPACHO", "ENTREGADO" o "CANCELADO"
    fechaCreacion: string   // ej: "2026-08-28T15:30:00.000Z"
}

// Direcciones para el login y para los usuarios (esta última solo la puede usar un ADMIN).
const URL_LOGIN = URL_BASE + "/autenticacion/login"
const URL_USUARIOS = URL_BASE + "/usuarios"
// Lista de roles que existen (solo la puede pedir un ADMIN).
const URL_ROLES = URL_BASE + "/roles"

// Forma de cada rol que devuelve GET /roles. Ej: { id: 2, nombre: "ADMIN" }
type RolApi = {
    id: number
    nombre: string
}

// Forma de cada usuario que devuelve la API (copiada de Swagger).
type UsuarioApi = {
    id: number
    nombre: string
    apellido: string
    email: string
    telefono: string | null
    rut?: string           // ej: "12345678-5" (las cuentas creadas antes del cambio de la API pueden no tenerlo)
    fechaNacimiento?: string   // ej: "1995-04-18"
    rol: string            // "CLIENTE", "ADMIN" o "PROVEEDOR"
    imagen?: string | null      // foto de perfil (ruta relativa, ej: "/uploads/..."); null = sin foto
    proveedorId?: number | null // solo cuentas PROVEEDOR: el productor al que pertenece (null = ninguno)
}

// Devuelve la dirección completa de la foto principal ("" si no tiene fotos).
// Sirve para productos Y productores: los dos traen una lista "imagenes".
// "ProductoApi | ProveedorApi" = recibe uno u otro (igual que "Usuario | null").
function fotoPrincipal(item: ProductoApi | ProveedorApi) {
    // "find" busca la primera imagen marcada como principal.
    const principal = item.imagenes.find((imagen) => imagen.esPrincipal)
    if (principal) {
        return URL_BASE + principal.ruta
    }
    // Si ninguna es principal, usamos la primera que haya.
    if (item.imagenes.length > 0) {
        return URL_BASE + item.imagenes[0].ruta
    }
    return ""
}

// Ubicación de un productor para mostrar. Ej: "Paine, Región Metropolitana" (Figma "Card productor").
// Si le falta la comuna o la región, muestra solo la que tiene. Si no tiene ninguna, devuelve "".
function ubicacionProductor(productor: ProveedorApi) {
    const partes: string[] = []
    if (productor.comuna) {
        partes.push(productor.comuna)
    }
    if (productor.region) {
        partes.push(productor.region)
    }
    return partes.join(", ")   // ["Paine", "Región Metropolitana"] → "Paine, Región Metropolitana"
}

// ===== FOTOS DE PRODUCTOS Y PRODUCTORES =====
// Las usan los formularios del panel (productos y productores).
// Usan FormData, la forma del navegador de enviar archivos (no está en los PDFs del curso).
// "url" dice a quién va la foto: URL_PRODUCTOS o URL_PROVEEDORES (las dos APIs funcionan igual).

// Sube una foto a un producto o productor y la deja como principal. Devuelve la imagen nueva.
async function subirImagen(url: string, id: number, foto: File, token: string) {
    // FormData es como una "caja" para enviar archivos (JSON no puede llevar fotos).
    // "archivo" es el nombre que pide la API (ver Swagger).
    const datos = new FormData()
    datos.append("archivo", foto)

    // 1) Subimos la foto.
    // OJO: aquí NO ponemos "Content-Type": el navegador lo pone solo al ver un FormData.
    const respuesta = await fetch(url + "/" + id + "/imagenes", {
        method: "POST",
        headers: { "Authorization": "Bearer " + token },
        body: datos,
    })
    if (respuesta.status === 401) {
        throw new Error("Tu sesión expiró (dura 15 minutos). Cierra sesión y vuelve a ingresar.")
    }
    if (respuesta.status === 400) {
        throw new Error("La foto no es válida o es demasiado grande")
    }
    if (!respuesta.ok) {
        throw new Error("Error " + respuesta.status + " al subir la foto")
    }
    const imagen: ImagenApi = await respuesta.json()   // { id, ruta, esPrincipal }

    // 2) Si la API no la dejó como principal, se lo pedimos.
    if (!imagen.esPrincipal) {
        const respuestaPrincipal = await fetch(
            url + "/" + id + "/imagenes/" + imagen.id + "/principal",
            { method: "PATCH", headers: { "Authorization": "Bearer " + token } }
        )
        if (!respuestaPrincipal.ok) {
            throw new Error("Error " + respuestaPrincipal.status + " al marcar la foto principal")
        }
    }
    // Copiamos la imagen marcándola como principal (así queda igual que en la API).
    const nueva: ImagenApi = { ...imagen, esPrincipal: true }
    return nueva
}

// Cambia la foto de un producto o productor: sube la nueva y DESPUÉS borra las anteriores.
// En ese orden: si la subida falla, se queda con su foto de antes (no queda sin foto).
// Devuelve la imagen nueva y un texto de aviso ("" si todo salió bien).
async function reemplazarImagen(url: string, item: ProductoApi | ProveedorApi, foto: File, token: string) {
    const nueva = await subirImagen(url, item.id, foto, token)

    // Borramos una por una las fotos que tenía antes.
    let aviso = ""
    for (const anterior of item.imagenes) {
        const respuesta = await fetch(url + "/" + item.id + "/imagenes/" + anterior.id, {
            method: "DELETE",
            headers: { "Authorization": "Bearer " + token },
        })
        // Si no se pudo borrar una antigua, no es grave: la nueva ya es la principal. Solo avisamos.
        if (!respuesta.ok) {
            aviso = " (no se pudo borrar una foto anterior, error " + respuesta.status + ")"
        }
    }
    return { nueva: nueva, aviso: aviso }
}

// Crea un producto o productor mandando los datos Y la foto en una sola petición (POST con FormData).
// Así lo pide la API desde dic 2026 ("multipart/form-data"). "url" = URL_PRODUCTOS o URL_PROVEEDORES.
// "datos" son textos: FormData solo lleva textos y archivos (los números van como "5990" y la API los convierte).
// Devuelve la respuesta tal cual, para que cada formulario revise sus errores (401, 409...).
// Record<string, string> = un objeto con nombres de texto y valores de texto. Ej: { nombre: "Miel", precio: "5990" }
async function crearConFotos(url: string, datos: Record<string, string>, foto: File | null, token: string) {
    const caja = new FormData()
    // Object.keys da la lista de nombres: ["nombre", "precio", ...]. Agregamos cada uno a la caja.
    for (const campo of Object.keys(datos)) {
        caja.append(campo, datos[campo])
    }
    // "imagenes" es el nombre que pide la API (hasta 5 fotos; nosotros mandamos 1, que queda como principal).
    if (foto) {
        caja.append("imagenes", foto)
    }
    // OJO: aquí NO ponemos "Content-Type": el navegador lo pone solo al ver un FormData.
    const respuesta = await fetchConLimite(url, {
        method: "POST",
        headers: { "Authorization": "Bearer " + token },
        body: caja,
    })
    return respuesta
}

// ===== STOCK DE UN PRODUCTO =====
// Lo usa el formulario "Editar producto" del panel.
// PATCH /productos/{id}/stock cambia la cantidad (y si el producto aún no tenía stock, la API lo crea).
async function guardarStock(productoId: number, cantidad: number, token: string) {
    const respuesta = await fetchConLimite(urlStock(productoId), {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
        body: JSON.stringify({ cantidad: cantidad }),
    })
    if (!respuesta.ok) {
        throw new Error(await leerMensajeError(respuesta))
    }
}

// Direcciones para crear una cuenta y para pedir "mis datos" (de quien inició sesión).
const URL_REGISTRO = URL_BASE + "/registro"
const URL_MI_PERFIL = URL_BASE + "/usuarios/me"
// Dirección de "Recuperar contraseña" (backend la cambió en diciembre de 2026). Se usa dos veces:
// con POST manda un código al correo (dura 15 minutos) y con PATCH cambia la contraseña con ese código.
const URL_RECUPERAR_PASSWORD = URL_BASE + "/recuperaciones-contrasena"

// Cuánto esperamos a la API antes de rendirnos: 30000 milisegundos = 30 segundos.
const TIEMPO_MAXIMO = 30000

// Igual que fetch, pero con dos mejoras:
// 1) Si la API no contesta en TIEMPO_MAXIMO, se rinde (un fetch normal puede esperar para siempre
//    y el botón quedaría pegado en "Creando cuenta...").
// 2) Si no hay conexión, lanza un error con un texto que el usuario entiende.
// "opciones" es lo mismo que le pasarías a fetch (method, headers, body...).
async function fetchConLimite(url: string, opciones: RequestInit = {}) {
    try {
        // AbortSignal.timeout corta la espera cuando se cumple el tiempo.
        // "...opciones" copia todo lo que nos pasaron y le agregamos "signal".
        return await fetch(url, { ...opciones, signal: AbortSignal.timeout(TIEMPO_MAXIMO) })
    } catch (error) {
        // "TimeoutError" = se cumplió el tiempo sin respuesta.
        if (error instanceof DOMException && error.name === "TimeoutError") {
            // { cause: error } guarda el error original adentro (sirve para investigar en la consola).
            throw new Error("El servidor no respondió a tiempo. Intenta de nuevo en unos minutos.", { cause: error })
        }
        // Cualquier otro fallo de fetch = no hubo conexión (sin internet, servidor apagado, etc.).
        throw new Error("No pudimos conectarnos con el servidor. Revisa tu conexión.", { cause: error })
    }
}

// La API de NestJS manda el detalle del error en "message": a veces es un texto
// y a veces una lista de textos (uno por cada campo malo). Lo dejamos siempre como un solo texto.
async function leerMensajeError(respuesta: Response) {
    try {
        const datos = await respuesta.json()
        if (Array.isArray(datos.message)) {
            return datos.message.join(". ")      // ["a", "b"] → "a. b"
        }
        if (datos.message) {
            return String(datos.message)
        }
    } catch {
        // La respuesta no era JSON: no hay detalle que leer.
    }
    return "Error " + respuesta.status
}

// Cuando la API responde 409 (email o RUT repetido), dice cuál de los dos en el campo "campo":
// { "statusCode": 409, "campo": "rut", "message": "..." }. Devuelve "rut" o "email".
// Por si una respuesta antigua no trae "campo", también revisamos si el mensaje habla del RUT.
async function campoRepetido(respuesta: Response) {
    try {
        const datos = await respuesta.json()
        if (datos.campo === "rut" || datos.campo === "email") {
            return datos.campo
        }
        if (String(datos.message).toLowerCase().includes("rut")) {
            return "rut"
        }
    } catch {
        // La respuesta no era JSON: suponemos que es el email.
    }
    return "email"
}

// Texto del Figma (8.2) cuando el email o la contraseña están mal.
// Lo exportamos para que el formulario sepa que es ESTE error y marque los dos campos en rojo.
const MENSAJE_CREDENCIALES = "El email o la contraseña no coinciden. Inténtalo de nuevo o recupera tu contraseña."

// Inicia sesión y trae los datos de quien ingresó.
// La usan "Iniciar sesión" y "Crear cuenta" (después de registrarse, entra solo).
// Si algo falla, lanza un error (throw) que el formulario muestra en pantalla.
async function iniciarSesion(email: string, password: string) {
    // 1) Pedimos el token con email y contraseña.
    const respuestaLogin = await fetchConLimite(URL_LOGIN, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email, password: password }),
    })
    if (respuestaLogin.status === 401) {
        // Texto del Figma: no decimos cuál de los dos está mal (así nadie adivina qué emails existen).
        throw new Error(MENSAJE_CREDENCIALES)
    }
    if (!respuestaLogin.ok) {
        throw new Error("La solicitud no fue exitosa")
    }
    const datosLogin = await respuestaLogin.json()
    const token = datosLogin.access_token      // así lo entrega la API

    // 2) Con el token pedimos "mis datos": nombre, apellido, email y rol.
    const respuestaPerfil = await fetchConLimite(URL_MI_PERFIL, {
        headers: { "Authorization": "Bearer " + token },   // mostramos la "pulsera"
    })
    if (!respuestaPerfil.ok) {
        throw new Error("No pudimos obtener tus datos")
    }
    const perfil = await respuestaPerfil.json()

    // 3) Armamos el usuario con los datos de la API y el token.
    const usuario: Usuario = {
        nombre: perfil.nombre,
        apellido: perfil.apellido,
        email: perfil.email,
        rol: perfil.rol,
        token: token,
    }
    return usuario
}

// ===== MIS DATOS (Mi cuenta → Mis datos) =====

// Texto que mostramos cuando la API responde 401: el token ("pulsera") ya venció (dura 15 minutos).
// Lo exportamos para que la página sepa que es ESTE error y ofrezca volver a iniciar sesión.
const MENSAJE_SESION_EXPIRADA = "Tu sesión expiró. Vuelve a iniciar sesión para ver tus datos."

// Pide "mis datos" (nombre, apellido, email, teléfono y rol) de quien inició sesión.
async function pedirMiPerfil(token: string) {
    const respuesta = await fetchConLimite(URL_MI_PERFIL, {
        headers: { "Authorization": "Bearer " + token },
    })
    if (respuesta.status === 401) {
        throw new Error(MENSAJE_SESION_EXPIRADA)
    }
    if (!respuesta.ok) {
        throw new Error(await leerMensajeError(respuesta))
    }
    const perfil: UsuarioApi = await respuesta.json()
    return perfil
}

// Lo que se puede cambiar de "mis datos" (Swagger: UpdateMiPerfilDto).
// Todos llevan "?" porque mandamos solo lo que cambia: los datos O la contraseña.
// Para cambiar la contraseña la API pide también la actual (passwordActual), desde dic 2026.
type CambiosMiPerfil = {
    nombre?: string
    apellido?: string
    telefono?: string
    password?: string
    passwordActual?: string
}

// Texto cuando la contraseña actual no es la correcta.
const MENSAJE_CONTRASENA_ACTUAL = "La contraseña actual no es correcta."


// Guarda los cambios de "mis datos" con PATCH (cambia solo lo que mandamos).
// Devuelve el perfil ya actualizado.
async function actualizarMiPerfil(token: string, cambios: CambiosMiPerfil) {
    const respuesta = await fetchConLimite(URL_MI_PERFIL, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
        body: JSON.stringify(cambios),
    })
    // Al cambiar la contraseña, un 400 o 401 puede ser porque la actual está mala.
    // Lo sabemos si el mensaje de la API habla de la contraseña (toLowerCase pasa todo a minúsculas).
    if (cambios.passwordActual && (respuesta.status === 400 || respuesta.status === 401)) {
        const mensaje = await leerMensajeError(respuesta)
        const textoMinusculas = mensaje.toLowerCase()
        if (textoMinusculas.includes("actual") || textoMinusculas.includes("contraseña") || textoMinusculas.includes("password")) {
            throw new Error(MENSAJE_CONTRASENA_ACTUAL)
        }
        if (respuesta.status === 401) {
            throw new Error(MENSAJE_SESION_EXPIRADA)
        }
        throw new Error(mensaje)
    }
    if (respuesta.status === 401) {
        throw new Error(MENSAJE_SESION_EXPIRADA)
    }
    if (!respuesta.ok) {
        throw new Error(await leerMensajeError(respuesta))
    }
    const perfil: UsuarioApi = await respuesta.json()
    return perfil
}

// Pide a la API que mande un correo con el código para crear una contraseña nueva.
// La API responde 202 ("recibido") a cualquier email bien escrito, exista o no la cuenta:
// así nadie puede averiguar qué emails están registrados.
// Si algo falla, lanza un error (throw) con un texto que el formulario muestra.
async function pedirRecuperacionPassword(email: string) {
    const respuesta = await fetchConLimite(URL_RECUPERAR_PASSWORD, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email }),
    })
    // 400 = el email no es válido. 403 = la API tiene apagado el envío de correos.
    if (respuesta.status === 400) {
        throw new Error("Ingresa un email válido (ej: nombre@correo.cl).")
    }
    if (respuesta.status === 403) {
        throw new Error("Por ahora no podemos enviar correos. Intenta de nuevo más tarde.")
    }
    if (!respuesta.ok) {
        throw new Error(await leerMensajeError(respuesta))
    }
}

// Texto cuando el código de recuperación está mal escrito o ya pasaron sus 15 minutos.
const MENSAJE_CODIGO_INVALIDO = "El código no es válido o ya venció (dura 15 minutos). Pide uno nuevo."

// Cambia la contraseña con el código que llegó al correo (POST /recuperacion-password/confirmar).
async function confirmarRecuperacionPassword(codigo: string, nuevaPassword: string) {
    // Misma dirección que al pedir el código, pero con PATCH ("cambiar algo que ya existe").
    const respuesta = await fetchConLimite(URL_RECUPERAR_PASSWORD, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        // trim() quita espacios de más al principio y al final (pasa mucho al copiar y pegar).
        body: JSON.stringify({ token: codigo.trim(), nuevaPassword: nuevaPassword }),
    })
    // 400 = algo no sirvió. Casi siempre es el código: si el mensaje no habla de la contraseña, es eso.
    if (respuesta.status === 400) {
        const mensaje = await leerMensajeError(respuesta)
        const textoMinusculas = mensaje.toLowerCase()
        if (textoMinusculas.includes("nuevapassword") || textoMinusculas.includes("contraseña")) {
            throw new Error(mensaje)
        }
        throw new Error(MENSAJE_CODIGO_INVALIDO)
    }
    if (!respuesta.ok) {
        throw new Error(await leerMensajeError(respuesta))
    }
}

export type {ProductoApi, AtributoSensorialApi, ProductosPaginadosApi, ImagenApi, ProveedorApi, CategoriaApi, StockApi, UsuarioApi, RolApi, CambiosMiPerfil, PedidoApi, PedidoItemApi}
// ===== FOTO DE PERFIL (Mi cuenta → Mis datos) =====

// Sube la foto de perfil de quien inició sesión (POST /usuarios/me/imagen).
// La API pide el archivo en el campo "imagen" (JPG, PNG o WEBP de hasta 1 MB)
// y devuelve el usuario ya actualizado (con "imagen" = la ruta de la foto nueva).
async function subirMiFoto(token: string, foto: File) {
    // FormData: la "caja" para enviar archivos. Sin "Content-Type": el navegador lo pone solo.
    const datos = new FormData()
    datos.append("imagen", foto)
    const respuesta = await fetchConLimite(URL_MI_PERFIL + "/imagen", {
        method: "POST",
        headers: { "Authorization": "Bearer " + token },
        body: datos,
    })
    if (respuesta.status === 401) {
        throw new Error(MENSAJE_SESION_EXPIRADA)
    }
    // 413 = el archivo pesa demasiado.
    if (respuesta.status === 413) {
        throw new Error("La foto pesa más de 1 MB. Elige una más liviana.")
    }
    if (!respuesta.ok) {
        throw new Error(await leerMensajeError(respuesta))
    }
    const perfil: UsuarioApi = await respuesta.json()
    return perfil
}

export {URL_BASE, URL_PRODUCTOS, URL_PROVEEDORES, URL_CATEGORIAS, URL_PEDIDOS, URL_MAS_VENDIDOS, URL_LOGIN, URL_USUARIOS, URL_ROLES, URL_REGISTRO, iniciarSesion, MENSAJE_CREDENCIALES, MENSAJE_SESION_EXPIRADA, MENSAJE_CONTRASENA_ACTUAL, pedirMiPerfil, actualizarMiPerfil, subirMiFoto, pedirRecuperacionPassword, confirmarRecuperacionPassword, MENSAJE_CODIGO_INVALIDO, fetchConLimite, leerMensajeError, campoRepetido, fotoPrincipal, ubicacionProductor, subirImagen, reemplazarImagen, guardarStock, crearConFotos}
