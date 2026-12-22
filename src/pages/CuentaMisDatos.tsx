// RESUMEN: página "Mi cuenta → Mis datos" (/cuenta/mis-datos), según el Figma "C6. Mi cuenta: Mis datos".
// Pide a la API los datos de quien inició sesión (GET /usuarios/me) y muestra Nombre, Email y Teléfono.
// Si la cuenta tiene RUT, también lo muestra (Figma C6: Nombre, Email, Teléfono y RUT).
// "Editar datos" abre un formulario para cambiar nombre, apellido y teléfono, y "Cambiar contraseña"
// otro para la contraseña; los dos guardan con PATCH /usuarios/me.
// "Direcciones de entrega" (Figma C6): lista con lápiz para editar y "+ Agregar dirección".
// Las direcciones viven en la API (/direcciones): App las pide al iniciar sesión y las guarda/borra;
// aquí solo esperamos a que termine para cerrar el formulario y mostrar el aviso.
// Mientras carga muestra un esqueleto (Figma "C6.0"). Sin sesión muestra el ingreso.
// Arriba va la "Foto de perfil" (Figma C6): círculo con la foto y "Cambiar foto" (POST /usuarios/me/imagen).
// El Figma también tiene métodos de pago, pero la API no los guarda por cuenta, así que NO los mostramos
// (no inventamos datos). Tampoco se guardan en el navegador: los datos de tarjetas nunca se guardan.

// useState: para recordar lo que llega de la API. useEffect: para pedirlo al abrir la página.
import { useEffect, useState } from "react"
import { MenuLateral } from "../components/cuenta/menu_lateral"         // menú de la izquierda
import { AccesoCuenta } from "../components/cuenta/acceso_cuenta"       // "Crear cuenta" o "Iniciar sesión"
import { EditarDatos } from "../components/cuenta/editar_datos"         // formulario "Editar datos"
import { CambiarContrasena } from "../components/cuenta/cambiar_contrasena" // formulario "Cambiar contraseña"
import { DireccionesEntrega } from "../components/cuenta/direcciones_entrega" // "Direcciones de entrega"
import { FotoPerfil } from "../components/cuenta/foto_perfil"         // "Foto de perfil"
import { Footer } from "../components/footer/footer"                     // pie de página
import "../components/cuenta/cuenta.css"
import "../components/esqueleto/esqueleto.css"
import iconoEditar from "../assets/iconos/editar.svg"
import { pedirMiPerfil, MENSAJE_SESION_EXPIRADA } from "../datos/api"
import type { UsuarioApi } from "../datos/api"
import { formatoTelefono, formatoRut } from "../datos/mis_datos"
import type { Usuario } from "../datos/usuario"
import type { DireccionGuardada, FormularioDireccionCuenta } from "../datos/direcciones"

type CuentaMisDatosProps = {
    usuario: Usuario | null                          // null = nadie ha iniciado sesión
    onCuentaCreada: (usuario: Usuario) => void       // guarda el usuario en App al ingresar
    onActualizarUsuario: (usuario: Usuario) => void  // guarda en App el nombre nuevo (para el saludo)
    onCerrarSesion: () => void
    direcciones: DireccionGuardada[]                                // las direcciones de esta cuenta
    cargandoDirecciones: boolean                                    // true = todavía no llegan de la API
    errorDirecciones: string                                        // "" = sin error
    onGuardarDireccion: (datos: FormularioDireccionCuenta, id: number) => Promise<void> // id = 0 → nueva; otro → la edita
    onEliminarDireccion: (id: number) => Promise<void>
}

