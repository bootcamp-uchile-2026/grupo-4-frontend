// RESUMEN (PROVISORIO): paso 2 del checkout mientras no está el paso "Entrega" del Figma (PR B del Flujo 7).
// Pide solo la dirección (nombre, email y teléfono ya vienen del paso 1 "Datos") y confirma la compra.
// El pedido guarda también la fecha de la compra (para "Pedidos recientes" en Mi cuenta).
import { useState } from "react"
import { Link } from "react-router"
import { z } from "zod"  // Zod: librería para revisar (validar) que los datos tengan el formato correcto
import type { Pedido, Producto } from "../../datos/carrito"
import { fechaEnDias, fechaDeHoy } from "../../datos/fechas"
import type { BorradorCheckout } from "../../datos/checkout"
import { formatoPrecio } from "../carrito/formato_precio"
import "../estilos/estilos.css"
import "./checkout.css"

type FormularioCompraProps = {
    productos: Producto[]           // lo que hay en el carrito
    datos: BorradorCheckout         // nombre, email y teléfono del paso 1
    onCompraFinalizada: (pedido: Pedido) => void  // le entrega el pedido a App (lo guarda y vacía el carrito)
}

// "Esquema" de Zod: son las reglas que debe cumplir cada campo del formulario.
// z.object({...}) dice: "esto es un objeto con estos campos".
// (nombre, email y teléfono ya los revisó el paso 1, ver datos/checkout.ts)
const esquemaCompra = z.object({
    // direccion: texto con al menos 5 caracteres.
    direccion: z.string().trim().min(5, "Ingresa información mas detallada  de tu dirección"),
})

// Tipo para guardar los mensajes de error. El "?" significa que cada campo puede no tener error.
type ErroresFormulario = {
    direccion?: string
}

// Devuelve un número al azar entre 10000 y 99999 (para el número de pedido).
function numeroAlAzar() {
    return Math.floor(Math.random() * 90000) + 10000
}

