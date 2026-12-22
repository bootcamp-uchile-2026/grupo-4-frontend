// RESUMEN: el paso 2 "Entrega" del checkout (Figma "8. Checkout: Entrega" y "Entrega · Error de validación").
// Pide la dirección (región, comuna, calle, número y, si quiere, depto e indicaciones),
// el tipo de despacho y muestra la caja "Cómo llega tu pedido".
// Los tipos de despacho y sus costos vienen de la API (POST /metodos-entrega/cotizar, la página los pide
// cuando hay comuna): ej "Despacho estándar" (gratis desde cierto monto) y "Despacho express".
// Los que no sirven para esa comuna o esos productos se ven desactivados, con el motivo.
// El botón "Continuar al pago" queda gris hasta que elige un tipo de despacho (así está en el Figma).
// Al continuar, la página guarda la dirección en la cuenta si todavía no estaba (la compra la pide guardada);
// mientras tanto el botón dice "Guardando dirección..." y si falla, el error se ve aquí.
// Todo se guarda en el borrador del checkout, así no se pierde al avanzar, volver o recargar.
// Si la cuenta tiene direcciones guardadas en Mis datos, arriba aparece "Usar una dirección guardada":
// al elegir una, se llenan región, comuna, calle, número y depto (igual se pueden cambiar),
// y si la dirección tiene instrucciones de entrega, pasan a "Indicaciones".
// Si la cuenta tiene una dirección predeterminada y la dirección del checkout está vacía, se elige sola al entrar
// (eso lo calcula la página: aquí llega en "datos").
// En el menú, cada dirección se lee con su alias si lo tiene. Ej: "Casa · Avenida Providencia 1234, Providencia".
import { useEffect, useState } from "react"
import { CampoTexto, CampoSelect } from "../cuenta/campos_modal"
import { formatoPrecio } from "../carrito/formato_precio"
import { validarDireccion, direccionCompleta } from "../../datos/checkout"
import { mismaDireccion, conGuardada } from "../../datos/direcciones"
import type { DireccionGuardada } from "../../datos/direcciones"
import type { BorradorCheckout } from "../../datos/checkout"
import { conservacionDe } from "../../datos/carrito"
import { esConservacionFria } from "../../datos/conservacion"
import type { Producto } from "../../datos/carrito"
import { obtenerRegiones } from "../../datos/regiones"
import type { Region } from "../../datos/regiones"
import type { MetodoEntregaApi } from "../../datos/compra_api"
import { llegadaCorta, llegadaLarga } from "../../datos/fechas"
import iconoUbicacion from "../../assets/iconos/entrega-ubicacion.svg"
import iconoCamion from "../../assets/iconos/entrega-camion.svg"
import iconoCalendario from "../../assets/iconos/entrega-calendario.svg"
import iconoBillete from "../../assets/iconos/entrega-billete.svg"
import iconoCopoNieve from "../../assets/iconos/entrega-copo-nieve.svg"
import "../estilos/estilos.css"
import "./checkout.css"

type FormularioEntregaProps = {
    productos: Producto[]                              // para "Sale desde" y la cadena de frío
    direcciones: DireccionGuardada[]                   // las guardadas en Mis datos (vacía si no tiene)
    datos: BorradorCheckout                            // lo que ya escribió (o la predeterminada, sin guardar aún)
    onCambiarDatos: (datos: BorradorCheckout) => void  // guarda cada cambio en el borrador
    onElegirOtra: () => void                           // eligió "Escribir otra dirección" (ya no proponemos la predeterminada)
    metodos: MetodoEntregaApi[]                        // los tipos de despacho cotizados para esa comuna
    cargandoMetodos: boolean                           // true = esperando la cotización
    errorMetodos: string                               // "" = sin error
    onContinuar: () => Promise<void>                   // guarda la dirección si hace falta y pasa al paso 3 (Pago)
}

