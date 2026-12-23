// RESUMEN: componente principal. Guarda los datos que comparten varias páginas (carrito,
// usuario, suscripción y favoritos), dibuja el header una sola vez y define todas las rutas.
// Los favoritos viven en la API (cada cuenta tiene los suyos): se piden al iniciar sesión y se borran de la pantalla al cerrarla.
// El carrito se guarda en el navegador y, con sesión iniciada, también en la cuenta (API /carrito):
// al iniciar sesión se juntan los dos, cada cambio se copia a la API y al cerrar sesión se vacía la pantalla.
// También abre el modal "Inicia sesión para guardar tus favoritos" cuando alguien sin sesión aprieta un ♡ (en el catálogo, la ficha de producto o la página de un productor).
// Y muestra el aviso "Agregado al carrito" (Flujo 5) cada vez que se agrega un producto; se cierra solo a los 4 segundos.
// Si la cuenta rechaza un cambio del carrito (ej: 409 "no hay stock suficiente"), el aviso sale en rojo con el motivo
// y la pantalla vuelve a mostrar lo que de verdad quedó guardado en la cuenta (antes el error solo iba a la consola).
// El checkout (Flujo 7) tiene 3 rutas que comparten un borrador: /checkout (Datos), /checkout/entrega y /checkout/pago;
// al pagar se ve /checkout/confirmacion/:id. Desde dic 2026 la compra es con la API (sesión obligatoria):
// los pedidos ya no se guardan en el navegador; Mi cuenta los pide a la API (/historial-pedidos).
// "/" es la portada de bienvenida (Figma "0. home") y el Inicio de la tienda (con el carrusel) está en /tienda.
// Las direcciones de entrega viven en la API (/direcciones): se piden al iniciar sesión,
// se agregan, editan y eliminan en Mis datos, se cuentan en Mi cuenta y se eligen en el checkout.
// La suscripción también vive en la API (/usuarios/me/suscripcion): se pide al iniciar sesión y las páginas
// de suscripción y Mi suscripción la cambian con la API y le avisan a App con cambiarSuscripcion.
// El panel de administración (/admin) tiene además la página Pedidos (no está en el Figma) para cambiar su estado.
import { useEffect, useRef, useState } from "react"
import { Route, Routes } from "react-router"
import { aProductoCarrito } from "./datos/carrito"
import type { Producto } from "./datos/carrito"
import type { ProductoApi } from "./datos/api"
import { MENSAJE_SESION_EXPIRADA } from "./datos/api"
import { borradorVacio } from "./datos/suscripcion"
import type { BorradorSuscripcion, Suscripcion } from "./datos/suscripcion"
import type { Usuario } from "./datos/usuario"
import { CarritoPage } from "./pages/Carrito"
import { CheckoutPage } from "./pages/Checkout"
import { CheckoutEntrega } from "./pages/CheckoutEntrega"
import { CheckoutPago } from "./pages/CheckoutPago"
import { CheckoutConfirmacion } from "./pages/CheckoutConfirmacion"
import { borradorCheckoutVacio, completarBorrador } from "./datos/checkout"
import type { BorradorCheckout } from "./datos/checkout"
import { pedirDirecciones, crearDireccion, actualizarDireccion, eliminarDireccion as borrarDireccion } from "./datos/direcciones"
import type { DireccionGuardada, FormularioDireccionCuenta } from "./datos/direcciones"
import { CuentaPage } from "./pages/Cuenta"
import { CuentaSuscripcion } from "./pages/CuentaSuscripcion"
import { CuentaFavoritos } from "./pages/CuentaFavoritos"
import { CuentaPedidos } from "./pages/CuentaPedidos"
import { CuentaDetallePedido } from "./pages/CuentaDetallePedido"
import { CuentaMisDatos } from "./pages/CuentaMisDatos"
import { HomePage } from "./pages/Home"
import { PaginaPortada } from "./pages/Portada"
import { PaginaProducto } from "./pages/PDP"
import { PaginaProductor } from "./pages/Productor"
import { PaginaProductores } from "./pages/Productores"
import { PaginaCatalogo } from "./pages/PLP"
import { SuscripcionPage } from "./pages/Suscripcion"
import { SuscripcionPersonaliza } from "./pages/SuscripcionPersonaliza"
import { SuscripcionEntregas } from "./pages/SuscripcionEntregas"
import { SuscripcionPago } from "./pages/SuscripcionPago"
import { SuscripcionConfirmacion } from "./pages/SuscripcionConfirmacion"
import { PaginaCategorias } from "./pages/Categorias"
import { PaginaNoEncontrada } from "./pages/NoEncontrada"
import { RutaAdmin } from "./components/admin/ruta_admin"
import { AdminProductos } from "./pages/admin/AdminProductos"
import { AdminCategorias } from "./pages/admin/AdminCategorias"
import { AdminProveedores } from "./pages/admin/AdminProveedores"
import { AdminUsuarios } from "./pages/admin/AdminUsuarios"
import { AdminResumen } from "./pages/admin/AdminResumen"
import { AdminPedidos } from "./pages/admin/AdminPedidos"
import { useEstadoGuardado } from "./hooks/useEstadoGuardado"
import { pedirCarrito, sincronizarCarrito, unirCarritos } from "./datos/carrito_api"
import { pedirMiSuscripcion } from "./datos/suscripcion_api"
import { pedirFavoritos, agregarFavorito, quitarFavorito, leerFavoritosViejos, borrarFavoritosViejos } from "./datos/favoritos"
import { Encabezado } from "./components/Header/header"
import { ModalPedirSesion } from "./components/cuenta/modal_pedir_sesion"
import { ModalAcceso } from "./components/cuenta/modal_acceso"
import type { Pantalla } from "./components/cuenta/modal_acceso"
import { AvisoCarrito } from "./components/carrito/aviso_carrito"

