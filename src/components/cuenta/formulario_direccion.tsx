// RESUMEN: formulario para agregar o editar una dirección de entrega en "Mi cuenta → Mis datos" (Figma C6).
// Pide región, comuna, calle, número y depto (opcional), con las mismas reglas y mensajes del checkout.
// Además (no están en el Figma, pero la API los guarda): alias, quién recibe, teléfono, instrucciones
// de entrega y la casilla "Usar como dirección predeterminada".
// Guarda en la API a través de la página (onGuardar y onEliminar devuelven una promesa):
// mientras espera muestra "Guardando..." y, si la API falla, muestra el error aquí mismo.
// Al editar también muestra "Eliminar dirección".
import { useEffect, useState } from "react"
import { CampoTexto, CampoSelect } from "./campos_modal"   // los mismos campos del checkout y de Editar datos
import { validarDireccionCuenta } from "../../datos/direcciones"
import type { FormularioDireccionCuenta, ErroresDireccionCuenta } from "../../datos/direcciones"
import { obtenerRegiones } from "../../datos/regiones"
import type { Region } from "../../datos/regiones"
import "./cuenta.css"

type FormularioDireccionProps = {
    inicial: FormularioDireccionCuenta                          // con qué datos empieza (vacía al agregar)
    titulo: string                                              // "Nueva dirección" o "Editar dirección"
    onGuardar: (datos: FormularioDireccionCuenta) => Promise<void>   // guarda en la API (lanza error si falla)
    onCancelar: () => void                                      // cierra sin guardar
    onEliminar?: () => Promise<void>                            // solo al editar ("?" = puede no venir)
}