function FormularioEntrega({ productos, direcciones, datos, onCambiarDatos, onElegirOtra, metodos, cargandoMetodos, errorMetodos, onContinuar }: FormularioEntregaProps) {
    // La lista de regiones (con sus comunas). Empieza vacía mientras se carga.
    const [regiones, setRegiones] = useState<Region[]>([])
    // false = todavía no aprieta "Continuar al pago": no mostramos errores antes de tiempo.
    const [intentoContinuar, setIntentoContinuar] = useState(false)
    // true mientras la página guarda la dirección (para no apretar dos veces).
    const [guardando, setGuardando] = useState(false)
    // Error al guardar la dirección ("" = ninguno).
    const [errorApi, setErrorApi] = useState("")

    // Al abrir la página pedimos las regiones (hoy salen de un archivo local; mañana, de la API).
    useEffect(() => {
        obtenerRegiones().then((lista) => setRegiones(lista))
    }, [])

    // Las comunas de la región elegida (lista vacía si todavía no elige región).
    let comunas: string[] = []
    for (const region of regiones) {
        if (region.nombre === datos.region) {
            comunas = region.comunas
        }
    }

    // Los errores se calculan cada vez que se dibuja: después del primer intento,
    // el mensaje rojo desaparece apenas el dato queda bien.
    const errores = intentoContinuar ? validarDireccion(datos) : {}

    // ---- Datos de la caja "Cómo llega tu pedido" ----

    // Los productores del carrito, sin repetir. includes() revisa si ya está en la lista.
    const productores: string[] = []
    for (const producto of productos) {
        if (!productores.includes(producto.productor)) {
            productores.push(producto.productor)
        }
    }
    let textoSaleDesde = productores.join(", ") + ", directo del productor"
    if (productores.length > 1) {
        textoSaleDesde = productores.join(", ") + ", directo de cada productor"
    }

    // ¿Hay algo que necesite frío? (Refrigerado o Congelado)
    let necesitaFrio = false
    for (const producto of productos) {
        if (esConservacionFria(conservacionDe(producto))) {
            necesitaFrio = true
        }
    }

    // El despacho elegido: solo cuenta si está en la cotización y está disponible (undefined = ninguno).
    // (Si cambia la comuna, el que tenía elegido puede dejar de servir.)
    let metodoElegido: MetodoEntregaApi | undefined = undefined
    for (const metodo of metodos) {
        if (String(metodo.id) === datos.despacho && metodo.disponible) {
            metodoElegido = metodo
        }
    }

    // "Llega": el despacho elegido; si todavía no elige, el primero disponible.
    let metodoParaFecha = metodoElegido
    if (!metodoParaFecha) {
        for (const metodo of metodos) {
            if (metodo.disponible && !metodoParaFecha) {
                metodoParaFecha = metodo
            }
        }
    }
    let textoLlega = "Elige la comuna para saber cuándo llega"
    if (metodoParaFecha) {
        textoLlega = llegadaLarga(metodoParaFecha.diasEstimadosMin, metodoParaFecha.diasEstimadosMax)
    }

    // "Costo de envío": ej "$3.000 (Despacho estándar) · $5.000 (Despacho express)"
    const costos: string[] = []
    for (const metodo of metodos) {
        if (metodo.disponible) {
            costos.push(textoCosto(metodo) + " (" + metodo.nombre + ")")
        }
    }
    let textoCostos = "Se calcula al elegir la comuna"
    if (costos.length > 0) {
        textoCostos = costos.join(" · ")
    }

    // ¿Lo escrito es igual a alguna dirección guardada? Esa sale elegida en el menú ("" = ninguna).
    let idGuardadaElegida = ""
    for (const direccion of direcciones) {
        if (mismaDireccion(direccion, datos)) {
            idGuardadaElegida = String(direccion.id)
        }
    }

    // Elige una dirección guardada: copiamos sus datos al borrador.
    // Si elige "Escribir otra dirección" (""), vaciamos los campos para que escriba una nueva.
    function elegirGuardada(id: string) {
        if (id === "") {
            onElegirOtra()
            onCambiarDatos({ ...datos, region: "", comuna: "", calle: "", numero: "", depto: "" })
            return
        }
        for (const direccion of direcciones) {
            if (String(direccion.id) === id) {
                onCambiarDatos(conGuardada(datos, direccion))
            }
        }
    }

    // El texto de cada dirección en el menú: con su alias adelante si lo tiene.
    function textoGuardada(direccion: DireccionGuardada) {
        if (direccion.alias !== "") {
            return direccion.alias + " · " + direccionCompleta(direccion)
        }
        return direccionCompleta(direccion)
    }

    // Cambia la región: como las comunas son otras, borramos la comuna que tenía elegida.
    function cambiarRegion(region: string) {
        onCambiarDatos({ ...datos, region: region, comuna: "" })
    }

    // Se llama al apretar "Continuar al pago".
    async function continuar(evento: React.FormEvent<HTMLFormElement>) {
        evento.preventDefault()  // evita que el navegador recargue la página
        setIntentoContinuar(true)

        const erroresAhora = validarDireccion(datos)
        const camposConError = Object.keys(erroresAhora)
        if (camposConError.length > 0) {
            // Llevamos el cursor al primer campo con error.
            document.getElementById("entrega-" + camposConError[0])?.focus()
            return
        }
        setGuardando(true)
        setErrorApi("")
        try {
            // Si sale bien, la página nos lleva al paso 3.
            await onContinuar()
        } catch (error) {
            console.error("Error:", error)
            setErrorApi(error instanceof Error ? error.message : "No pudimos guardar la dirección.")
            setGuardando(false)
        }
    }

    return (
      // noValidate apaga los globitos de error del navegador: los errores los mostramos nosotros
      <form className="formulario-entrega" onSubmit={continuar} noValidate>
        <div className="titulo-paso-checkout">
          <h1>Dirección de entrega</h1>
          <p>Ingresa dónde quieres recibir tu pedido.</p>
        </div>

        {/* Solo si tiene direcciones guardadas en Mis datos */}
        {direcciones.length > 0 && (
          <div className="direccion-guardada-checkout">
            <CampoSelect
              id="entrega-guardada"
              etiqueta="Usar una dirección guardada"
              valor={idGuardadaElegida}
              onCambiar={elegirGuardada}
            >
              <option value="">Escribir otra dirección</option>
              {direcciones.map((direccion) => (
                <option key={direccion.id} value={String(direccion.id)}>{textoGuardada(direccion)}</option>
              ))}
            </CampoSelect>
          </div>
        )}

        {/* Los campos van de a dos por fila */}
        <div className="campos-entrega">
          <CampoSelect
            id="entrega-region"
            etiqueta="Región*"
            valor={datos.region}
            onCambiar={cambiarRegion}
            error={errores.region}
          >
            <option value="">Selecciona una región</option>
            {regiones.map((region) => (
              <option key={region.nombre} value={region.nombre}>{region.nombre}</option>
            ))}
          </CampoSelect>

          {/* La comuna se puede elegir recién cuando hay región */}
          <CampoSelect
            id="entrega-comuna"
            etiqueta="Comuna*"
            valor={datos.comuna}
            onCambiar={(valor) => onCambiarDatos({ ...datos, comuna: valor })}
            error={errores.comuna}
            deshabilitado={datos.region === ""}
          >
            <option value="">{datos.region === "" ? "Primero elige la región" : "Selecciona una comuna"}</option>
            {comunas.map((comuna) => (
              <option key={comuna} value={comuna}>{comuna}</option>
            ))}
          </CampoSelect>

          <CampoTexto
            id="entrega-calle"
            etiqueta="Calle o avenida*"
            tipo="text"
            valor={datos.calle}
            onCambiar={(valor) => onCambiarDatos({ ...datos, calle: valor })}
            placeholder="Ejemplo: Avenida Providencia"
            autoComplete="address-line1"
            error={errores.calle}
          />
          <CampoTexto
            id="entrega-numero"
            etiqueta="Número*"
            tipo="text"
            valor={datos.numero}
            onCambiar={(valor) => onCambiarDatos({ ...datos, numero: valor })}
            placeholder="Ejemplo: 1234"
            error={errores.numero}
          />
          <CampoTexto
            id="entrega-depto"
            etiqueta="Departamento, casa u oficina (opcional)"
            tipo="text"
            valor={datos.depto}
            onCambiar={(valor) => onCambiarDatos({ ...datos, depto: valor })}
            placeholder="Ejemplo: depto 206"
            autoComplete="address-line2"
          />
          <CampoTexto
            id="entrega-indicaciones"
            etiqueta="Indicaciones adicionales para la entrega (opcional)"
            tipo="text"
            valor={datos.indicaciones}
            onCambiar={(valor) => onCambiarDatos({ ...datos, indicaciones: valor })}
            placeholder="Ejemplo: dejar en conserjería"
          />
        </div>
        <p className="nota-obligatorios">*Campos obligatorios</p>

        {/* <fieldset> agrupa los radios; <legend> es el título del grupo (lo lee el lector de pantalla) */}
        <fieldset className="tipos-despacho">
          <legend>Tipo de despacho</legend>
          {/* Antes de la comuna no hay nada que cotizar */}
          {datos.comuna === "" && <p className="nota-despacho">Elige la comuna para ver los tipos de despacho y su costo.</p>}
          {cargandoMetodos && <p className="nota-despacho">Calculando el despacho...</p>}
          {errorMetodos !== "" && <p className="nota-despacho" role="alert">{errorMetodos}</p>}
          {!cargandoMetodos && metodos.map((metodo) => (
            // Cada opción es un <label> con el radio adentro: tocar cualquier parte de la caja lo marca.
            // Si no está disponible, el radio queda desactivado y abajo va el motivo.
            <label key={metodo.id} className={metodo.disponible ? "opcion-despacho" : "opcion-despacho opcion-no-disponible"}>
              <input
                type="radio"
                name="despacho"
                className="radio-checkout"
                checked={metodoElegido !== undefined && metodoElegido.id === metodo.id}
                disabled={!metodo.disponible}
                onChange={() => onCambiarDatos({ ...datos, despacho: String(metodo.id) })}
              />
              <span className="opcion-despacho-texto">
                {metodo.nombre} · llega {llegadaCorta(metodo.diasEstimadosMin, metodo.diasEstimadosMax)}
                {!metodo.disponible && <span className="motivo-despacho">{metodo.motivoNoDisponible || "No disponible para esta dirección"}</span>}
              </span>
              <span className="opcion-despacho-precio">{textoCosto(metodo)}</span>
            </label>
          ))}
        </fieldset>

        {/* Caja "Cómo llega tu pedido" */}
        <section className="como-llega" aria-labelledby="titulo-como-llega">
          <h2 id="titulo-como-llega">Cómo llega tu pedido</h2>
          {/* <dl> = lista de "nombre → valor" (dt = el nombre, dd = el valor) */}
          <dl>
            <div className="fila-como-llega">
              <img src={iconoUbicacion} alt="" width="20" height="20" />
              <dt>Sale desde</dt>
              <dd>{textoSaleDesde}</dd>
            </div>
            <div className="fila-como-llega">
              <img src={iconoCamion} alt="" width="20" height="20" />
              <dt>Lo entrega</dt>
              <dd>{necesitaFrio ? "Reparto refrigerado La Sobremesa" : "Reparto La Sobremesa"}</dd>
            </div>
            <div className="fila-como-llega">
              <img src={iconoCalendario} alt="" width="20" height="20" />
              <dt>Llega</dt>
              <dd>{textoLlega}</dd>
            </div>
            <div className="fila-como-llega">
              <img src={iconoBillete} alt="" width="20" height="20" />
              <dt>{datos.comuna === "" ? "Costo de envío" : "Costo de envío a " + datos.comuna}</dt>
              <dd>{textoCostos}</dd>
            </div>
            {/* La cadena de frío solo aparece si hay algo refrigerado o congelado */}
            {necesitaFrio && (
              <div className="fila-como-llega">
                <img src={iconoCopoNieve} alt="" width="20" height="20" />
                <dt>Cadena de frío</dt>
                <dd>Caja isotérmica con gel refrigerante durante todo el trayecto</dd>
              </div>
            )}
          </dl>
        </section>

        {/* role="alert": el lector de pantalla lee el error apenas aparece */}
        {errorApi !== "" && <p className="mensaje-error-modal" role="alert">{errorApi}</p>}

        <button
          type="submit"
          className="boton boton-primario boton-continuar-checkout"
          disabled={metodoElegido === undefined || guardando}
        >
          {guardando ? "Guardando dirección..." : "Continuar al pago"}
        </button>
      </form>
    )
}

// El costo de un despacho: "Gratis" o el precio. Ej: "$3.000".
function textoCosto(metodo: MetodoEntregaApi) {
    if (metodo.gratis || metodo.costo === 0) {
        return "Gratis"
    }
    return formatoPrecio(metodo.costo)
}

export { FormularioEntrega }