// Cuánto dura en pantalla el aviso "Agregado al carrito" (en milisegundos: 4000 = 4 segundos).
const DURACION_AVISO = 4000

// Lo que necesita el aviso "Agregado al carrito". "id" distingue un aviso de otro (ver mostrarAviso).
type Aviso = {
  id: number
  nombre: string
  cantidad: number
  error: string     // "" = salió bien; si no, por qué la cuenta rechazó el cambio
}

// Los favoritos que trajo la API y de qué sesión son (ver favoritosCargados más abajo).
// Las direcciones que trajo la API, con el token de la sesión que las pidió (igual que los favoritos).
type DireccionesCargadas = {
  token: string
  lista: DireccionGuardada[]
  error: string     // "" = sin error
}

// La suscripción que trajo la API, con el token de la sesión que la pidió (igual que las direcciones).
type SuscripcionCargada = {
  token: string
  datos: Suscripcion | null   // null = no tiene suscripción
  error: string               // "" = sin error
}

type FavoritosCargados = {
  token: string     // token de la sesión que los pidió
  ids: number[]     // ids de los productos favoritos. Ej: [3, 8]
  error: boolean    // true = la API no respondió
}



function App() {
  // Aquí, en App, viven los datos que comparten VARIAS páginas.
  // Si vivieran dentro de una página, las demás no podrían verlos.
  //
  // Usamos useEstadoGuardado (en vez de useState) para que estos datos NO se borren
  // al recargar la página (F5). El primer texto es el nombre con que se guardan en el navegador.
  // Puedes verlos en el navegador: F12 → pestaña "Application" (o "Almacenamiento") → Local Storage.

  // El carrito: lo usan Carrito (para mostrarlo y cambiarlo), Checkout (para comprar)
  // y Home, Catálogo y Producto (para agregar con el botón "Agregar"). Empieza vacío.
  // Las claves terminan en "-api": así se ignoran los carritos y pedidos viejos guardados
  // en el navegador, que tenían productos de la lista local (con otros ids).
  const [productos, setProductos] = useEstadoGuardado<Producto[]>("sobremesa-carrito-api", [])

  // El usuario que inició sesión (con su rol y su token). null = nadie ha ingresado.
  // Lo usan Checkout, Suscripción, Mi cuenta y el panel de administración.
  // La clave cambió a "sobremesa-usuario-api": así se ignoran los usuarios viejos guardados
  // en el navegador, que no tenían token ni rol.
  const [usuario, setUsuario] = useEstadoGuardado<Usuario | null>("sobremesa-usuario-api", null)

  // La suscripción de la sesión actual (viene de la API; ver más abajo el useEffect que la pide).
  const [suscripcionCargada, setSuscripcionCargada] = useState<SuscripcionCargada>({ token: "", datos: null, error: "" })

  // El borrador de la suscripción: lo que va eligiendo en los pasos Personaliza → Entregas → Pago.
  // Vive aquí (y no en cada paso) para que los 3 pasos lo compartan y no se pierda al avanzar o volver.
  // La clave termina en "-v2": ahora las entregas son días del mes y la dirección es un id,
  // así se ignoran los borradores viejos guardados en el navegador.
  const [borrador, setBorrador] = useEstadoGuardado<BorradorSuscripcion>("sobremesa-suscripcion-borrador-v2", borradorVacio)

  // El borrador del checkout: lo que va escribiendo en los pasos Datos → Entrega → Pago.
  // Igual que el de la suscripción: vive aquí para que los pasos lo compartan y no se pierda al avanzar o volver.
  const [borradorGuardado, setBorradorCheckout] = useEstadoGuardado<BorradorCheckout>("sobremesa-checkout-borrador", borradorCheckoutVacio)
  // Un borrador guardado antes de existir el paso Entrega no trae región, comuna, etc.: completamos lo que falte.
  const borradorCheckout = completarBorrador(borradorGuardado)

  // Las direcciones de la sesión actual (vienen de la API; ver más abajo el useEffect que las pide).
  const [direccionesCargadas, setDireccionesCargadas] = useState<DireccionesCargadas>({ token: "", lista: [], error: "" })

  // Los favoritos que trajo la API, junto con el token de la sesión que los pidió.
  // Guardamos el token para saber si la lista es de la sesión ACTUAL (si cambió, todavía no llega la nueva).
  // error = true si la API no respondió (ej: la sesión expiró).
  const [favoritosCargados, setFavoritosCargados] = useState<FavoritosCargados>({ token: "", ids: [], error: false })

  // true = se ve el modal "Inicia sesión para guardar tus favoritos".
  const [modalFavorito, setModalFavorito] = useState(false)
  // Qué pantalla del modal de acceso mostrar ("ingresar" o "crear"). null = el modal está cerrado.
  const [pantallaAcceso, setPantallaAcceso] = useState<Pantalla | null>(null)
  // El producto que quiso marcar como favorito antes de iniciar sesión (0 = ninguno).
  // Cuando inicia sesión, lo agregamos solo, para que no tenga que apretar el ♡ otra vez.
  const [favoritoPendiente, setFavoritoPendiente] = useState(0)

  // El aviso "Agregado al carrito" que se ve ahora. null = no hay aviso.
  const [aviso, setAviso] = useState<Aviso | null>(null)

  // Ids de los productos que ya están en el carrito (para pintar el 🛒 relleno en las tarjetas).
  const idsEnCarrito = productos.map((producto) => producto.id)


  // El token para las páginas del panel. Si no hay sesión, texto vacío.
  // Ojo: el token dura 15 minutos. Pasado ese tiempo el panel avisa "Tu sesión expiró".
  const token = usuario ? usuario.token : ""

  // Los productos favoritos de la sesión actual: una lista de ids. Ej: [3, 8]
  // Sin sesión, o mientras llegan de la API, la lista está vacía.
  let favoritos: number[] = []
  let errorFavoritos = false
  let cargandoFavoritos = false
  if (token !== "") {
    if (favoritosCargados.token === token) {
      favoritos = favoritosCargados.ids
      errorFavoritos = favoritosCargados.error
    } else {
      cargandoFavoritos = true
    }
  }

  // Las direcciones de la sesión actual. Sin sesión, o mientras llegan de la API, la lista está vacía.
  let misDirecciones: DireccionGuardada[] = []
  let cargandoDirecciones = false
  let errorDirecciones = ""
  if (token !== "") {
    if (direccionesCargadas.token === token) {
      misDirecciones = direccionesCargadas.lista
      errorDirecciones = direccionesCargadas.error
    } else {
      cargandoDirecciones = true
    }
  }

  // La suscripción de la sesión actual. Sin sesión, null. Mientras llega de la API, cargandoSuscripcion = true.
  let suscripcion: Suscripcion | null = null
  let cargandoSuscripcion = false
  let errorSuscripcion = ""
  if (token !== "") {
    if (suscripcionCargada.token === token) {
      suscripcion = suscripcionCargada.datos
      errorSuscripcion = suscripcionCargada.error
    } else {
      cargandoSuscripcion = true
    }
  }

  // Cada vez que cambia la sesión, pedimos su suscripción a la API.
  useEffect(() => {
    if (token === "") {
      return   // sin sesión no hay suscripción
    }
    async function cargarSuscripcion() {
      try {
        const datos = await pedirMiSuscripcion(token)
        setSuscripcionCargada({ token: token, datos: datos, error: "" })
      } catch (error) {
        console.error("Error al cargar la suscripción:", error)
        const mensaje = error instanceof Error ? error.message : "No pudimos cargar tu suscripción."
        setSuscripcionCargada({ token: token, datos: null, error: mensaje })
      }
    }
    cargarSuscripcion()
  }, [token])

  // Las páginas cambian la suscripción en la API y nos pasan cómo quedó (null = la canceló).
  function cambiarSuscripcion(nueva: Suscripcion | null) {
    setSuscripcionCargada({ token: token, datos: nueva, error: "" })
  }

  // Cada vez que cambia la sesión, pedimos sus direcciones a la API.
  useEffect(() => {
    if (token === "") {
      return   // sin sesión no hay direcciones guardadas
    }
    async function cargarDirecciones() {
      try {
        const lista = await pedirDirecciones(token)
        setDireccionesCargadas({ token: token, lista: lista, error: "" })
      } catch (error) {
        console.error("Error al cargar las direcciones:", error)
        const mensaje = error instanceof Error ? error.message : "No pudimos cargar tus direcciones."
        setDireccionesCargadas({ token: token, lista: [], error: mensaje })
      }
    }
    cargarDirecciones()
  }, [token])

  // Guarda una dirección desde Mis datos. id = 0 → es nueva (POST); si no, cambia la que tiene ese id (PATCH).
  // Después volvemos a pedir la lista: si marcó una como predeterminada, la API le quita la marca a la anterior.
  // Si la API falla, el error sigue hacia el formulario, que lo muestra.
  async function guardarDireccion(datos: FormularioDireccionCuenta, id: number) {
    if (id === 0) {
      await crearDireccion(token, datos)
    } else {
      await actualizarDireccion(token, id, datos)
    }
    const lista = await pedirDirecciones(token)
    setDireccionesCargadas({ token: token, lista: lista, error: "" })
  }

  // Elimina una dirección (DELETE) y vuelve a pedir la lista.
  async function eliminarDireccion(id: number) {
    await borrarDireccion(token, id)
    const lista = await pedirDirecciones(token)
    setDireccionesCargadas({ token: token, lista: lista, error: "" })
  }

  // Cada vez que cambia la sesión (inicia sesión o entra con otra cuenta), pedimos sus favoritos a la API.
  useEffect(() => {
    if (token === "") {
      return   // sin sesión no hay nada que pedir
    }
    async function cargarFavoritos() {
      try {
        const ids = await pedirFavoritos(token)
        // Si quedaron favoritos guardados en el navegador (de antes de que la API los tuviera),
        // los subimos uno por uno para que no se pierdan. Después los borramos del navegador.
        const viejos = leerFavoritosViejos()
        for (const id of viejos) {
          if (!ids.includes(id)) {
            try {
              await agregarFavorito(token, id)
              ids.push(id)
            } catch (error) {
              // Si uno falla (ej: ese producto ya no existe), seguimos con los demás.
              console.error("No se pudo subir un favorito guardado:", error)
            }
          }
        }
        borrarFavoritosViejos()
        setFavoritosCargados({ token: token, ids: ids, error: false })
      } catch (error) {
        console.error("Error al cargar los favoritos:", error)
        setFavoritosCargados({ token: token, ids: [], error: true })
      }
    }
    cargarFavoritos()
  }, [token])

  // El carrito MÁS NUEVO, para leerlo dentro del useEffect de abajo sin que se repita cada vez que cambia.
  // useRef guarda un valor que no redibuja la página al cambiar; lo actualizamos después de cada dibujo.
  const refCarrito = useRef(productos)
  useEffect(() => {
    refCarrito.current = productos
  })

  // Cada vez que cambia la sesión, juntamos el carrito del navegador con el que la cuenta tiene en la API.
  useEffect(() => {
    if (token === "") {
      return   // sin sesión el carrito vive solo en el navegador
    }
    // "vigente" pasa a false si la sesión cambia antes de terminar (o si React repite el efecto en desarrollo):
    // así no subimos dos veces los mismos productos.
    let vigente = true
    async function cargarCarrito() {
      try {
        const items = await pedirCarrito(token)
        if (!vigente) {
          return
        }
        const resultado = await unirCarritos(refCarrito.current, items)
        if (!vigente) {
          return
        }
        setProductos(resultado.unida)
        // Subimos a la cuenta lo que solo estaba en el navegador.
        await sincronizarCarrito(token, resultado.deLaCuenta, resultado.unida)
      } catch (error) {
        console.error("Error al cargar el carrito de la cuenta:", error)
        const mensaje = error instanceof Error ? error.message : "No pudimos guardar tu carrito en la cuenta."
        // Si la sesión expiró, el carrito del navegador sigue funcionando igual.
        if (mensaje === MENSAJE_SESION_EXPIRADA || !vigente) {
          return
        }
        // La cuenta rechazó algún producto (ej: sin stock): mostramos lo que de verdad quedó guardado
        // y el aviso rojo con el motivo (igual que en guardarCarritoEnCuenta, más abajo).
        try {
          const items = await pedirCarrito(token)
          const resultado = await unirCarritos(refCarrito.current, items)
          if (vigente) {
            setProductos(resultado.deLaCuenta)
          }
        } catch (errorCuenta) {
          console.error("No se pudo volver a leer el carrito de la cuenta:", errorCuenta)
        }
        if (vigente) {
          const idAviso = Date.now()
          setAviso({ id: idAviso, nombre: "", cantidad: 0, error: mensaje })
          setTimeout(() => {
            setAviso((actual) => (actual !== null && actual.id === idAviso ? null : actual))
          }, DURACION_AVISO * 2)
        }
      }
    }
    cargarCarrito()
    // Esta función la llama React cuando el efecto se "desarma" (cambia el token o se cierra la página).
    return () => {
      vigente = false
    }
  }, [token, setProductos])

  // Cambia el carrito: lo guarda en el navegador y, si hay sesión, copia los cambios a la cuenta.
  // La usan agregarAlCarrito, la página del carrito (+, −, eliminar) y finalizarCompra.
  function cambiarCarrito(nuevaLista: Producto[]) {
    const antes = productos
    setProductos(nuevaLista)
    if (token !== "") {
      guardarCarritoEnCuenta(antes, nuevaLista)
    }
  }

  async function guardarCarritoEnCuenta(antes: Producto[], nuevaLista: Producto[]) {
    try {
      await sincronizarCarrito(token, antes, nuevaLista)
    } catch (error) {
      console.error("No se pudo guardar el carrito en la cuenta:", error)
      const mensaje = error instanceof Error ? error.message : "No pudimos guardar el cambio."
      // Si la sesión expiró, el carrito del navegador sigue funcionando: se une con la cuenta al volver a entrar.
      if (mensaje === MENSAJE_SESION_EXPIRADA) {
        return
      }
      // Si la cuenta lo rechazó (ej: sin stock), avisamos el motivo y mostramos lo que de verdad quedó
      // guardado en la cuenta, para que la pantalla y la cuenta no queden distintas (si no, después no puede pagar).
      // El mensaje ya dice qué producto falló (ej: "Merlot 3 años: no hay stock suficiente").
      mostrarAviso("", 0, mensaje)
      try {
        const items = await pedirCarrito(token)
        const resultado = await unirCarritos(refCarrito.current, items)
        setProductos(resultado.deLaCuenta)
      } catch (errorCuenta) {
        console.error("No se pudo volver a leer el carrito de la cuenta:", errorCuenta)
      }
    }
  }

  // Muestra el aviso del carrito (verde si error = "", rojo si no) y lo cierra solo a los 4 segundos.
  function mostrarAviso(nombre: string, cantidad: number, error: string) {
    // Date.now() = la hora actual en milisegundos: sirve como "número de aviso" distinto cada vez.
    const idAviso = Date.now()
    setAviso({ id: idAviso, nombre: nombre, cantidad: cantidad, error: error })

    // setTimeout = "haz esto después de X milisegundos": a los 4 segundos cerramos el aviso.
    // Pero SOLO si sigue siendo este mismo aviso: si mientras tanto apareció otro,
    // el nuevo tiene otro id y no lo cerramos antes de tiempo.
    // setAviso((actual) => ...) recibe el aviso que hay EN ESE MOMENTO (no el de hace 4 segundos).
    // Los errores duran el doble, para alcanzar a leer el motivo.
    setTimeout(() => {
      setAviso((actual) => (actual !== null && actual.id === idAviso ? null : actual))
    }, error === "" ? DURACION_AVISO : DURACION_AVISO * 2)
  }

  // Se llama al apretar "Agregar" en Home, Catálogo o la página de un producto.
  // Recibe el producto TAL COMO VIENE DE LA API, el nombre de su productor y cuántas unidades.
  // Si el producto ya está en el carrito, le sumamos la cantidad.
  // Si no está, lo agregamos al final de la lista.
  function agregarAlCarrito(productoApi: ProductoApi, nombreProveedor: string, cantidad: number) {
    // Lo convertimos al formato del carrito (copia de nombre, precio, foto, productor...).
    const productoNuevo = aProductoCarrito(productoApi, nombreProveedor, cantidad)
    // "some" revisa si ALGÚN producto del carrito ya tiene ese id.
    const yaEsta = productos.some((producto) => producto.id === productoNuevo.id)

    if (yaEsta) {
      const nuevaLista = productos.map((producto) => {
        if (producto.id === productoNuevo.id) {
          return { ...producto, cantidad: producto.cantidad + cantidad }
        }
        return producto
      })
      cambiarCarrito(nuevaLista)
    } else {
      // Lo agregamos al final (ya trae su cantidad).
      cambiarCarrito([...productos, productoNuevo])
    }

    // Mostramos el aviso "Agregado al carrito" (si la cuenta lo rechaza, guardarCarritoEnCuenta lo cambia por uno rojo).
    mostrarAviso(productoApi.nombre, cantidad, "")
  }

  // Se llama cuando termina una compra: deja el carrito vacío.
  // Usamos setProductos (y no cambiarCarrito) porque la API ya vació el carrito de la cuenta al comprar.
  function finalizarCompra() {
    setProductos([])
  }

  // Pone o saca un id de la lista de favoritos en pantalla.
  // Usa "(actual) => ..." para trabajar con la lista MÁS NUEVA (puede haber cambiado mientras esperábamos a la API).
  function cambiarEnLista(idProducto: number, agregar: boolean) {
    setFavoritosCargados((actual) => {
      const sinEse = actual.ids.filter((id) => id !== idProducto)
      if (agregar) {
        return { ...actual, ids: [...sinEse, idProducto] }
      }
      return { ...actual, ids: sinEse }
    })
  }

  // Se llama al apretar el ♡ de una tarjeta de producto.
  // Sin sesión: abre el modal que pide iniciar sesión. Con sesión: lo marca o lo desmarca en la API.
  // El ♡ cambia AL TIRO (sin esperar a la API). Si la API falla, lo devolvemos como estaba.
  async function marcarFavorito(idProducto: number) {
    if (usuario === null) {
      setFavoritoPendiente(idProducto)
      setModalFavorito(true)
      return
    }
    // Mientras llegan los favoritos de la API no hacemos nada (dura un instante).
    if (cargandoFavoritos) {
      return
    }
    const eraFavorito = favoritos.includes(idProducto)
    cambiarEnLista(idProducto, !eraFavorito)
    try {
      if (eraFavorito) {
        await quitarFavorito(usuario.token, idProducto)
      } else {
        await agregarFavorito(usuario.token, idProducto)
      }
    } catch (error) {
      console.error("Error al guardar el favorito:", error)
      cambiarEnLista(idProducto, eraFavorito)   // lo dejamos como estaba
    }
  }

  // En el modal de favoritos eligió "Iniciar sesión" o "Crear cuenta":
  // cerramos ese modal y abrimos el de acceso en la pantalla elegida.
  function elegirAcceso(pantalla: Pantalla) {
    setModalFavorito(false)
    setPantallaAcceso(pantalla)
  }

  // Inició sesión (o creó su cuenta) desde el modal de acceso que abrió el ♡.
  async function sesionDesdeFavorito(nuevoUsuario: Usuario) {
    setPantallaAcceso(null)
    // Si había un producto esperando, primero lo guardamos en la API. Así, cuando se pidan
    // los favoritos de esta sesión (useEffect de arriba), ya viene incluido.
    if (favoritoPendiente !== 0) {
      try {
        await agregarFavorito(nuevoUsuario.token, favoritoPendiente)
      } catch (error) {
        console.error("No se pudo guardar el favorito pendiente:", error)
      }
    }
    setFavoritoPendiente(0)
    setUsuario(nuevoUsuario)
  }

  // Cierra cualquiera de los dos modales sin iniciar sesión: el producto deja de estar esperando.
  function cerrarModalesFavorito() {
    setModalFavorito(false)
    setPantallaAcceso(null)
    setFavoritoPendiente(0)
  }

  // Se llama al apretar "Cerrar sesión" en Mi cuenta o en el panel de administración.
  // El carrito de la pantalla se vacía (queda guardado en la cuenta y vuelve al iniciar sesión):
  // así no se mezcla con el de otra persona que entre después en este computador.
  function cerrarSesion() {
    setUsuario(null)
    setProductos([])
  }

  return (
    <>
    {/* El header se dibuja UNA vez, aquí, para todas las páginas (las páginas ya no lo traen).
        Le pasamos el usuario (para el ícono de cuenta) y setUsuario (para el modal de acceso). */}
    <Encabezado usuario={usuario} onSesionIniciada={setUsuario} productosCarrito={productos}></Encabezado>

    {/* No usamos <BrowserRouter> aquí porque ya está en main.tsx, envolviendo a <App />.
        Todas las rutas van en UN solo <Routes>, con nombres en minúscula. */}
    <Routes>
      {/* "/" es la portada de bienvenida (Figma "0. home"); su enlace "Ir a la tienda" lleva al Inicio (/tienda) */}
      <Route path="/" element={<PaginaPortada></PaginaPortada>} />
      <Route path="/tienda" element={<HomePage></HomePage>} />
      <Route path="/catalogo" element={
        <PaginaCatalogo onAgregarAlCarrito={agregarAlCarrito} favoritos={favoritos} onFavorito={marcarFavorito} enCarrito={idsEnCarrito}></PaginaCatalogo>
      } />
      {/* ":id" es una parte variable: /producto/1, /producto/2... La página la lee con useParams */}
      <Route path="/producto/:id" element={<PaginaProducto onAgregarAlCarrito={agregarAlCarrito} favoritos={favoritos} onFavorito={marcarFavorito} enCarrito={idsEnCarrito} usuario={usuario} onCuentaCreada={setUsuario}></PaginaProducto>} />
      <Route path="/productores" element={<PaginaProductores></PaginaProductores>} />
      <Route path="/productores/:id" element={
        <PaginaProductor onAgregarAlCarrito={agregarAlCarrito} favoritos={favoritos} onFavorito={marcarFavorito} enCarrito={idsEnCarrito}></PaginaProductor>
      } />
      {/* Página pública para ver las categorías (crearlas se hace en /admin/categorias) */}
      <Route path="/categorias" element={<PaginaCategorias></PaginaCategorias>} />
      {/* Panel de administración: solo para usuarios con rol ADMIN (se ingresa desde Mi cuenta y se ve dentro de ella).
          RutaAdmin revisa el rol. Las rutas de adentro se dibujan en su <Outlet /> */}
      <Route path="/admin" element={<RutaAdmin usuario={usuario} onCerrarSesion={cerrarSesion}></RutaAdmin>}>
        {/* "index" = la página que se ve en /admin sin nada más: el Resumen del panel */}
        <Route index element={<AdminResumen token={token} nombre={usuario ? usuario.nombre : ""} emailActual={usuario ? usuario.email : ""}></AdminResumen>} />
        <Route path="productos" element={<AdminProductos token={token}></AdminProductos>} />
        <Route path="categorias" element={<AdminCategorias token={token}></AdminCategorias>} />
        <Route path="proveedores" element={<AdminProveedores token={token}></AdminProveedores>} />
        <Route path="usuarios" element={<AdminUsuarios token={token} emailActual={usuario ? usuario.email : ""}></AdminUsuarios>} />
        {/* Pedidos: no está en el Figma (dic 2026); sirve para cambiar el estado de cada pedido */}
        <Route path="pedidos" element={<AdminPedidos token={token}></AdminPedidos>} />
      </Route>
      <Route path="/carrito" element={<CarritoPage productos={productos} setProductos={cambiarCarrito}></CarritoPage>} />
      {/* Los pasos del checkout (Flujo 7). Comparten el borrador del checkout. */}
      <Route path="/checkout" element={
        <CheckoutPage
          productos={productos}
          usuario={usuario}
          onSesionIniciada={setUsuario}
          borrador={borradorCheckout}
          onCambiarBorrador={setBorradorCheckout}
        ></CheckoutPage>
      } />
      <Route path="/checkout/entrega" element={
        <CheckoutEntrega
          productos={productos}
          usuario={usuario}
          direcciones={misDirecciones}
          borrador={borradorCheckout}
          onCambiarBorrador={setBorradorCheckout}
          onGuardarDireccion={guardarDireccion}
        ></CheckoutEntrega>
      } />
      <Route path="/checkout/pago" element={
        <CheckoutPago
          productos={productos}
          usuario={usuario}
          direcciones={misDirecciones}
          cargandoDirecciones={cargandoDirecciones}
          borrador={borradorCheckout}
          onCambiarBorrador={setBorradorCheckout}
          onCompraFinalizada={finalizarCompra}
        ></CheckoutPago>
      } />
      {/* ":id" es una parte variable: el id del pedido en la API, ej /checkout/confirmacion/12 */}
      <Route path="/checkout/confirmacion/:id" element={
        <CheckoutConfirmacion usuario={usuario}></CheckoutConfirmacion>
      } />
      <Route path="/suscripcion" element={
        <SuscripcionPage
          usuario={usuario}
          suscripcion={suscripcion}
          onCuentaCreada={setUsuario}
          onCambiarBorrador={setBorrador}
        ></SuscripcionPage>
      } />
      {/* Los 3 pasos para suscribirse y la confirmación. Todos comparten el borrador. */}
      <Route path="/suscripcion/personaliza" element={
        <SuscripcionPersonaliza usuario={usuario} borrador={borrador} onCambiarBorrador={setBorrador}></SuscripcionPersonaliza>
      } />
      <Route path="/suscripcion/entregas" element={
        <SuscripcionEntregas
          usuario={usuario}
          borrador={borrador}
          direcciones={misDirecciones}
          cargandoDirecciones={cargandoDirecciones}
          onCambiarBorrador={setBorrador}
        ></SuscripcionEntregas>
      } />
      <Route path="/suscripcion/pago" element={
        <SuscripcionPago
          usuario={usuario}
          borrador={borrador}
          suscripcion={suscripcion}
          direcciones={misDirecciones}
          onSuscribirse={cambiarSuscripcion}
        ></SuscripcionPago>
      } />
      <Route path="/suscripcion/confirmacion" element={
        <SuscripcionConfirmacion suscripcion={suscripcion} cargando={cargandoSuscripcion} onCambiarBorrador={setBorrador}></SuscripcionConfirmacion>
      } />
      <Route path="/cuenta" element={
        <CuentaPage
          usuario={usuario}
          suscripcion={suscripcion}
          cargandoSuscripcion={cargandoSuscripcion}
          favoritos={favoritos}
          cantidadDirecciones={misDirecciones.length}
          onCuentaCreada={setUsuario}
          onCerrarSesion={cerrarSesion}
        ></CuentaPage>
      } />
      {/* Mi cuenta → Mi suscripción: ver, pausar, reactivar o cancelar (cambiarSuscripcion(null) = cancelada) */}
      <Route path="/cuenta/suscripcion" element={
        <CuentaSuscripcion
          usuario={usuario}
          suscripcion={suscripcion}
          cargando={cargandoSuscripcion}
          error={errorSuscripcion}
          direcciones={misDirecciones}
          onCuentaCreada={setUsuario}
          onCerrarSesion={cerrarSesion}
          onCambiarSuscripcion={cambiarSuscripcion}
        ></CuentaSuscripcion>
      } />
      {/* Mi cuenta → Mis datos (Figma C6): ver y editar nombre, apellido, teléfono y contraseña */}
      <Route path="/cuenta/mis-datos" element={
        <CuentaMisDatos
          usuario={usuario}
          onCuentaCreada={setUsuario}
          onActualizarUsuario={setUsuario}
          onCerrarSesion={cerrarSesion}
          direcciones={misDirecciones}
          cargandoDirecciones={cargandoDirecciones}
          errorDirecciones={errorDirecciones}
          onGuardarDireccion={guardarDireccion}
          onEliminarDireccion={eliminarDireccion}
        ></CuentaMisDatos>
      } />
      {/* Mi cuenta → Favoritos (Figma C7): la lista de productos marcados con ♡ */}
      {/* Mi cuenta → Mis pedidos (lista) y Detalle del pedido. ":id" es una parte variable: /cuenta/pedidos/12 */}
      <Route path="/cuenta/pedidos" element={<CuentaPedidos usuario={usuario} onCuentaCreada={setUsuario} onCerrarSesion={cerrarSesion}></CuentaPedidos>} />
      <Route path="/cuenta/pedidos/:id" element={<CuentaDetallePedido usuario={usuario} direcciones={misDirecciones} onCuentaCreada={setUsuario} onCerrarSesion={cerrarSesion}></CuentaDetallePedido>} />
      <Route path="/cuenta/favoritos" element={
        <CuentaFavoritos
          usuario={usuario}
          favoritos={favoritos}
          cargandoFavoritos={cargandoFavoritos}
          errorFavoritos={errorFavoritos}
          onFavorito={marcarFavorito}
          onAgregarAlCarrito={agregarAlCarrito}
          onCuentaCreada={setUsuario}
          onCerrarSesion={cerrarSesion}
        ></CuentaFavoritos>
      } />
      {/* path="*" = "cualquier otra dirección". Va AL FINAL: React Router solo la usa
          si ninguna de las rutas de arriba coincide. Muestra la página 404. */}
      <Route path="*" element={<PaginaNoEncontrada></PaginaNoEncontrada>} />
    </Routes>

    {/* Modal "Inicia sesión para guardar tus favoritos": solo existe mientras está abierto */}
    {modalFavorito && (
      <ModalPedirSesion
        titulo="Inicia sesión para guardar tus favoritos"
        descripcion="Guarda los productos que te gustan y encuéntralos cuando quieras en Mi cuenta."
        onCerrar={cerrarModalesFavorito}
        onElegirAcceso={elegirAcceso}
      ></ModalPedirSesion>
    )}
    {/* Modal de acceso que se abre desde el de favoritos (el del ícono de usuario vive en el header) */}
    {pantallaAcceso !== null && (
      <ModalAcceso
        pantallaInicial={pantallaAcceso}
        onCerrar={cerrarModalesFavorito}
        onSesionIniciada={sesionDesdeFavorito}
      ></ModalAcceso>
    )}

    {/* Aviso "Agregado al carrito". key={aviso.id}: cada aviso nuevo se dibuja de cero */}
    {aviso && (
      <AvisoCarrito
        key={aviso.id}
        nombre={aviso.nombre}
        cantidad={aviso.cantidad}
        error={aviso.error}
        onCerrar={() => setAviso(null)}
      ></AvisoCarrito>
    )}
    </>
  )
}

export default App
