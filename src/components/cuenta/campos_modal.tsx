// RESUMEN: los campos de los formularios del modal de acceso (Figma: "Input texto" y "Contraseña").
// Cada campo tiene etiqueta, caja y, si hay error, el borde y el texto en rojo con un "⚠".
// Los usan Iniciar sesión, Crear cuenta y Recuperar contraseña, y el paso Datos del checkout.
import { useState } from "react"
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
}

function CampoTexto({ id, etiqueta, tipo, valor, onCambiar, placeholder, autoComplete, error, marcarError, iconoError = true }: CampoTextoProps) {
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
}

function CampoContrasena({ id, etiqueta, valor, onCambiar, autoComplete, placeholder = "••••••••", error, marcarError }: CampoContrasenaProps) {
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
                    required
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
            {error && <p id={id + "-error"} className="campo-modal-error">⚠ {error}</p>}
        </div>
    )
}

export { CampoTexto, CampoContrasena }
