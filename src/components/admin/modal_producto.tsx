// RESUMEN: modal "Nuevo producto" / "Editar producto" del panel de administración
// (Figma A2.1 Nuevo, A2.2 Editar y A2.1b Error de validación).
// - Sin producto = lo crea con TODO en una sola petición: datos, stock y foto (POST /productos con FormData,
//   como lo pide la API desde dic 2026).
// - Con producto = lo edita (PATCH /productos/{id}) y después guarda el stock (PATCH /productos/{id}/stock)
//   y, si se eligió, la foto nueva (POST /productos/{id}/imagenes).
// - Antes de enviar revisa los campos con Zod (admin_productos.ts) y marca en rojo los que fallan.
// - El cuadro de la foto es el componente ZonaFoto (zona_foto.tsx).
// "Formato o peso" (ej: "500 gr") es opcional y en la ficha va pegado al nombre.
// Diferencias con el Figma (por la API): además va "Ingredientes", que la API pide obligatorio
// (en su propia fila, sobre la descripción). Por lo mismo, "Descripción" también es obligatoria.
// Además va la casilla "Destacar en la tienda" (campo "destacado"): elige qué productos salen en el Home.
// Al final, "Ficha del producto" (opcional, tampoco está en el modal del Figma): lote, fechas de
// elaboración y de vencimiento, perfil sensorial (editor_perfil_sensorial.tsx), nota y acompañamientos.
// Son los datos de las cajas de la página del producto. Al crear van en el FormData como texto
// (las listas, como JSON); al editar van en el PATCH, y lo que se deja vacío se borra (null).
import { useEffect, useId, useRef, useState } from "react"
import { CampoTexto, CampoSelect } from "../cuenta/campos_modal"
import { ZonaFoto } from "./zona_foto"
import { EditorPerfilSensorial } from "./editor_perfil_sensorial"
import { URL_PRODUCTOS, fetchConLimite, leerMensajeError, fotoPrincipal, reemplazarImagen, guardarStock, crearConFotos } from "../../datos/api"
import type { ProductoApi, ProveedorApi, CategoriaApi } from "../../datos/api"
import { productoVacio, validarProducto, listaAcompanamientos } from "../../datos/admin_productos"
import { CONSERVACIONES, nombreConservacion } from "../../datos/conservacion"
import type { FormularioProducto, ErroresProducto, FilaPerfil } from "../../datos/admin_productos"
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
// Las fechas llegan como "2027-02-15T00:00:00.000Z": slice(0, 10) deja "2027-02-15", que es lo que usa
// un <input type="date">. Si no hay fecha (null), queda "".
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
        formato: producto.formato || "",      // null → "" (sin formato)
        descripcion: producto.descripcion,
        destacado: producto.destacado,
        lote: producto.lote || "",
        fechaElaboracion: producto.fechaElaboracion ? producto.fechaElaboracion.slice(0, 10) : "",
        fechaVencimiento: producto.fechaVencimiento ? producto.fechaVencimiento.slice(0, 10) : "",
        // Cada atributo de la API pasa a una fila del formulario (el nivel, a texto para el <select>).
        perfilSensorial: (producto.perfilSensorial || []).map((atributo) => ({
            nombre: atributo.nombre,
            nivel: String(atributo.nivel),
            texto: atributo.texto,
        })),
        nota: producto.nota || "",
        // join junta la lista con ", ": ["Vino tinto", "Miel"] → "Vino tinto, Miel".
        acompanamientos: (producto.acompanamientos || []).join(", "),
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

    // El perfil sensorial es una lista, por eso tiene su propia función.
    function cambiarPerfil(filas: FilaPerfil[]) {
        setFormulario({ ...formulario, perfilSensorial: filas })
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
            // Vacío = sin formato: mandamos null para que la API lo borre si tenía uno.
            formato: formulario.formato.trim() === "" ? null : formulario.formato.trim(),
            proveedorId: Number(formulario.proveedorId),
            categoriaId: Number(formulario.categoriaId),
            precio: Number(formulario.precio),
            descuento: Number(formulario.descuento),   // vacío → 0
            tipoConservacion: formulario.tipoConservacion,
            destacado: formulario.destacado,
            // Ficha del producto: vacío = null (así la API borra lo que tenía).
            lote: formulario.lote.trim() === "" ? null : formulario.lote.trim(),
            fechaElaboracion: formulario.fechaElaboracion === "" ? null : formulario.fechaElaboracion,
            nota: formulario.nota.trim() === "" ? null : formulario.nota.trim(),
            // Cada fila vuelve a la forma de la API: el nivel como número.
            perfilSensorial: formulario.perfilSensorial.map((fila) => ({
                nombre: fila.nombre.trim(),
                nivel: Number(fila.nivel),
                texto: fila.texto.trim(),
            })),
            acompanamientos: listaAcompanamientos(formulario.acompanamientos),
        }
        // La API no deja borrar la fecha de vencimiento (no acepta null): la mandamos solo si hay una.
        // "Record<string, unknown>" = un objeto con cualquier campo (lo usamos para poder agregarle uno).
        // No está en los PDFs del curso.
        const datosEditar: Record<string, unknown> = { ...datos }
        if (formulario.fechaVencimiento !== "") {
            datosEditar.fechaVencimiento = formulario.fechaVencimiento
        }

        try {
            let guardado: ProductoApi
            let aviso = ""
            if (producto === null) {
                // NUEVO: datos, stock y foto en una sola petición. FormData solo lleva textos,
                // por eso los números van con String() (la API los vuelve a convertir en números).
                const campos: Record<string, string> = {
                    nombre: datos.nombre,
                    descripcion: datos.descripcion,
                    ingredientes: datos.ingredientes,
                    formato: datos.formato || "",       // FormData no lleva null: vacío = sin formato
                    proveedorId: String(datos.proveedorId),
                    categoriaId: String(datos.categoriaId),
                    precio: String(datos.precio),
                    descuento: String(datos.descuento),
                    tipoConservacion: datos.tipoConservacion,
                    destacado: String(datos.destacado),   // true → "true"
                    stock: formulario.stock.trim(),
                    stockMinimo: "0",      // el Figma no pide "stock mínimo"
                    // Las listas van como texto JSON (así lo pide Swagger: "Lista en formato JSON").
                    perfilSensorial: JSON.stringify(datos.perfilSensorial),
                    acompanamientos: JSON.stringify(datos.acompanamientos),
                }
                // Lo opcional de la ficha va solo si se escribió (FormData no lleva null).
                if (datos.lote) {
                    campos.lote = datos.lote
                }
                if (datos.fechaElaboracion) {
                    campos.fechaElaboracion = datos.fechaElaboracion
                }
                if (formulario.fechaVencimiento !== "") {
                    campos.fechaVencimiento = formulario.fechaVencimiento
                }
                if (datos.nota) {
                    campos.nota = datos.nota
                }
                const respuesta = await crearConFotos(URL_PRODUCTOS, campos, foto, token)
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
                    body: JSON.stringify(datosEditar),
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
                placeholder="Ej: Queso maduro Don Pedro" error={errores.nombre} />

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
                  placeholder="$0" error={errores.precio} />
                <CampoTexto id="producto-descuento" etiqueta="Descuento (%)" tipo="number"
                  valor={formulario.descuento} onCambiar={(valor) => cambiarCampo("descuento", valor)}
                  placeholder="0" error={errores.descuento} />
                <CampoTexto id="producto-stock" etiqueta="Stock disponible *" tipo="number"
                  valor={formulario.stock} onCambiar={(valor) => cambiarCampo("stock", valor)}
                  placeholder="0" error={errores.stock} />
              </div>

              <div className="fila-campos-modal">
                <CampoSelect id="producto-conservacion" etiqueta="Conservación *"
                  valor={formulario.tipoConservacion} onCambiar={(valor) => cambiarCampo("tipoConservacion", valor)}
                  error={errores.tipoConservacion}>
                  <option value="">Ambiente o refrigerado</option>
                  {CONSERVACIONES.map((conservacion) => (
                    <option key={conservacion} value={conservacion}>{nombreConservacion(conservacion)}</option>
                  ))}
                </CampoSelect>
                <CampoTexto id="producto-formato" etiqueta="Formato o peso" tipo="text"
                  valor={formulario.formato} onCambiar={(valor) => cambiarCampo("formato", valor)}
                  placeholder="Ej: 500 gr" error={errores.formato} />
              </div>

              {/* No está en el Figma, pero la API lo pide obligatorio */}
              <CampoTexto id="producto-ingredientes" etiqueta="Ingredientes *" tipo="text"
                valor={formulario.ingredientes} onCambiar={(valor) => cambiarCampo("ingredientes", valor)}
                placeholder="Ej: Leche, sal y cuajo" error={errores.ingredientes} />

              <CampoTexto id="producto-descripcion" etiqueta="Descripción *" tipo="text"
                valor={formulario.descripcion} onCambiar={(valor) => cambiarCampo("descripcion", valor)}
                placeholder="Cuenta cómo se elabora, su sabor y cómo disfrutarlo" error={errores.descripcion} />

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

              {/* Ficha del producto: no está en el Figma del modal. Todo opcional. */}
              <div className="ficha-modal-producto">
                <h3 className="subtitulo-modal">Ficha del producto</h3>
                <p className="texto-ficha-modal">Opcional. Se muestra en la página del producto.</p>
              </div>

              <div className="fila-campos-modal fila-tres-campos">
                <CampoTexto id="producto-lote" etiqueta="Lote" tipo="text"
                  valor={formulario.lote} onCambiar={(valor) => cambiarCampo("lote", valor)}
                  placeholder="Ej: DP-0912" error={errores.lote} />
                <CampoTexto id="producto-elaboracion" etiqueta="Fecha de elaboración" tipo="date"
                  valor={formulario.fechaElaboracion} onCambiar={(valor) => cambiarCampo("fechaElaboracion", valor)}
                  error={errores.fechaElaboracion} />
                <CampoTexto id="producto-vencimiento" etiqueta="Consumir antes de" tipo="date"
                  valor={formulario.fechaVencimiento} onCambiar={(valor) => cambiarCampo("fechaVencimiento", valor)}
                  error={errores.fechaVencimiento} />
              </div>

              <EditorPerfilSensorial
                filas={formulario.perfilSensorial}
                onCambiar={cambiarPerfil}
                error={errores.perfilSensorial}
              ></EditorPerfilSensorial>

              <CampoTexto id="producto-nota" etiqueta="Nota" tipo="text"
                valor={formulario.nota} onCambiar={(valor) => cambiarCampo("nota", valor)}
                placeholder="Ej: Madurado 60 días en cava" error={errores.nota} />

              <CampoTexto id="producto-acompanamientos" etiqueta="Ideal para acompañar (separados por coma)" tipo="text"
                valor={formulario.acompanamientos} onCambiar={(valor) => cambiarCampo("acompanamientos", valor)}
                placeholder="Ej: Vino tinto, Miel, Nueces" error={errores.acompanamientos} />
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
