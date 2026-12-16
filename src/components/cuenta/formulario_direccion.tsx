// RESUMEN: formulario para agregar o editar una dirección de entrega en "Mi cuenta → Mis datos" (Figma C6).
// Pide región, comuna, calle, número y depto (opcional), con las mismas reglas y mensajes del checkout.
// Al editar también muestra "Eliminar dirección". No habla con la API: la página guarda en el navegador.
import { useEffect, useState } from "react"
import { CampoTexto, CampoSelect } from "./campos_modal"   // los mismos campos del checkout y de Editar datos
import { validarDireccion } from "../../datos/checkout"
import type { DatosDireccion, ErroresDireccion } from "../../datos/checkout"
import { obtenerRegiones } from "../../datos/regiones"
import type { Region } from "../../datos/regiones"
import "./cuenta.css"

type FormularioDireccionProps = {
    inicial: DatosDireccion                          // con qué datos empieza (vacía al agregar)
    titulo: string                                   // "Nueva dirección" o "Editar dirección"
    onGuardar: (datos: DatosDireccion) => void       // se llama con los datos revisados
    onCancelar: () => void                           // cierra sin guardar
    onEliminar?: () => void                          // solo al editar ("?" = puede no venir)
}

function FormularioDireccion({ inicial, titulo, onGuardar, onCancelar, onEliminar }: FormularioDireccionProps) {
    // Lo que va escribiendo. Empieza con la dirección que nos pasan.
    const [datos, setDatos] = useState<DatosDireccion>(inicial)
    // Errores de cada campo ({} = sin errores).
    const [errores, setErrores] = useState<ErroresDireccion>({})
    // La lista de regiones con sus comunas (empieza vacía mientras se carga).
    const [regiones, setRegiones] = useState<Region[]>([])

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

    function guardar(evento: React.FormEvent<HTMLFormElement>) {
        evento.preventDefault()  // evita que el navegador recargue la página

        const nuevosErrores = validarDireccion(datos)
        setErrores(nuevosErrores)
        const camposConError = Object.keys(nuevosErrores)
        if (camposConError.length > 0) {
            // Llevamos el cursor al primer campo con error. Ej: "direccion-calle"
            document.getElementById("direccion-" + camposConError[0])?.focus()
            return
        }
        // Guardamos sin espacios sobrantes en los bordes.
        onGuardar({
            region: datos.region,
            comuna: datos.comuna,
            calle: datos.calle.trim(),
            numero: datos.numero.trim(),
            depto: datos.depto.trim(),
        })
    }

    return (
        // aria-label: el lector de pantalla anuncia "Nueva dirección" o "Editar dirección"
        <form className="tarjeta-mis-datos formulario-mis-datos" onSubmit={guardar} noValidate aria-label={titulo}>
          <div className="grilla-formulario-mis-datos">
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
              error={errores.calle} iconoError={false}></CampoTexto>

            <CampoTexto id="direccion-numero" etiqueta="Número*" tipo="text" placeholder="Ejemplo: 1234"
              valor={datos.numero} onCambiar={(valor) => setDatos({ ...datos, numero: valor })}
              error={errores.numero} iconoError={false}></CampoTexto>

            <CampoTexto id="direccion-depto" etiqueta="Departamento, casa u oficina (opcional)" tipo="text"
              autoComplete="address-line2" placeholder="Ejemplo: depto 206"
              valor={datos.depto} onCambiar={(valor) => setDatos({ ...datos, depto: valor })}></CampoTexto>
          </div>
          <p className="nota-obligatorios-mis-datos">*Campos obligatorios</p>

          <div className="botones-mis-datos">
            <button type="submit" className="boton boton-primario">Guardar dirección</button>
            <button type="button" className="boton boton-terciario" onClick={onCancelar}>Cancelar</button>
            {/* "Eliminar" solo existe al editar una dirección que ya estaba guardada */}
            {onEliminar && (
              <button type="button" className="boton boton-terciario boton-eliminar-direccion" onClick={onEliminar}>
                Eliminar dirección
              </button>
            )}
          </div>
        </form>
    )
}

export { FormularioDireccion }
