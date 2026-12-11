// RESUMEN: modal "Nuevo producto" / "Editar producto" del panel de administración
// (Figma A2.1 Nuevo, A2.2 Editar y A2.1b Error de validación).
// - Sin producto = crea uno (POST /productos). Con producto = lo edita (PATCH /productos/{id}).
// - Después guarda el stock (PATCH o POST /stock) y, si se eligió, la foto (POST /productos/{id}/imagenes).
// - Antes de enviar revisa los campos con Zod (admin_productos.ts) y marca en rojo los que fallan.
// Diferencias con el Figma (por la API): "Formato o peso" no existe en la API, así que en su lugar
// va "Ingredientes", que la API pide obligatorio. Por lo mismo, "Descripción" también es obligatoria.
import { useEffect, useId, useRef, useState } from "react"
import { CampoTexto, CampoSelect } from "../cuenta/campos_modal"
import { URL_PRODUCTOS, URL_STOCK, fetchConLimite, leerMensajeError, fotoPrincipal, subirImagen, reemplazarImagen, guardarStock } from "../../datos/api"
import type { ProductoApi, ProveedorApi, CategoriaApi } from "../../datos/api"
import { productoVacio, CONSERVACIONES, validarProducto } from "../../datos/admin_productos"
import type { FormularioProducto, ErroresProducto } from "../../datos/admin_productos"
import iconoCerrar from "../../assets/iconos/cerrar.svg"
import iconoImagen from "../../assets/iconos/imagen-mas.svg"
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
// El stock no viene con el producto: se pide aparte al abrir el modal.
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
        stock: "",
        tipoConservacion: producto.tipoConservacion,
        ingredientes: producto.ingredientes,
        descripcion: producto.descripcion,
    }
}

