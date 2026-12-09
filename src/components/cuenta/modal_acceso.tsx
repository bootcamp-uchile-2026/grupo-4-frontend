// RESUMEN: modal (ventana encima de la página) para Iniciar sesión, Crear cuenta,
// Recuperar contraseña y "Revisa tu correo" (Figma: componente "Modal" del UI KIT).
// Lo abren el ícono de usuario del header y la tarjeta AccesoCuenta (Checkout, Suscripción y Mi cuenta).
import { useEffect, useRef, useState } from "react"
import { pedirRecuperacionPassword } from "../../datos/api"
import type { Usuario } from "../../datos/usuario"
import { IniciarSesion } from "./iniciar_sesion"
import { CrearCuenta } from "./crear_cuenta"
import { RecuperarPassword } from "./recuperar_password"
import iconoCerrar from "../../assets/iconos/cerrar.svg"
import "../estilos/estilos.css"
import "./modal_acceso.css"

// Las 4 pantallas que puede mostrar el modal.
type Pantalla = "ingresar" | "crear" | "recuperar" | "enviado"

// Título y descripción de cada pantalla. Así el JSX de abajo queda más corto.
const textos = {
    ingresar: { titulo: "Inicia sesión", descripcion: "Ingresa para ver tus pedidos, tu suscripción y comprar más rápido." },
    crear: { titulo: "Crea tu cuenta", descripcion: "Es gratis y te toma menos de un minuto." },
    recuperar: { titulo: "Recupera tu contraseña", descripcion: "Escribe tu email y te enviaremos un link para crear una contraseña nueva." },
    enviado: { titulo: "Revisa tu correo", descripcion: "" },   // esta descripción se arma abajo con el email
}

type ModalAccesoProps = {
    pantallaInicial: Pantalla                       // con qué pantalla abrir: "ingresar" o "crear"
    onCerrar: () => void                            // se llama con la X, la tecla Esc o al hacer clic afuera
    onSesionIniciada: (usuario: Usuario) => void    // le entrega el usuario a App
}

