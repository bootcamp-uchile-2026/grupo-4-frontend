// RESUMEN: todo lo que necesitamos para hablar con la API del backend (la que se ve en Swagger):
// las direcciones (URL), la forma de los datos (tipos) y la función iniciarSesion.
// Vive en un solo archivo para no copiar lo mismo en cada página.

import type { Usuario } from "./usuario"

// Dirección base de la API. Las fotos vienen con ruta relativa ("/uploads/...")
// y hay que pegarle esto adelante para que el navegador las encuentre.
const URL_BASE = "http://13.184.190.150:3000"

// Direcciones de la API. Sin filtros = traen TODOS.
const URL_PRODUCTOS = "http://13.184.190.150:3000/productos"
const URL_PROVEEDORES = "http://13.184.190.150:3000/proveedores"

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
    imagenes: ImagenApi[]         // las fotos se suben aparte, con POST /productos/{id}/imagenes
    tipoConservacion: string      // "Ambiente", "Refrigerado" o "Congelado"
    valoracion: number
    favorito: boolean
}

// Forma de cada proveedor (productor) que devuelve la API (copiada de Swagger).
type ProveedorApi = {
    id: number
    nombre: string
    descripcion: string
    email: string
    telefono: string
    imagenes: ImagenApi[]         // fotos del productor (se suben con POST /proveedores/{id}/imagenes)
}

// Dirección de la API de categorías (sirve para pedir la lista y para crear una nueva).
const URL_CATEGORIAS = "http://13.184.190.150:3000/categorias"

// Forma de cada categoría que devuelve la API (copiada de Swagger).
type CategoriaApi = {
    id: number
    nombre: string
}

// Direcciones para el login y para los usuarios (esta última solo la puede usar un ADMIN).
const URL_LOGIN = "http://13.184.190.150:3000/autenticacion/login"
const URL_USUARIOS = "http://13.184.190.150:3000/usuarios"
// Lista de roles que existen (solo la puede pedir un ADMIN).
const URL_ROLES = "http://13.184.190.150:3000/roles"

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
    rol: string            // "CLIENTE", "ADMIN" o "PROVEEDOR"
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

// Direcciones para crear una cuenta y para pedir "mis datos" (de quien inició sesión).
const URL_REGISTRO = "http://13.184.190.150:3000/registro"
const URL_MI_PERFIL = "http://13.184.190.150:3000/usuarios/me"
// Dirección para pedir el link de "Recuperar contraseña" (la API lo manda por correo).
const URL_RECUPERAR_PASSWORD = "http://13.184.190.150:3000/recuperacion-password"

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
        throw new Error("El email o la contraseña no coinciden. Revisa e intenta de nuevo.")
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

// Pide a la API que mande un correo con el link para crear una contraseña nueva.
// Si algo falla, lanza un error (throw) con un texto que el formulario muestra.
async function pedirRecuperacionPassword(email: string) {
    const respuesta = await fetchConLimite(URL_RECUPERAR_PASSWORD, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email }),
    })
    // 404 = "no encontrado": no hay ninguna cuenta con ese email.
    if (respuesta.status === 404) {
        throw new Error("No encontramos una cuenta con ese email.")
    }
    if (!respuesta.ok) {
        throw new Error(await leerMensajeError(respuesta))
    }
}

export type {ProductoApi, ImagenApi, ProveedorApi, CategoriaApi, UsuarioApi, RolApi}
export {URL_PRODUCTOS, URL_PROVEEDORES, URL_CATEGORIAS, URL_LOGIN, URL_USUARIOS, URL_ROLES, URL_REGISTRO, iniciarSesion, pedirRecuperacionPassword, fetchConLimite, leerMensajeError, fotoPrincipal, subirImagen, reemplazarImagen}
