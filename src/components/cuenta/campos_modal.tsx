// RESUMEN: los campos de los formularios del modal de acceso (Figma: "Input texto" y "Contraseña").
// Cada campo tiene etiqueta, caja y, si hay error, el borde y el texto en rojo con un "⚠".
// Los usan Iniciar sesión, Crear cuenta y Recuperar contraseña, el paso Datos del checkout
// y los formularios del panel de administración (que además usan CampoSelect, el menú desplegable).
// CampoFechaNacimiento = los 3 menús Día, Mes y Año (Figma "8.7 Completa tu perfil").
import { useState } from "react"
import { DIAS, MESES, aniosNacimiento } from "../../datos/registro"
import iconoVer from "../../assets/iconos/ver-contrasena.svg"
import iconoOcultar from "../../assets/iconos/ocultar-contrasena.svg"
import "./modal_acceso.css"

type CampoTextoProps = {
    id: string                          // une la etiqueta con su caja (htmlFor = id)
    etiqueta: string                    // texto de arriba: "Email", "Nombre"...
    tipo: string                        // "text", "email" o "tel"
    valor: string
    onCambiar: (valor: string) => void  // se llama con cada letra que escribe
    placeholder?: string                // el "?" significa que es opcional
    autoComplete?: string               // le ayuda al navegador a autocompletar
    error?: string                      // "" o sin error = se ve normal
    marcarError?: boolean               // true = borde rojo aunque el mensaje vaya en otro campo
    iconoError?: boolean                // false = el mensaje de error va sin "⚠" (así está en el checkout)
    soloLectura?: boolean               // true = se ve y se puede copiar, pero no se puede cambiar
}

function CampoTexto({ id, etiqueta, tipo, valor, onCambiar, placeholder, autoComplete, error, marcarError, iconoError = true, soloLectura = false }: CampoTextoProps) {
    // Si hay error, sumamos la clase "con-error" (pinta todo en rojo en el CSS).
    const hayError = Boolean(error) || marcarError === true
    const clase = hayError ? "campo-modal con-error" : "campo-modal"
    return (
        <div className={clase}>
            <label htmlFor={id}>{etiqueta}</label>
            <div className="campo-modal-caja">
                <input
                    id={id}
                    type={tipo}
                    required
                    value={valor}
                    placeholder={placeholder}
                    autoComplete={autoComplete}
                    readOnly={soloLectura}
                    onChange={(evento) => onCambiar(evento.target.value)}
                    // aria-invalid y aria-describedby: el lector de pantalla avisa que hay error y lo lee
                    aria-invalid={hayError ? true : undefined}
                    aria-describedby={error ? id + "-error" : undefined}
                />
            </div>
            {error && <p id={id + "-error"} className="campo-modal-error">{iconoError ? "⚠ " : ""}{error}</p>}
        </div>
    )
}

type CampoContrasenaProps = {
    id: string
    etiqueta: string
    valor: string
    onCambiar: (valor: string) => void
    autoComplete: string   // "current-password" para ingresar, "new-password" para crear
    placeholder?: string   // si no se pasa, se ven puntitos "••••••••"
    error?: string
    marcarError?: boolean  // true = borde rojo aunque el mensaje vaya en otro lado
    iconoError?: boolean   // false = el mensaje de error va sin "⚠" (así está en el panel de administración)
    obligatorio?: boolean  // false = se puede dejar vacío (ej: "Nueva contraseña" al editar un usuario)
}

function CampoContrasena({ id, etiqueta, valor, onCambiar, autoComplete, placeholder = "••••••••", error, marcarError, iconoError = true, obligatorio = true }: CampoContrasenaProps) {
    // true = se ve la contraseña, false = se ve con puntitos.
    const [visible, setVisible] = useState(false)
    const hayError = Boolean(error) || marcarError === true
    const clase = hayError ? "campo-modal con-error" : "campo-modal"
    return (
        <div className={clase}>
            <label htmlFor={id}>{etiqueta}</label>
            <div className="campo-modal-caja">
                <input
                    id={id}
                    type={visible ? "text" : "password"}
                    required={obligatorio}
                    value={valor}
                    placeholder={placeholder}
                    autoComplete={autoComplete}
                    onChange={(evento) => onCambiar(evento.target.value)}
                    aria-invalid={hayError ? true : undefined}
                    aria-describedby={error ? id + "-error" : undefined}
                />
                {/* Ojo abierto = "ver contraseña". Ojo tachado = "ocultarla" (igual que en el Figma). */}
                <button
                    type="button"
                    className="boton-ver-contrasena"
                    aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
                    onClick={() => setVisible(!visible)}
                >
                    <img src={visible ? iconoOcultar : iconoVer} alt="" width="20" height="20" />
                </button>
            </div>
            {error && <p id={id + "-error"} className="campo-modal-error">{iconoError ? "⚠ " : ""}{error}</p>}
        </div>
    )
}

