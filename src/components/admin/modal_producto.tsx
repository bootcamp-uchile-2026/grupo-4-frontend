// RESUMEN: modal "Nuevo producto" / "Editar producto" del panel de administración
// (Figma A2.1 Nuevo, A2.2 Editar y A2.1b Error de validación).
// - Sin producto = lo crea con TODO en una sola petición: datos, stock y foto (POST /productos con FormData,
//   como lo pide la API desde dic 2026).
// - Con producto = lo edita (PATCH /productos/{id}) y después guarda el stock (PATCH o POST /stock)
//   y, si se eligió, la foto nueva (POST /productos/{id}/imagenes).
// - Antes de enviar revisa los campos con Zod (admin_productos.ts) y marca en rojo los que fallan.
// - El cuadro de la foto es el componente ZonaFoto (zona_foto.tsx).
// Diferencias con el Figma (por la API): "Formato o peso" no existe en la API, así que en su lugar
// va "Ingredientes", que la API pide obligatorio. Por lo mismo, "Descripción" también es obligatoria.
// Además va la casilla "Destacar en la tienda" (campo "destacado"): elige qué productos salen en el Home.
import { useEffect, useId, useRef, useState } from "react"
import { CampoTexto, CampoSelect } from "../cuenta/campos_modal"
import { ZonaFoto } from "./zona_foto"
import { URL_PRODUCTOS, fetchConLimite, leerMensajeError, fotoPrincipal, reemplazarImagen, guardarStock, crearConFotos } from "../../datos/api"
import type { ProductoApi, ProveedorApi, CategoriaApi } from "../../datos/api"
import { productoVacio, CONSERVACIONES, validarProducto } from "../../datos/admin_productos"
import type { FormularioProducto, ErroresProducto } from "../../datos/admin_productos"
import iconoCerrar from "../../assets/iconos/cerrar.svg"
import "../estilos/estilos.css"
import "../cuenta/modal_acceso.css"
import "./admin.css"

type ModalProductoProps = {
    producto: ProductoApi | null                 // null = "Nuevo producto"; si no, el que se edita
    proveedores: ProveedorApi[]                  // para el menú "Productor"
    categorias: CategoriaApi[]                   // para el menú "Categoría"
    token: string                                // la "pulsera" del ADMIN: sin ella la API responde 401
    onGuardado: (producto: ProductoApi, aviso: string) => void   // aviso = "" si todo salió bien
    onCerrar: () => void                         // la X, "Cancelar", la tecla Esc o un clic afuera
}

// Pasa un producto de la API al formulario (todo como texto, que es lo que usan los <input>).
// El stock ahora viene con el producto (campo "stock").
function formularioDesde(producto: ProductoApi | null): FormularioProducto {
    if (producto === null) {
        return productoVacio
    }
    return {
        nombre: producto.nombre,
        proveedorId: String(producto.proveedorId),
        categoriaId: String(producto.categoriaId),
        precio: String(producto.precio),
        descuento: String(producto.descuento),
        stock: String(producto.stock),
        tipoConservacion: producto.tipoConservacion,
        ingredientes: producto.ingredientes,
        descripcion: producto.descripcion,
        destacado: producto.destacado,
    }
}

