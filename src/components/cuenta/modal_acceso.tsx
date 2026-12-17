// RESUMEN: modal (ventana encima de la página) para Iniciar sesión, Crear cuenta, Completa tu perfil,
// Recuperar contraseña y "Revisa tu correo" (Figma "Wireframes finales", Flujo 8: pantallas 8.1 a 8.7),
// más "Crea tu nueva contraseña" (código del correo + contraseña nueva; no está en el Figma, llegó con backend).
// Crear cuenta tiene 2 pasos: "Crear cuenta" (nombre, email y contraseña) y "Completa tu perfil"
// (RUT, teléfono y fecha de nacimiento). El modal guarda lo del paso 1 mientras se completa el paso 2.
// Lo abren el ícono de usuario del header, la tarjeta AccesoCuenta (Checkout y Mi cuenta)
// y los modales que piden sesión (favoritos y suscripción).
import { useEffect, useRef, useState } from "react"
import { pedirRecuperacionPassword } from "../../datos/api"
import type { Usuario } from "../../datos/usuario"
import { IniciarSesion } from "./iniciar_sesion"
import { CrearCuenta } from "./crear_cuenta"
import { CompletarPerfil } from "./completar_perfil"
import { cuentaVacia, perfilVacio } from "../../datos/registro"
import type { DatosCuenta, FormularioPerfil } from "../../datos/registro"
import { RecuperarPassword } from "./recuperar_password"
import { NuevaContrasena } from "./nueva_contrasena"
import iconoCerrar from "../../assets/iconos/cerrar.svg"
import iconoFacebook from "../../assets/iconos/facebook-social.svg"
import iconoCorreoEnviado from "../../assets/iconos/correo-enviado.svg"
import "../estilos/estilos.css"
import "./modal_acceso.css"

// Las 6 pantallas que puede mostrar el modal.
// "nueva" = escribir el código del correo y la contraseña nueva (no está en el Figma: llegó con backend).
type Pantalla = "ingresar" | "crear" | "perfil" | "recuperar" | "enviado" | "nueva"

// Título y descripción de cada pantalla. Así el JSX de abajo queda más corto.
// Los textos son los del Figma.
const textos = {
    ingresar: { titulo: "Te damos la bienvenida", descripcion: "Ingresa para ver tus pedidos y tu suscripción." },
    crear: { titulo: "Crea tu cuenta", descripcion: "Guarda tus datos para comprar más rápido y seguir tus pedidos y tu suscripción." },
    perfil: { titulo: "Completa tu perfil", descripcion: "Con estos datos podemos despachar tus pedidos. Puedes cambiarlos cuando quieras en Mis datos." },
    recuperar: { titulo: "Recuperar contraseña", descripcion: "Ingresa el email de tu cuenta y te enviaremos un código para crear una nueva contraseña." },
    enviado: { titulo: "Revisa tu correo", descripcion: "" },   // esta descripción se arma abajo con el email
    nueva: { titulo: "Crea tu nueva contraseña", descripcion: "Pega el código que te enviamos por correo y elige tu contraseña nueva." },
}

type ModalAccesoProps = {
    pantallaInicial: Pantalla                       // con qué pantalla abrir: "ingresar" o "crear"
    onCerrar: () => void                            // se llama con la X, la tecla Esc o al hacer clic afuera
    onSesionIniciada: (usuario: Usuario) => void    // le entrega el usuario a App
}