type CampoSelectProps = {
    id: string
    etiqueta: string
    valor: string                        // el value de la opción elegida ("" = ninguna)
    onCambiar: (valor: string) => void
    error?: string
    deshabilitado?: boolean              // true = se ve pero no se puede cambiar (ej: tu propio rol)
    marcarError?: boolean                // true = borde rojo aunque el mensaje vaya en otro lado
    idError?: string                     // id del mensaje de error cuando va en otro lado (para el lector de pantalla)
    children: React.ReactNode            // las <option> van entre <CampoSelect> y </CampoSelect>
}

// Menú desplegable con el mismo aspecto que los otros campos (Figma "Dropdown selector desktop").
// Los mensajes de error van sin "⚠" (así están en el panel de administración).
function CampoSelect({ id, etiqueta, valor, onCambiar, error, deshabilitado, marcarError, idError, children }: CampoSelectProps) {
    const hayError = Boolean(error) || marcarError === true
    // A qué mensaje de error apunta: el suyo, el de otro lado (idError) o ninguno.
    let describidoPor: string | undefined = undefined
    if (error) {
        describidoPor = id + "-error"
    } else if (marcarError && idError) {
        describidoPor = idError
    }
    const clase = hayError ? "campo-modal con-error" : "campo-modal"
    return (
        <div className={clase}>
            <label htmlFor={id}>{etiqueta}</label>
            <div className="campo-modal-caja">
                <select
                    id={id}
                    value={valor}
                    disabled={deshabilitado}
                    onChange={(evento) => onCambiar(evento.target.value)}
                    aria-invalid={hayError ? true : undefined}
                    aria-describedby={describidoPor}
                >
                    {children}
                </select>
            </div>
            {error && <p id={id + "-error"} className="campo-modal-error">{error}</p>}
        </div>
    )
}

type CampoFechaNacimientoProps = {
    id: string                           // los 3 menús se llaman id + "-dia", id + "-mes" e id + "-anio"
    dia: string                          // "" = todavía no elige
    mes: string
    anio: string
    onCambiar: (campo: "dia" | "mes" | "anio", valor: string) => void
    error?: string                       // un solo mensaje para los 3 menús, debajo de la fila
}

// Fecha de nacimiento con 3 menús: Día, Mes y Año (Figma "8.7 Completa tu perfil": "DD", "MM" y "AAAA").
// Si hay error, los 3 se ven en rojo y el mensaje va una sola vez, debajo.
function CampoFechaNacimiento({ id, dia, mes, anio, onCambiar, error }: CampoFechaNacimientoProps) {
    const hayError = Boolean(error)
    const idError = id + "-error"
    return (
        // role="group" + aria-label: el lector de pantalla anuncia que los 3 menús son una sola fecha
        <div className="campo-fecha-nacimiento" role="group" aria-label="Fecha de nacimiento">
            <div className="fila-fecha-nacimiento">
                <CampoSelect id={id + "-dia"} etiqueta="Día de nacimiento" valor={dia}
                  onCambiar={(valor) => onCambiar("dia", valor)} marcarError={hayError} idError={idError}>
                    <option value="">DD</option>
                    {DIAS.map((numero) => (
                        <option key={numero} value={numero}>{numero}</option>
                    ))}
                </CampoSelect>
                <CampoSelect id={id + "-mes"} etiqueta="Mes" valor={mes}
                  onCambiar={(valor) => onCambiar("mes", valor)} marcarError={hayError} idError={idError}>
                    <option value="">MM</option>
                    {MESES.map((opcion) => (
                        <option key={opcion.valor} value={opcion.valor}>{opcion.texto}</option>
                    ))}
                </CampoSelect>
                <CampoSelect id={id + "-anio"} etiqueta="Año" valor={anio}
                  onCambiar={(valor) => onCambiar("anio", valor)} marcarError={hayError} idError={idError}>
                    <option value="">AAAA</option>
                    {aniosNacimiento().map((numero) => (
                        <option key={numero} value={numero}>{numero}</option>
                    ))}
                </CampoSelect>
            </div>
            {error && <p id={idError} className="campo-modal-error">{error}</p>}
        </div>
    )
}

export { CampoTexto, CampoContrasena, CampoSelect, CampoFechaNacimiento }