function ModalProducto({ producto, proveedores, categorias, token, onGuardado, onCerrar }: ModalProductoProps) {
    const idTitulo = useId()      // une el <dialog> con su título
    const refDialogo = useRef<HTMLDialogElement>(null)

    const [formulario, setFormulario] = useState<FormularioProducto>(formularioDesde(producto))
    const [errores, setErrores] = useState<ErroresProducto>({})
    // La foto elegida desde el computador. null = no se elige foto nueva.
    // (File es el tipo que usa el navegador para un archivo. No está en los PDFs del curso.)
    const [foto, setFoto] = useState<File | null>(null)
    const [guardando, setGuardando] = useState(false)
    const [errorGeneral, setErrorGeneral] = useState("")

    // Abrimos el <dialog> como "modal" al aparecer (igual que los otros modales).
    useEffect(() => {
        const dialogo = refDialogo.current
        if (dialogo && !dialogo.open) {
            dialogo.showModal()
        }
    }, [])

    function clicEnDialogo(evento: React.MouseEvent<HTMLDialogElement>) {
        if (evento.target === evento.currentTarget) {
            onCerrar()
        }
    }

    // Cambia UN campo del formulario y deja los demás igual ({...formulario} copia todo).
    // [campo] entre corchetes = "el campo que diga esta variable" (nombre, precio...).
    function cambiarCampo(campo: keyof FormularioProducto, valor: string | boolean) {
        setFormulario({ ...formulario, [campo]: valor })
    }

    // Si la API respondió con error, lanza un Error con un texto claro (lo muestra el catch de guardar).
    async function revisarRespuesta(respuesta: Response) {
        if (respuesta.status === 401) {
            throw new Error("Tu sesión expiró. Cierra sesión y vuelve a ingresar para guardar.")
        }
        // 413 = "demasiado grande": la API acepta fotos de hasta 1 MB.
        if (respuesta.status === 413) {
            throw new Error("La foto pesa más de 1 MB. Elige una más liviana.")
        }
        if (!respuesta.ok) {
            throw new Error(await leerMensajeError(respuesta))
        }
    }

    async function guardar(evento: React.FormEvent<HTMLFormElement>) {
        evento.preventDefault()   // evita que el navegador recargue la página

        // 1) Revisamos los campos. Si hay errores, los mostramos y no llamamos a la API.
        const erroresNuevos = validarProducto(formulario)
        setErrores(erroresNuevos)
        // Object.keys da la lista de campos con error: si tiene alguno, paramos aquí.
        if (Object.keys(erroresNuevos).length > 0) {
            return
        }

        setGuardando(true)
        setErrorGeneral("")

        // 2) Lo que mandamos a la API: números con Number(), textos sin espacios en los bordes.
        const datos = {
            nombre: formulario.nombre.trim(),
            descripcion: formulario.descripcion.trim(),
            ingredientes: formulario.ingredientes.trim(),
            proveedorId: Number(formulario.proveedorId),
            categoriaId: Number(formulario.categoriaId),
            precio: Number(formulario.precio),
            descuento: Number(formulario.descuento),   // vacío → 0
            tipoConservacion: formulario.tipoConservacion,
            destacado: formulario.destacado,
        }

        try {
            let guardado: ProductoApi
            let aviso = ""
            if (producto === null) {
                // NUEVO: datos, stock y foto en una sola petición. FormData solo lleva textos,
                // por eso los números van con String() (la API los vuelve a convertir en números).
                const respuesta = await crearConFotos(URL_PRODUCTOS, {
                    nombre: datos.nombre,
                    descripcion: datos.descripcion,
                    ingredientes: datos.ingredientes,
                    proveedorId: String(datos.proveedorId),
                    categoriaId: String(datos.categoriaId),
                    precio: String(datos.precio),
                    descuento: String(datos.descuento),
                    tipoConservacion: datos.tipoConservacion,
                    destacado: String(datos.destacado),   // true → "true"
                    stock: formulario.stock.trim(),
                    stockMinimo: "0",      // el Figma no pide "stock mínimo"
                }, foto, token)
                await revisarRespuesta(respuesta)
                guardado = await respuesta.json()
            } else {
                // EDITAR: los datos con JSON (PATCH)...
                const respuesta = await fetchConLimite(URL_PRODUCTOS + "/" + producto.id, {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": "Bearer " + token,
                    },
                    body: JSON.stringify(datos),
                })
                await revisarRespuesta(respuesta)
                guardado = await respuesta.json()

                // ...y después el stock y la foto. Si fallan, el producto YA quedó guardado: solo avisamos.
                try {
                    await guardarStock(guardado.id, Number(formulario.stock), token)
                    guardado.stock = Number(formulario.stock)
                } catch (errorStock) {
                    console.error("Error al guardar el stock:", errorStock)
                    aviso = aviso + " Pero el stock no se pudo guardar."
                }
                if (foto) {
                    try {
                        // Sube la nueva y borra las anteriores (ver api.ts).
                        const resultado = await reemplazarImagen(URL_PRODUCTOS, producto, foto, token)
                        guardado.imagenes = [resultado.nueva]
                        aviso = aviso + resultado.aviso
                    } catch (errorDeFoto) {
                        console.error("Error al subir la foto:", errorDeFoto)
                        aviso = aviso + " Pero la foto no se pudo subir."
                    }
                }
            }

            onGuardado(guardado, aviso)   // la página cierra el modal y actualiza la tabla
        } catch (error) {
            console.error("Error:", error)
            // error.message es el texto del error; si no es un Error, lo pasamos a texto.
            if (error instanceof Error) {
                setErrorGeneral(error.message)
            } else {
                setErrorGeneral(String(error))
            }
        }
        setGuardando(false)
    }

    // Textos que cambian entre Nuevo y Editar (Figma A2.1 y A2.2).
    let titulo = "Nuevo producto"
    let descripcion = "Completa los datos del producto. Los campos con * son obligatorios."
    let textoBoton = "Guardar producto"
    if (producto !== null) {
        titulo = "Editar producto"
        descripcion = "Actualiza los datos de " + producto.nombre + "."
        textoBoton = "Guardar cambios"
    }
    // Si hay errores, la descripción pide revisarlos (Figma A2.1b).
    if (Object.keys(errores).length > 0) {
        descripcion = "Revisa los campos marcados en rojo antes de guardar."
    }

    // La foto que ya tiene el producto (al editar). "" = no tiene.
    let fotoActual = ""
    if (producto !== null) {
        fotoActual = fotoPrincipal(producto)
    }

    return (
        <dialog
            ref={refDialogo}
            className="modal-acceso modal-admin"
            aria-labelledby={idTitulo}
            onClose={onCerrar}
            onClick={clicEnDialogo}
        >
          {/* noValidate: los errores los mostramos nosotros (en rojo, como el Figma), no el navegador */}
          <form className="modal-acceso-interior" onSubmit={guardar} noValidate>
            <div className="modal-acceso-encabezado">
              <h2 id={idTitulo} className="modal-acceso-titulo">{titulo}</h2>
              <button type="button" className="boton-cerrar-modal" aria-label="Cerrar" onClick={onCerrar}>
                <img src={iconoCerrar} alt="" width="24" height="24" />
              </button>
            </div>

            <p className="modal-acceso-descripcion">{descripcion}</p>

            <div className="formulario-modal">
              {/* Cuadro punteado para la foto: se puede soltar una foto encima o elegirla con el botón */}
              <ZonaFoto
                titulo="Foto del producto"
                texto="Arrastra una imagen o selecciónala · JPG o PNG, mínimo 800 × 800 px"
                fotoActual={fotoActual}
                foto={foto}
                onElegir={setFoto}
              ></ZonaFoto>

              <CampoTexto id="producto-nombre" etiqueta="Nombre del producto *" tipo="text"
                valor={formulario.nombre} onCambiar={(valor) => cambiarCampo("nombre", valor)}
                placeholder="Ej: Queso maduro Don Pedro" error={errores.nombre} iconoError={false} />

              <div className="fila-campos-modal">
                <CampoSelect id="producto-productor" etiqueta="Productor *"
                  valor={formulario.proveedorId} onCambiar={(valor) => cambiarCampo("proveedorId", valor)}
                  error={errores.proveedorId}>
                  <option value="">Selecciona un productor</option>
                  {proveedores.map((proveedor) => (
                    <option key={proveedor.id} value={proveedor.id}>{proveedor.nombre}</option>
                  ))}
                </CampoSelect>
                <CampoSelect id="producto-categoria" etiqueta="Categoría *"
                  valor={formulario.categoriaId} onCambiar={(valor) => cambiarCampo("categoriaId", valor)}
                  error={errores.categoriaId}>
                  <option value="">Selecciona una categoría</option>
                  {categorias.map((categoria) => (
                    <option key={categoria.id} value={categoria.id}>{categoria.nombre}</option>
                  ))}
                </CampoSelect>
              </div>

              {/* Precio, Descuento y Stock: 3 columnas */}
              <div className="fila-campos-modal fila-tres-campos">
                <CampoTexto id="producto-precio" etiqueta="Precio *" tipo="number"
                  valor={formulario.precio} onCambiar={(valor) => cambiarCampo("precio", valor)}
                  placeholder="$0" error={errores.precio} iconoError={false} />
                <CampoTexto id="producto-descuento" etiqueta="Descuento (%)" tipo="number"
                  valor={formulario.descuento} onCambiar={(valor) => cambiarCampo("descuento", valor)}
                  placeholder="0" error={errores.descuento} iconoError={false} />
                <CampoTexto id="producto-stock" etiqueta="Stock disponible *" tipo="number"
                  valor={formulario.stock} onCambiar={(valor) => cambiarCampo("stock", valor)}
                  placeholder="0" error={errores.stock} iconoError={false} />
              </div>

              <div className="fila-campos-modal">
                <CampoSelect id="producto-conservacion" etiqueta="Conservación *"
                  valor={formulario.tipoConservacion} onCambiar={(valor) => cambiarCampo("tipoConservacion", valor)}
                  error={errores.tipoConservacion}>
                  <option value="">Ambiente o refrigerado</option>
                  {CONSERVACIONES.map((conservacion) => (
                    <option key={conservacion} value={conservacion}>{conservacion}</option>
                  ))}
                </CampoSelect>
                {/* En el Figma aquí va "Formato o peso", pero la API no tiene ese dato y sí pide Ingredientes */}
                <CampoTexto id="producto-ingredientes" etiqueta="Ingredientes *" tipo="text"
                  valor={formulario.ingredientes} onCambiar={(valor) => cambiarCampo("ingredientes", valor)}
                  placeholder="Ej: Leche, sal y cuajo" error={errores.ingredientes} iconoError={false} />
              </div>

              <CampoTexto id="producto-descripcion" etiqueta="Descripción *" tipo="text"
                valor={formulario.descripcion} onCambiar={(valor) => cambiarCampo("descripcion", valor)}
                placeholder="Cuenta cómo se elabora, su sabor y cómo disfrutarlo" error={errores.descripcion} iconoError={false} />

              {/* Casilla (mismo diseño que la de Términos en Crear cuenta). Los destacados salen en el Home. */}
              <label className="casilla-modal">
                <input
                  id="producto-destacado"
                  type="checkbox"
                  checked={formulario.destacado}
                  onChange={(evento) => cambiarCampo("destacado", evento.target.checked)}
                />
                Destacar en la tienda (sale en "Productos destacados" del inicio)
              </label>
            </div>

            {/* Error de la API (ej: sesión vencida). role="alert": el lector de pantalla lo lee apenas aparece. */}
            {errorGeneral && <p className="mensaje-error-modal" role="alert">{errorGeneral}</p>}

            <div className="acciones-modal-admin">
              <button type="button" className="boton boton-secundario boton-modal" onClick={onCerrar}>Cancelar</button>
              {/* disabled: mientras se guarda no se puede apretar 2 veces (no se crea el producto repetido) */}
              <button type="submit" className="boton boton-primario boton-modal" disabled={guardando}>
                {guardando ? "Guardando..." : textoBoton}
              </button>
            </div>
          </form>
        </dialog>
    )
}

export { ModalProducto }