function ModalAcceso({ pantallaInicial, onCerrar, onSesionIniciada }: ModalAccesoProps) {
    const [pantalla, setPantalla] = useState<Pantalla>(pantallaInicial)
    // Email al que mandamos el código de recuperación (se muestra en "Revisa tu correo").
    const [emailRecuperacion, setEmailRecuperacion] = useState("")
    // Aviso chico debajo de los botones (ej: "Te enviamos un nuevo código"). "" = nada.
    const [aviso, setAviso] = useState("")
    // Lo que escribió en el paso 1 de Crear cuenta (se usa en el paso 2 y al volver).
    const [datosCuenta, setDatosCuenta] = useState<DatosCuenta>(cuentaVacia)
    // Lo que escribió en el paso 2 (así no se borra si vuelve al paso 1 y regresa).
    const [datosPerfil, setDatosPerfil] = useState<FormularioPerfil>(perfilVacio)
    // Error del email que se muestra al volver al paso 1 (ej: la API dijo que ya tiene cuenta).
    const [errorEmailCuenta, setErrorEmailCuenta] = useState("")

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

    // "Reenviar código" en la pantalla "Revisa tu correo".
    async function reenviarCodigo() {
        setAviso("Enviando...")
        try {
            await pedirRecuperacionPassword(emailRecuperacion)
            setAviso("Te enviamos un nuevo código.")
        } catch (error) {
            setAviso(error instanceof Error ? error.message : String(error))
        }
    }

    const titulo = textos[pantalla].titulo
    let descripcion = textos[pantalla].descripcion
    if (pantalla === "enviado") {
        // La API no dice si el email tiene cuenta (por seguridad), por eso el "Si ... tiene una cuenta".
        descripcion = "Si " + emailRecuperacion + " tiene una cuenta, te enviamos un código para crear una nueva contraseña. Dura 15 minutos. Si no lo ves, revisa tu carpeta de spam."
    }
    // Las pestañas y los botones sociales solo van en "Iniciar sesión" y "Crear cuenta".
    const conPestanas = pantalla === "ingresar" || pantalla === "crear"
    // "Completa tu perfil" es más ancho en el Figma (560px en vez de 480px): tiene 3 menús en una fila.
    let claseModal = "modal-acceso"
    if (pantalla === "perfil") {
        claseModal = "modal-acceso modal-perfil"
    }

    return (
        <dialog
            ref={refDialogo}
            className={claseModal}
            aria-labelledby="modal-acceso-titulo"
            // onClose: el navegador lo llama al apretar Esc. Le avisamos a quien abrió el modal.
            onClose={onCerrar}
            onClick={clicEnDialogo}
        >
          <div className="modal-acceso-interior">
            {/* Encabezado: título + botón cerrar (X) */}
            <div className="modal-acceso-encabezado">
              <h2 id="modal-acceso-titulo" className="modal-acceso-titulo">{titulo}</h2>
              <button type="button" className="boton-cerrar-modal" aria-label="Cerrar" onClick={onCerrar}>
                <img src={iconoCerrar} alt="" width="24" height="24" />
              </button>
            </div>
            {/* La descripción va debajo del encabezado para usar todo el ancho del modal (como en el Figma) */}
            <p className="modal-acceso-descripcion">{descripcion}</p>

            {conPestanas && (
              // En el Figma, pestañas, botones sociales, divisor y formulario van más juntos (16px):
              // por eso los agrupamos en "modal-acceso-contenido".
              <div className="modal-acceso-contenido">
                {/* Pestañas tipo "píldora" para cambiar entre los dos formularios (Figma: "Tabs de acceso desktop").
                    role="tablist"/"tab" y aria-selected: el lector de pantalla las anuncia como pestañas. */}
                <div className="pestanas-acceso" role="tablist" aria-label="Tipo de acceso">
                  <button type="button" role="tab" aria-selected={pantalla === "ingresar"}
                    className={pantalla === "ingresar" ? "pestana-acceso activa" : "pestana-acceso"}
                    onClick={() => irA("ingresar")}>Iniciar sesión</button>
                  <button type="button" role="tab" aria-selected={pantalla === "crear"}
                    className={pantalla === "crear" ? "pestana-acceso activa" : "pestana-acceso"}
                    onClick={() => irA("crear")}>Crear cuenta</button>
                </div>

                {/* Figma: "Botón social", uno debajo del otro. En el diseño la "G" es una letra naranja, no una imagen. */}
                <div className="botones-sociales-modal">
                  <button type="button" className="boton-social" onClick={() => avisarRedSocial("Google")}>
                    <span className="letra-google" aria-hidden="true">G</span>
                    Continuar con Google
                  </button>
                  <button type="button" className="boton-social" onClick={() => avisarRedSocial("Facebook")}>
                    <img src={iconoFacebook} alt="" width="20" height="20" />
                    Continuar con Facebook
                  </button>
                </div>
                {/* role="status": el lector de pantalla lee el aviso cuando aparece */}
                {aviso && <p className="aviso-modal" role="status">{aviso}</p>}

                {/* Figma: "Divisor con texto" */}
                <div className="divisor-texto"><span>O con email</span></div>

                {/* El formulario cambia según la pestaña elegida */}
                {pantalla === "ingresar" && (
                  <IniciarSesion onSesionIniciada={onSesionIniciada} onOlvidePassword={() => irA("recuperar")}></IniciarSesion>
                )}
                {pantalla === "crear" && (
                  <CrearCuenta
                    datosIniciales={datosCuenta}
                    errorEmailInicial={errorEmailCuenta}
                    onContinuar={(datos) => { setDatosCuenta(datos); setErrorEmailCuenta(""); irA("perfil") }}
                  ></CrearCuenta>
                )}
              </div>
            )}
            {pantalla === "perfil" && (
              <CompletarPerfil
                cuenta={datosCuenta}
                perfilInicial={datosPerfil}
                onVolver={(perfil) => { setDatosPerfil(perfil); irA("crear") }}
                onEmailRepetido={(perfil) => {
                    setDatosPerfil(perfil)
                    setErrorEmailCuenta("Este email ya tiene una cuenta. Inicia sesión o usa otro email.")
                    irA("crear")
                }}
                onCuentaCreada={onSesionIniciada}
              ></CompletarPerfil>
            )}
            {pantalla === "recuperar" && (
              <RecuperarPassword
                onCodigoEnviado={(email) => { setEmailRecuperacion(email); irA("enviado") }}
                onVolver={() => irA("ingresar")}
              ></RecuperarPassword>
            )}
            {pantalla === "enviado" && (
              <>
                {/* Círculo verde claro con el sobre (Figma: ícono "mail-check"). Es decorativo: alt="" */}
                <div className="icono-correo-enviado">
                  <img src={iconoCorreoEnviado} alt="" width="32" height="32" />
                </div>
                <button type="button" className="boton boton-primario boton-bloque boton-modal" onClick={() => irA("nueva")}>
                  Ingresar el código
                </button>
                <button type="button" className="enlace-texto boton-como-enlace enlace-modal enlace-centrado" onClick={reenviarCodigo}>
                  ¿No te llegó? Reenviar código
                </button>
                {aviso && <p className="aviso-modal" role="status">{aviso}</p>}
              </>
            )}
            {pantalla === "nueva" && (
              <NuevaContrasena
                // Listo: vuelve a "Iniciar sesión" con un aviso (setAviso va después de irA, que lo borra).
                onCambiada={() => { irA("ingresar"); setAviso("Tu contraseña se cambió. Ya puedes iniciar sesión.") }}
                onPedirOtroCodigo={() => irA("recuperar")}
              ></NuevaContrasena>
            )}
          </div>
        </dialog>
    )
}

export {ModalAcceso}
export type {Pantalla}