function CuentaMisDatos({ usuario, onCuentaCreada, onActualizarUsuario, onCerrarSesion, direcciones, cargandoDirecciones, errorDirecciones, onGuardarDireccion, onEliminarDireccion }: CuentaMisDatosProps) {
    // Los datos que llegan de la API (null = todavía no llegan).
    const [perfil, setPerfil] = useState<UsuarioApi | null>(null)
    // Mensaje si la API falla ("" = sin error).
    const [error, setError] = useState("")
    // Qué formulario está abierto: "" = ninguno, "datos" = Editar datos, "contrasena" = Cambiar contraseña,
    // "direccion-nueva" = Agregar dirección, "direccion-" + id = editar esa dirección (ej: "direccion-1734567890").
    const [formulario, setFormulario] = useState("")
    // Mensaje verde después de guardar ("" = ninguno).
    const [aviso, setAviso] = useState("")

    // El token de quien inició sesión ("" si nadie).
    const token = usuario ? usuario.token : ""

    // Pedimos los datos al abrir la página. [token] al final: si cambia (ej: vuelve a iniciar sesión),
    // los pedimos de nuevo.
    useEffect(() => {
        // Sin sesión no hay nada que pedir.
        if (token === "") {
            return
        }
        async function cargarPerfil() {
            try {
                const datos = await pedirMiPerfil(token)
                setPerfil(datos)
                setError("")
            } catch (error) {
                console.error("Error:", error)
                setError(error instanceof Error ? error.message : "No pudimos cargar tus datos.")
            }
        }
        cargarPerfil()
    }, [token])

    // Sin sesión: en vez de los datos mostramos el ingreso (igual que "Mi cuenta").
    if (!usuario) {
        return (
            <>
            <main className="contenedor contenedor-principal-centrado">
              <AccesoCuenta titulo="Inicia sesión para ver tus datos" modoInicial="ingresar" onCuentaCreada={onCuentaCreada}></AccesoCuenta>
            </main>
            <Footer></Footer>
            </>
        )
    }

    // Cargando = todavía no llegan los datos y tampoco hubo error.
    const cargando = perfil === null && error === ""

    // Se llama cuando "Editar datos" guardó bien: mostramos los datos nuevos y avisamos.
    function datosGuardados(perfilNuevo: UsuarioApi) {
        setPerfil(perfilNuevo)
        setFormulario("")
        setAviso("Tus datos se guardaron.")
        // También los guardamos en App, así el saludo "Hola, ..." muestra el nombre nuevo.
        // "...usuario" copia todo (email, rol, token) y cambiamos solo nombre y apellido.
        if (usuario) {
            onActualizarUsuario({ ...usuario, nombre: perfilNuevo.nombre, apellido: perfilNuevo.apellido })
        }
    }

    // Se llama cuando "Cambiar foto" subió bien la foto: mostramos la nueva y avisamos.
    function fotoCambiada(perfilNuevo: UsuarioApi) {
        setPerfil(perfilNuevo)
        setAviso("Actualizamos tu foto de perfil.")
    }

    // Se llama cuando "Cambiar contraseña" guardó bien.
    function contrasenaCambiada() {
        setFormulario("")
        setAviso("Tu contraseña se cambió. Úsala la próxima vez que inicies sesión.")
    }

    // Se llama al guardar una dirección (nueva o editada). "await" espera a la API:
    // si falla, el error sigue hacia el formulario (que lo muestra) y no cerramos nada.
    async function direccionGuardada(datos: FormularioDireccionCuenta, id: number) {
        await onGuardarDireccion(datos, id)
        setFormulario("")
        setAviso(id === 0 ? "Agregamos tu dirección." : "Tu dirección se guardó.")
    }

    // Se llama al apretar "Eliminar dirección".
    async function direccionEliminada(id: number) {
        await onEliminarDireccion(id)
        setFormulario("")
        setAviso("Eliminamos la dirección.")
    }

    // Abre un formulario (y borra el aviso anterior).
    function abrirFormulario(cual: string) {
        setFormulario(cual)
        setAviso("")
    }

    return (
        <>
        <main className="contenedor contenedor-perfil">
          <MenuLateral paginaActual="datos" usuario={usuario} onCerrarSesion={onCerrarSesion}></MenuLateral>

          <section className="panel-contenido panel-mis-datos">
            <h1>Mis datos</h1>

            {/* role="status": el lector de pantalla lee el aviso apenas aparece */}
            {aviso !== "" && <p className="aviso-accion" role="status">{aviso}</p>}

            {/* 1) Cargando: piezas grises con la forma de la página (Figma "C6.0"):
                   Datos personales (tarjeta con 4 datos + botón), Direcciones (2 filas + enlace)
                   y el botón de la contraseña. Arriba, el círculo de la foto. Sin medios de pago: la página real no los tiene. */}
            {cargando && (
              <>
                <div className="foto-perfil" aria-hidden="true">
                  <span className="esqueleto esqueleto-circulo esqueleto-foto-perfil"></span>
                  <div className="datos-foto-perfil">
                    <span className="esqueleto esqueleto-linea" style={{ width: "110px" }}></span>
                    <span className="esqueleto esqueleto-boton-mis-datos" style={{ width: "140px" }}></span>
                  </div>
                </div>
                <div className="seccion-mis-datos" aria-busy="true" aria-label="Cargando tus datos">
                  <span className="esqueleto esqueleto-linea" style={{ width: "128px" }}></span>
                  <div className="tarjeta-mis-datos grilla-datos-personales">
                    {/* 4 datos, cada uno con 2 líneas: la etiqueta y el valor */}
                    {[0, 1, 2, 3].map((numero) => (
                      <div key={numero} className="esqueleto-lineas">
                        <span className="esqueleto esqueleto-linea" style={{ width: "30%" }}></span>
                        <span className="esqueleto esqueleto-linea" style={{ width: "75%" }}></span>
                      </div>
                    ))}
                  </div>
                  <span className="esqueleto esqueleto-boton-mis-datos" style={{ width: "152px" }}></span>
                </div>

                <div className="seccion-mis-datos">
                  <span className="esqueleto esqueleto-linea" style={{ width: "170px" }}></span>
                  <div className="lista-direcciones">
                    {/* 2 filas: círculo del pin · línea de la dirección · círculo del lápiz */}
                    {[0, 1].map((numero) => (
                      <div key={numero} className="item-direccion">
                        <span className="esqueleto esqueleto-circulo"></span>
                        <span className="esqueleto esqueleto-linea" style={{ flexGrow: 1 }}></span>
                        <span className="esqueleto esqueleto-circulo"></span>
                      </div>
                    ))}
                  </div>
                  <span className="esqueleto esqueleto-linea" style={{ width: "160px" }}></span>
                </div>

                <div className="seccion-mis-datos seccion-contrasena">
                  <span className="esqueleto esqueleto-boton-mis-datos" style={{ width: "192px" }}></span>
                </div>
              </>
            )}

            {/* 2) La sesión venció: ofrecemos volver a iniciar sesión.
                   onCerrarSesion borra el usuario y esta página pasa a mostrar el ingreso. */}
            {error === MENSAJE_SESION_EXPIRADA && (
              <div className="tarjeta-mis-datos aviso-sesion">
                <p>{error}</p>
                <button type="button" className="boton boton-primario" onClick={onCerrarSesion}>
                  Iniciar sesión de nuevo
                </button>
              </div>
            )}

            {/* 3) Otro error de la API */}
            {error !== "" && error !== MENSAJE_SESION_EXPIRADA && (
              <p className="texto-muted">{error}</p>
            )}

            {/* 4) Los datos */}
            {perfil && (
              <>
                <FotoPerfil perfil={perfil} token={token} onFotoCambiada={fotoCambiada}></FotoPerfil>

                <div className="seccion-mis-datos">
                  <h2 className="titulo-seccion-mis-datos">Datos personales</h2>

                  {/* Con el formulario abierto, reemplaza a la tarjeta de datos */}
                  {formulario === "datos" ? (
                    <EditarDatos
                      perfil={perfil}
                      token={token}
                      onGuardado={datosGuardados}
                      onCancelar={() => setFormulario("")}
                    ></EditarDatos>
                  ) : (
                    <>
                      <dl className="tarjeta-mis-datos grilla-datos-personales">
                        <div className="dato-personal">
                          <dt>Nombre</dt>
                          <dd>{perfil.nombre} {perfil.apellido}</dd>
                        </div>
                        <div className="dato-personal">
                          <dt>Email</dt>
                          <dd>{perfil.email}</dd>
                        </div>
                        <div className="dato-personal">
                          <dt>Teléfono</dt>
                          {/* El teléfono puede venir vacío (null) */}
                          <dd>{perfil.telefono ? formatoTelefono(perfil.telefono) : "Sin teléfono"}</dd>
                        </div>
                        {/* El RUT solo lo traen las cuentas creadas después de que la API lo agregó */}
                        {perfil.rut && (
                          <div className="dato-personal">
                            <dt>RUT</dt>
                            <dd>{formatoRut(perfil.rut)}</dd>
                          </div>
                        )}
                      </dl>
                      <button type="button" className="boton boton-secundario boton-mis-datos" onClick={() => abrirFormulario("datos")}>
                        <img src={iconoEditar} alt="" />
                        Editar datos
                      </button>
                    </>
                  )}
                </div>

                {/* Direcciones de entrega (guardadas en la API) */}
                <DireccionesEntrega
                  direcciones={direcciones}
                  cargando={cargandoDirecciones}
                  error={errorDirecciones}
                  abierto={formulario}
                  onAbrir={abrirFormulario}
                  onCerrar={() => setFormulario("")}
                  onGuardar={direccionGuardada}
                  onEliminar={direccionEliminada}
                ></DireccionesEntrega>

                {/* Contraseña: separada con una línea arriba (como en el Figma) */}
                <div className="seccion-mis-datos seccion-contrasena">
                  {formulario === "contrasena" ? (
                    <>
                      <h2 className="titulo-seccion-mis-datos">Cambiar contraseña</h2>
                      <CambiarContrasena
                        token={token}
                        onCambiada={contrasenaCambiada}
                        onCancelar={() => setFormulario("")}
                      ></CambiarContrasena>
                    </>
                  ) : (
                    <button type="button" className="boton boton-secundario boton-mis-datos" onClick={() => abrirFormulario("contrasena")}>
                      Cambiar contraseña
                    </button>
                  )}
                </div>
              </>
            )}
          </section>
        </main>
        <Footer></Footer>
        </>
    )
}

export { CuentaMisDatos }