function FormularioDireccion({ inicial, titulo, onGuardar, onCancelar, onEliminar }: FormularioDireccionProps) {
    // Lo que va escribiendo. Empieza con la dirección que nos pasan.
    const [datos, setDatos] = useState<FormularioDireccionCuenta>(inicial)
    // Errores de cada campo ({} = sin errores).
    const [errores, setErrores] = useState<ErroresDireccionCuenta>({})
    // La lista de regiones con sus comunas (empieza vacía mientras se carga).
    const [regiones, setRegiones] = useState<Region[]>([])
    // true mientras espera a la API (los botones se desactivan para no guardar dos veces).
    const [guardando, setGuardando] = useState(false)
    // Error de la API ("" = ninguno).
    const [errorApi, setErrorApi] = useState("")

    // Al abrir el formulario pedimos las regiones (igual que el checkout).
    useEffect(() => {
        obtenerRegiones().then((lista) => setRegiones(lista))
    }, [])

    // Las comunas de la región elegida (vacía si todavía no elige región).
    let comunas: string[] = []
    for (const region of regiones) {
        if (region.nombre === datos.region) {
            comunas = region.comunas
        }
    }

    // Cambia la región: las comunas son otras, así que borramos la comuna elegida.
    function cambiarRegion(region: string) {
        setDatos({ ...datos, region: region, comuna: "" })
    }

    async function guardar(evento: React.FormEvent<HTMLFormElement>) {
        evento.preventDefault()  // evita que el navegador recargue la página

        const nuevosErrores = validarDireccionCuenta(datos)
        setErrores(nuevosErrores)
        const camposConError = Object.keys(nuevosErrores)
        if (camposConError.length > 0) {
            // Llevamos el cursor al primer campo con error. Ej: "direccion-calle"
            document.getElementById("direccion-" + camposConError[0])?.focus()
            return
        }
        setGuardando(true)
        setErrorApi("")
        try {
            // Si sale bien, la página cierra este formulario (y ya no hay que hacer nada más aquí).
            await onGuardar(datos)
        } catch (error) {
            console.error("Error:", error)
            setErrorApi(error instanceof Error ? error.message : "No pudimos guardar la dirección.")
            setGuardando(false)
        }
    }

    async function eliminar() {
        if (!onEliminar) {
            return
        }
        setGuardando(true)
        setErrorApi("")
        try {
            await onEliminar()
        } catch (error) {
            console.error("Error:", error)
            setErrorApi(error instanceof Error ? error.message : "No pudimos eliminar la dirección.")
            setGuardando(false)
        }
    }

    return (
        // aria-label: el lector de pantalla anuncia "Nueva dirección" o "Editar dirección"
        <form className="tarjeta-mis-datos formulario-mis-datos" onSubmit={guardar} noValidate aria-label={titulo}>
          <div className="grilla-formulario-mis-datos">
            {/* Alias: opcional, sirve para reconocerla rápido en la lista y en el checkout */}
            <CampoTexto id="direccion-alias" etiqueta="Nombre de la dirección (opcional)" tipo="text"
              placeholder="Ejemplo: Casa, Oficina"
              valor={datos.alias} onCambiar={(valor) => setDatos({ ...datos, alias: valor })}
              error={errores.alias}></CampoTexto>
            {/* Celda vacía: así Región y Comuna quedan juntas en la fila de abajo */}
            <span></span>

            <CampoSelect id="direccion-region" etiqueta="Región*" valor={datos.region} onCambiar={cambiarRegion} error={errores.region}>
              <option value="">Selecciona una región</option>
              {regiones.map((region) => (
                <option key={region.nombre} value={region.nombre}>{region.nombre}</option>
              ))}
            </CampoSelect>

            {/* La comuna se elige recién cuando hay región */}
            <CampoSelect id="direccion-comuna" etiqueta="Comuna*" valor={datos.comuna}
              onCambiar={(valor) => setDatos({ ...datos, comuna: valor })}
              error={errores.comuna} deshabilitado={datos.region === ""}>
              <option value="">{datos.region === "" ? "Primero elige la región" : "Selecciona una comuna"}</option>
              {/* Si la comuna guardada todavía no aparece (las regiones están cargando), la mostramos igual */}
              {datos.comuna !== "" && !comunas.includes(datos.comuna) && (
                <option value={datos.comuna}>{datos.comuna}</option>
              )}
              {comunas.map((comuna) => (
                <option key={comuna} value={comuna}>{comuna}</option>
              ))}
            </CampoSelect>

            <CampoTexto id="direccion-calle" etiqueta="Calle o avenida*" tipo="text" autoComplete="address-line1"
              placeholder="Ejemplo: Avenida Providencia"
              valor={datos.calle} onCambiar={(valor) => setDatos({ ...datos, calle: valor })}
              error={errores.calle}></CampoTexto>

            <CampoTexto id="direccion-numero" etiqueta="Número*" tipo="text" placeholder="Ejemplo: 1234"
              valor={datos.numero} onCambiar={(valor) => setDatos({ ...datos, numero: valor })}
              error={errores.numero}></CampoTexto>

            <CampoTexto id="direccion-depto" etiqueta="Departamento, casa u oficina (opcional)" tipo="text"
              autoComplete="address-line2" placeholder="Ejemplo: depto 206"
              valor={datos.depto} onCambiar={(valor) => setDatos({ ...datos, depto: valor })}
              error={errores.depto}></CampoTexto>

            <CampoTexto id="direccion-instrucciones" etiqueta="Instrucciones de entrega (opcional)" tipo="text"
              placeholder="Ejemplo: dejar con conserje"
              valor={datos.instrucciones} onCambiar={(valor) => setDatos({ ...datos, instrucciones: valor })}
              error={errores.instrucciones}></CampoTexto>

            <CampoTexto id="direccion-nombreReceptor" etiqueta="Quién recibe (opcional)" tipo="text"
              placeholder="Ejemplo: María González"
              valor={datos.nombreReceptor} onCambiar={(valor) => setDatos({ ...datos, nombreReceptor: valor })}
              error={errores.nombreReceptor}></CampoTexto>

            <CampoTexto id="direccion-telefono" etiqueta="Teléfono de quien recibe (opcional)" tipo="tel"
              placeholder="+56 9 1234 5678"
              valor={datos.telefono} onCambiar={(valor) => setDatos({ ...datos, telefono: valor })}
              error={errores.telefono}></CampoTexto>
          </div>

          {/* Casilla (mismo diseño que la de Términos en Crear cuenta) */}
          <label className="casilla-modal">
            <input
              id="direccion-predeterminada"
              type="checkbox"
              checked={datos.esPredeterminado}
              onChange={(evento) => setDatos({ ...datos, esPredeterminado: evento.target.checked })}
            />
            Usar como dirección predeterminada (sale elegida al comprar)
          </label>

          <p className="nota-obligatorios-mis-datos">*Campos obligatorios</p>

          {/* role="alert": el lector de pantalla lee el error apenas aparece */}
          {errorApi !== "" && <p className="mensaje-error-modal" role="alert">{errorApi}</p>}

          <div className="botones-mis-datos">
            <button type="submit" className="boton boton-primario" disabled={guardando}>
              {guardando ? "Guardando..." : "Guardar dirección"}
            </button>
            <button type="button" className="boton boton-terciario" onClick={onCancelar} disabled={guardando}>Cancelar</button>
            {/* "Eliminar" solo existe al editar una dirección que ya estaba guardada */}
            {onEliminar && (
              <button type="button" className="boton boton-terciario boton-eliminar-direccion" onClick={eliminar} disabled={guardando}>
                Eliminar dirección
              </button>
            )}
          </div>
        </form>
    )
}

export { FormularioDireccion }