function ModalProducto({ producto, proveedores, categorias, token, onGuardado, onCerrar }: ModalProductoProps) {
    const idTitulo = useId()      // une el <dialog> con su título
    const idFoto = useId()        // une el botón "Seleccionar archivo" con su <input type="file">
    const refDialogo = useRef<HTMLDialogElement>(null)

    const [formulario, setFormulario] = useState<FormularioProducto>(formularioDesde(producto))
    const [errores, setErrores] = useState<ErroresProducto>({})
    // La foto elegida desde el computador. null = no se elige foto nueva.
    // (File es el tipo que usa el navegador para un archivo. No está en los PDFs del curso.)
    const [foto, setFoto] = useState<File | null>(null)
    const [errorFoto, setErrorFoto] = useState("")
    const [guardando, setGuardando] = useState(false)
    const [errorGeneral, setErrorGeneral] = useState("")

    // Abrimos el <dialog> como "modal" al aparecer (igual que los otros modales).
    useEffect(() => {
        const dialogo = refDialogo.current
        if (dialogo && !dialogo.open) {
            dialogo.showModal()
        }
    }, [])

    // Al editar: pedimos el stock del producto para mostrarlo en "Stock disponible".
    // (GET /stock/{id} es público. Si responde 404, el producto aún no tiene stock y el campo queda vacío.)
    useEffect(() => {
        if (producto === null) {
            return
        }
        async function cargarStock(id: number) {
            try {
                const respuesta = await fetch(URL_STOCK + "/" + id)
                if (respuesta.ok) {
                    const stock = await respuesta.json()
                    // "(anterior) => ..." usa el formulario MÁS NUEVO: si la persona ya escribió algo
                    // mientras llegaba la respuesta, no se lo borramos.
                    setFormulario((anterior) => ({ ...anterior, stock: String(stock.cantidad) }))
                }
            } catch (error) {
                console.error("Error al cargar el stock:", error)
            }
        }
        cargarStock(producto.id)
    }, [producto])

    function clicEnDialogo(evento: React.MouseEvent<HTMLDialogElement>) {
        if (evento.target === evento.currentTarget) {
            onCerrar()
        }
    }

    // Cambia UN campo del formulario y deja los demás igual ({...formulario} copia todo).
    // [campo] entre corchetes = "el campo que diga esta variable" (nombre, precio...).
    function cambiarCampo(campo: keyof FormularioProducto, valor: string) {
        setFormulario({ ...formulario, [campo]: valor })
    }

    // Revisa y guarda la foto elegida. Solo JPG o PNG (como dice el Figma).
    function elegirFoto(archivo: File) {
        if (archivo.type !== "image/jpeg" && archivo.type !== "image/png") {
            setErrorFoto("La foto debe ser JPG o PNG")
            return
        }
        setErrorFoto("")
        setFoto(archivo)
    }

    // Arrastrar y soltar una foto en el cuadro punteado.
    // (onDragOver y onDrop no están en los PDFs del curso.)
    // preventDefault en onDragOver le dice al navegador "aquí se puede soltar";
    // sin él, el navegador abriría la foto en otra pestaña.
    function arrastrarEncima(evento: React.DragEvent<HTMLDivElement>) {
        evento.preventDefault()
    }

    function soltarFoto(evento: React.DragEvent<HTMLDivElement>) {
        evento.preventDefault()
        const archivo = evento.dataTransfer.files[0]   // el primer archivo que se soltó
        if (archivo) {
            elegirFoto(archivo)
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
        }

        // Nuevo = POST a /productos. Editar = PATCH a /productos/{id}.
        let url = URL_PRODUCTOS
        let metodo = "POST"
        if (producto !== null) {
            url = URL_PRODUCTOS + "/" + producto.id
            metodo = "PATCH"
        }

        try {
            const respuesta = await fetchConLimite(url, {
                method: metodo,
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": "Bearer " + token,
                },
                body: JSON.stringify(datos),
            })
            if (respuesta.status === 401) {
                throw new Error("Tu sesión expiró. Cierra sesión y vuelve a ingresar para guardar.")
            }
            if (!respuesta.ok) {
                throw new Error(await leerMensajeError(respuesta))
            }
            // La API devuelve el producto guardado (con su id y el precio con descuento ya calculado).
            const guardado: ProductoApi = await respuesta.json()

            // 3) Stock y foto. Si fallan, el producto YA quedó guardado: no lo perdemos, solo avisamos.
            let aviso = ""
            try {
                await guardarStock(guardado.id, Number(formulario.stock), token)
            } catch (errorStock) {
                console.error("Error al guardar el stock:", errorStock)
                aviso = aviso + " Pero el stock no se pudo guardar."
            }
            if (foto) {
                try {
                    if (producto === null) {
                        const imagen = await subirImagen(URL_PRODUCTOS, guardado.id, foto, token)
                        guardado.imagenes = [imagen]
                    } else {
                        // Al editar: sube la nueva y borra las anteriores (ver api.ts).
                        const resultado = await reemplazarImagen(URL_PRODUCTOS, producto, foto, token)
                        guardado.imagenes = [resultado.nueva]
                        aviso = aviso + resultado.aviso
                    }
                } catch (errorDeFoto) {
                    console.error("Error al subir la foto:", errorDeFoto)
                    aviso = aviso + " Pero la foto no se pudo subir."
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
            className="modal-acceso modal-producto"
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
              <div className="zona-foto-admin" onDragOver={arrastrarEncima} onDrop={soltarFoto}>
                {/* Al editar se ve la foto actual (si no se eligió otra). Si no, el ícono del Figma. */}
                {fotoActual && !foto
                  ? <img src={fotoActual} alt={"Foto actual de " + formulario.nombre} className="foto-actual-admin" />
                  : <img src={iconoImagen} alt="" width="32" height="32" />}
                <p className="titulo-zona-foto">Foto del producto</p>
                {/* Si ya eligió una, mostramos su nombre y peso (size viene en bytes: / 1024 = KB) */}
                {foto
                  ? <p className="texto-zona-foto">{foto.name} ({Math.round(foto.size / 1024)} KB)</p>
                  : <p className="texto-zona-foto">Arrastra una imagen o selecciónala · JPG o PNG, mínimo 800 × 800 px</p>}
                {/* El <input type="file"> va escondido (sr-only) pero sigue funcionando con el teclado.
                    El <label> con htmlFor es el "botón" que se ve: al hacerle clic abre el explorador de archivos. */}
                <input
                  id={idFoto}
                  type="file"
                  className="sr-only"
                  accept="image/jpeg, image/png"
                  onChange={(evento) => {
                    // files es la lista de archivos elegidos: tomamos el primero ([0]).
                    if (evento.target.files && evento.target.files[0]) {
                      elegirFoto(evento.target.files[0])
                    }
                  }}
                />
                <label htmlFor={idFoto} className="boton boton-secundario">Seleccionar archivo</label>
                {errorFoto && <p className="campo-modal-error">{errorFoto}</p>}
              </div>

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