function ModalAcceso({ pantallaInicial, onCerrar, onSesionIniciada }: ModalAccesoProps) {
    const [pantalla, setPantalla] = useState<Pantalla>(pantallaInicial)
    // Email al que mandamos el link de recuperación (se muestra en "Revisa tu correo").
    const [emailRecuperacion, setEmailRecuperacion] = useState("")
    // Aviso chico debajo de los botones (ej: "Te enviamos un nuevo link"). "" = nada.
    const [aviso, setAviso] = useState("")

    // useRef nos da acceso directo al <dialog> del HTML para poder llamar a showModal().
    const refDialogo = useRef<HTMLDialogElement>(null)

    // Al aparecer el componente abrimos el <dialog> como "modal":
    // queda encima de todo, oscurece el fondo y la tecla Esc lo cierra (todo eso lo hace el navegador).
    useEffect(() => {
        const dialogo = refDialogo.current
        // "!dialogo.open": en modo desarrollo React corre esto 2 veces; abrirlo 2 veces da error.
        if (dialogo && !dialogo.open) {
            dialogo.showModal()
        }
    }, [])

    // Cambia de pantalla y borra el aviso de la pantalla anterior.
    function irA(nueva: Pantalla) {
        setPantalla(nueva)
        setAviso("")
    }

    // Clic en el fondo oscuro: el clic "cae" en el <dialog> mismo (no en su contenido), entonces cerramos.
    function clicEnDialogo(evento: React.MouseEvent<HTMLDialogElement>) {
        if (evento.target === evento.currentTarget) {
            onCerrar()
        }
    }

    // Los botones de Google y Facebook están en el diseño, pero la API todavía no los permite.
    function avisarRedSocial(red: string) {
        setAviso("Ingresar con " + red + " estará disponible pronto. Por ahora usa tu email.")
    }

    // "Reenviar link" en la pantalla "Revisa tu correo".
    async function reenviarLink() {
        setAviso("Enviando...")
        try {
            await pedirRecuperacionPassword(emailRecuperacion)
            setAviso("Te enviamos un nuevo link.")
        } catch (error) {
            setAviso(error instanceof Error ? error.message : String(error))
        }
    }

    const titulo = textos[pantalla].titulo
    let descripcion = textos[pantalla].descripcion
    if (pantalla === "enviado") {
        descripcion = "Te enviamos un link a " + emailRecuperacion + " para crear una contraseña nueva. Si no lo ves, revisa tu carpeta de spam."
    }
    // Las pestañas y los botones sociales solo van en "Iniciar sesión" y "Crear cuenta".
    const conPestanas = pantalla === "ingresar" || pantalla === "crear"

    return (
        <dialog
            ref={refDialogo}
            className="modal-acceso"
            aria-labelledby="modal-acceso-titulo"
            // onClose: el navegador lo llama al apretar Esc. Le avisamos a quien abrió el modal.
            onClose={onCerrar}
            onClick={clicEnDialogo}
        >
          <div className="modal-acceso-interior">
            {/* Encabezado: título + botón cerrar (X) */}
            <div className="modal-acceso-encabezado">
              <div className="modal-acceso-textos">
                <h2 id="modal-acceso-titulo" className="modal-acceso-titulo">{titulo}</h2>
                <p className="modal-acceso-descripcion">{descripcion}</p>
              </div>
              <button type="button" className="boton-cerrar-modal" aria-label="Cerrar" onClick={onCerrar}>
                <img src={iconoCerrar} alt="" width="24" height="24" />
              </button>
            </div>

            {conPestanas && (
              <>
                {/* Pestañas para cambiar entre los dos formularios.
                    role="tablist"/"tab" y aria-selected: el lector de pantalla las anuncia como pestañas. */}
                <div className="pestanas-acceso" role="tablist" aria-label="Tipo de acceso">
                  <button type="button" role="tab" aria-selected={pantalla === "ingresar"}
                    className={pantalla === "ingresar" ? "pestana-acceso activa" : "pestana-acceso"}
                    onClick={() => irA("ingresar")}>Iniciar sesión</button>
                  <button type="button" role="tab" aria-selected={pantalla === "crear"}
                    className={pantalla === "crear" ? "pestana-acceso activa" : "pestana-acceso"}
                    onClick={() => irA("crear")}>Crear cuenta</button>
                </div>

                <div className="botones-sociales-modal">
                  <button type="button" className="boton boton-secundario boton-bloque boton-social-modal"
                    onClick={() => avisarRedSocial("Google")}>Google</button>
                  <button type="button" className="boton boton-secundario boton-bloque boton-social-modal"
                    onClick={() => avisarRedSocial("Facebook")}>Facebook</button>
                </div>
                {/* role="status": el lector de pantalla lee el aviso cuando aparece */}
                {aviso && <p className="aviso-modal" role="status">{aviso}</p>}

                {/* Figma: "Divisor con texto" */}
                <div className="divisor-texto"><span>O con email</span></div>
              </>
            )}

            {/* La pantalla del medio cambia según "pantalla" */}
            {pantalla === "ingresar" && (
              <IniciarSesion onSesionIniciada={onSesionIniciada} onOlvidePassword={() => irA("recuperar")}></IniciarSesion>
            )}
            {pantalla === "crear" && (
              <CrearCuenta onCuentaCreada={onSesionIniciada} onIrAIniciarSesion={() => irA("ingresar")}></CrearCuenta>
            )}
            {pantalla === "recuperar" && (
              <RecuperarPassword
                onLinkEnviado={(email) => { setEmailRecuperacion(email); irA("enviado") }}
                onVolver={() => irA("ingresar")}
              ></RecuperarPassword>
            )}
            {pantalla === "enviado" && (
              <div className="formulario-modal">
                <button type="button" className="boton boton-primario boton-bloque boton-modal" onClick={() => irA("ingresar")}>
                  Volver a iniciar sesión
                </button>
                <p className="texto-legal-modal">
                  ¿No te llegó?{" "}
                  <button type="button" className="enlace-texto boton-como-enlace enlace-modal" onClick={reenviarLink}>Reenviar link</button>
                </p>
                {aviso && <p className="aviso-modal" role="status">{aviso}</p>}
              </div>
            )}
          </div>
        </dialog>
    )
}

export {ModalAcceso}
export type {Pantalla}