// Formulario de compra. Sirve para el invitado y para el usuario con cuenta.
function FormularioCompra({ productos, datos, onCompraFinalizada }: FormularioCompraProps) {
    const { nombre, email } = datos  // sacamos nombre y email del borrador para escribir menos
    const [direccion, setDireccion] = useState("")

    // Aquí guardamos los mensajes de error de Zod. Empieza vacío ({}) = sin errores.
    const [errores, setErrores] = useState<ErroresFormulario>({})

    // Guardamos el total pagado. Mientras sea 0, todavía no se ha comprado.
    // (Lo guardamos aparte porque al vaciar el carrito el total pasa a 0).
    const [totalPagado, setTotalPagado] = useState(0)
    const [numeroPedido, setNumeroPedido] = useState(0)

    // Calculamos el total del carrito.
    let total = 0
    for (const producto of productos) {
        total += producto.precio * producto.cantidad
    }

    // Se ejecuta al apretar "Confirmar compra".
    function confirmarCompra(evento: React.FormEvent<HTMLFormElement>) {
        evento.preventDefault()  // evita que el navegador recargue la página

        // Le pasamos a Zod los datos escritos. safeParse NO lanza error: devuelve un resultado
        // con "success" = true (todo bien) o false (algo falló).
        const resultado = esquemaCompra.safeParse({ direccion })

        if (!resultado.success) {
            // Si falló, armamos un objeto con un mensaje por cada campo malo.
            const nuevosErrores: ErroresFormulario = {}
            // resultado.error.issues es la lista de problemas que encontró Zod.
            for (const problema of resultado.error.issues) {
                // problema.path[0] es el nombre del campo con error (ej: "email").
                const campo = problema.path[0] as keyof ErroresFormulario
                // Guardamos solo el primer error de cada campo (si ya hay uno, no lo pisamos).
                if (!nuevosErrores[campo]) {
                    nuevosErrores[campo] = problema.message
                }
            }
            setErrores(nuevosErrores)  // mostramos los errores en pantalla
            return                     // cortamos aquí: NO se hace la compra
        }

        setErrores({})  // si todo está bien, borramos errores anteriores

        // Armamos el pedido con todo lo necesario para mostrarlo en "Mi cuenta".
        const pedido: Pedido = {
            numero: numeroAlAzar(),                              // número de pedido de 5 dígitos
            entrega: fechaEnDias(3) + " – " + fechaEnDias(5),     // llega entre 3 y 5 días más
            productos: productos,
            total: total,
            nombre: nombre.trim(),
            email: email.trim(),
            direccion: resultado.data.direccion,   // usamos la dirección ya revisada por Zod
            fecha: fechaDeHoy(),                   // día de la compra, ej: "22 ago 2026"
        }

        setNumeroPedido(pedido.numero)  // para mostrarlo en el mensaje de éxito
        setTotalPagado(total)           // recordamos cuánto se pagó
        onCompraFinalizada(pedido)      // App guarda el pedido y vacía el carrito
    }

    // CASO 1: la compra ya se hizo → mostramos el mensaje de éxito.
    if (totalPagado > 0) {
        return (
          <div className="tarjeta-base seccion-registro mensaje-compra">
            <h2>¡Gracias por tu compra, {nombre}! 🎉</h2>
            <p>Pedido <strong>#{numeroPedido}</strong> · Pagaste <strong>{formatoPrecio(totalPagado)}</strong>.</p>
            <p>Te enviamos el detalle a <strong>{email}</strong>.</p>
            <p>Lo despacharemos a: {direccion}</p>
            {/* Este botón lleva a "Mi cuenta", donde aparece el pedido recién hecho */}
            <Link to="/cuenta" className="boton boton-primario boton-bloque">Ver mi pedido en Mi cuenta</Link>
            <Link to="/" className="boton boton-terciario boton-bloque">Volver al inicio</Link>
          </div>
        )
    }

    // CASO 2: el carrito está vacío → no hay nada que comprar.
    if (productos.length === 0) {
        return (
          <div className="tarjeta-base seccion-registro mensaje-compra">
            <h2>Tu carrito está vacío</h2>
            <p>Agrega productos antes de comprar.</p>
            <Link to="/" className="boton boton-primario boton-bloque">Ver productos</Link>
          </div>
        )
    }

    // CASO 3: hay productos → mostramos el formulario.
    return(
      <div className="tarjeta-base seccion-registro">
        {/* El título cambia según si tiene cuenta o no */}
        <h2>Dirección de entrega</h2>

        {/* Resumen de lo que se va a comprar */}
        <ul className="resumen-invitado">
          {productos.map((producto) => (
            <li key={producto.id}>
              <span>{producto.nombre} × {producto.cantidad}</span>
              <span>{formatoPrecio(producto.precio * producto.cantidad)}</span>
            </li>
          ))}
          <li className="resumen-invitado-total">
            <span>Total</span>
            <span>{formatoPrecio(total)}</span>
          </li>
        </ul>

        {/* noValidate apaga la validación del navegador, para que la haga Zod */}
        <form onSubmit={confirmarCompra} noValidate>
          {/* value = lo que muestra el input. onChange = qué hacer cuando el usuario escribe. */}
          <div className="campo-form">
            <label htmlFor="invitado-direccion">Dirección de entrega</label>
            <input id="invitado-direccion" type="text" className="campo" placeholder="Calle, número, comuna"
              value={direccion} onChange={(evento) => setDireccion(evento.target.value)} />
            {/* Si hay error en este campo, lo mostramos debajo del input */}
            {errores.direccion && <p className="mensaje-error">{errores.direccion}</p>}
          </div>

          <button type="submit" className="boton boton-primario boton-lg boton-bloque">
            Confirmar compra · {formatoPrecio(total)}
          </button>
        </form>
      </div>
    )
}

export {FormularioCompra}
