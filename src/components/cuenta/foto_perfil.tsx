// RESUMEN: bloque "Foto de perfil" de Mi cuenta → Mis datos (Figma C6, nodo "Foto de perfil").
// Muestra un círculo con la foto de la cuenta (o el ícono de persona si no tiene) y el botón "Cambiar foto".
// El botón es una <label> unida a un <input type="file"> escondido: al hacer clic se abre el buscador de archivos.
// Antes de subir revisamos el tipo (JPG, PNG o WEBP) y el peso (máximo 1 MB), igual que pide la API.
// Si sale bien, avisa a la página con el usuario actualizado (onFotoCambiada).

import { useState } from "react"
import { subirMiFoto, URL_BASE } from "../../datos/api"
import type { UsuarioApi } from "../../datos/api"
import iconoUsuario from "../../assets/iconos/usuario-perfil.svg"
import iconoCamara from "../../assets/iconos/camara-verde.svg"

// Tipos de archivo que acepta la API.
const TIPOS_ACEPTADOS = ["image/jpeg", "image/png", "image/webp"]
// 1 MB en bytes (1024 × 1024).
const PESO_MAXIMO = 1024 * 1024

type FotoPerfilProps = {
    perfil: UsuarioApi
    token: string
    onFotoCambiada: (perfilNuevo: UsuarioApi) => void
}

function FotoPerfil({ perfil, token, onFotoCambiada }: FotoPerfilProps) {
    // true mientras la foto se está subiendo (para desactivar el botón).
    const [subiendo, setSubiendo] = useState(false)
    // Mensaje rojo si algo falla ("" = sin error).
    const [error, setError] = useState("")

    // Se ejecuta cuando la persona elige un archivo.
    async function elegirFoto(evento: React.ChangeEvent<HTMLInputElement>) {
        const archivos = evento.target.files
        // Si cerró el buscador sin elegir nada, no hacemos nada.
        if (!archivos || archivos.length === 0) {
            return
        }
        const foto = archivos[0]
        // Vaciamos el input: así, si elige la misma foto otra vez, se vuelve a ejecutar.
        evento.target.value = ""

        if (!TIPOS_ACEPTADOS.includes(foto.type)) {
            setError("La foto debe ser JPG, PNG o WEBP.")
            return
        }
        if (foto.size > PESO_MAXIMO) {
            setError("La foto pesa más de 1 MB. Elige una más liviana.")
            return
        }

        setError("")
        setSubiendo(true)
        try {
            const perfilNuevo = await subirMiFoto(token, foto)
            onFotoCambiada(perfilNuevo)
        } catch (error) {
            console.error("Error:", error)
            setError(error instanceof Error ? error.message : "No pudimos cambiar tu foto.")
        }
        setSubiendo(false)
    }

    return (
        <div className="foto-perfil">
          {/* El círculo: la foto si la cuenta tiene una; si no, el ícono de persona */}
          <div className="circulo-foto-perfil">
            {perfil.imagen ? (
              <img src={URL_BASE + perfil.imagen} alt="Tu foto de perfil" className="imagen-foto-perfil" />
            ) : (
              <img src={iconoUsuario} alt="" width="32" height="32" />
            )}
          </div>

          <div className="datos-foto-perfil">
            <h2 className="titulo-seccion-mis-datos">Foto de perfil</h2>

            {/* sr-only: el input no se ve, pero sigue siendo alcanzable con el teclado (Tab) */}
            <input
              type="file"
              id="foto-perfil"
              className="sr-only"
              accept="image/jpeg,image/png,image/webp"
              disabled={subiendo}
              onChange={elegirFoto}
            />
            <label htmlFor="foto-perfil" className="boton boton-secundario boton-foto-perfil">
              <img src={iconoCamara} alt="" width="16" height="16" />
              {subiendo ? "Subiendo foto..." : "Cambiar foto"}
            </label>

            {error !== "" && <p className="error-foto-perfil" role="alert">{error}</p>}
          </div>
        </div>
    )
}

export { FotoPerfil }
