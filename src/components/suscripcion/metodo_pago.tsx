// RESUMEN: tarjeta "Método de pago" del paso Pago (Figma: "Método de pago").
// Dos opciones: la tarjeta guardada o ingresar una nueva (con su formulario).
// Es un pago SIMULADO: nunca guardamos el número completo ni el CVV, solo los últimos 4 dígitos.
import { useState } from "react"
import iconoTarjeta from "../../assets/suscripcion/tarjeta-credito.svg"
import iconoInfo from "../../assets/suscripcion/info.svg"
import "../estilos/estilos.css"
import "./suscripcion.css"

// La tarjeta "guardada" de prueba (Figma: "Visa terminada en 4242 · Vence 08/28").
// 4242 4242 4242 4242 es el número de prueba que usan las pasarelas de pago para simular.
const TARJETA_GUARDADA = "Visa terminada en 4242"

type MetodoPagoProps = {
    // Avisa qué tarjeta quedó elegida (ej: "Visa terminada en 4242"), o "" si todavía falta algo.
    onCambiar: (tarjeta: string) => void
}

function MetodoPago({ onCambiar }: MetodoPagoProps) {
    // Qué opción está marcada: "guardada", "nueva" o "" (ninguna).
    const [opcion, setOpcion] = useState("")
    // Los campos de la tarjeta nueva.
    const [numero, setNumero] = useState("")
    const [vencimiento, setVencimiento] = useState("")
    const [cvv, setCvv] = useState("")

    // Revisa si los datos de la tarjeta nueva están completos.
    // Si lo están, devuelve el texto "Tarjeta terminada en 1234"; si no, devuelve "".
    function revisarNueva(nuevoNumero: string, nuevoVencimiento: string, nuevoCvv: string) {
        // replace(/\D/g, "") borra todo lo que NO sea número (espacios, guiones...).
        const soloNumeros = nuevoNumero.replace(/\D/g, "")
        // Un número de tarjeta tiene entre 13 y 19 dígitos. El vencimiento es "MM/AA". El CVV, 3 o 4 dígitos.
        const numeroOk = soloNumeros.length >= 13 && soloNumeros.length <= 19
        const vencimientoOk = /^\d{2}\/\d{2}$/.test(nuevoVencimiento)
        const cvvOk = /^\d{3,4}$/.test(nuevoCvv)

        if (numeroOk && vencimientoOk && cvvOk) {
            // slice(-4) toma los últimos 4 caracteres.
            return "Tarjeta terminada en " + soloNumeros.slice(-4)
        }
        return ""
    }

    function elegirGuardada() {
        setOpcion("guardada")
        onCambiar(TARJETA_GUARDADA)
    }

    function elegirNueva() {
        setOpcion("nueva")
        onCambiar(revisarNueva(numero, vencimiento, cvv))
    }

    // Cada campo, al cambiar, guarda su valor y vuelve a revisar si la tarjeta está completa.
    // (Pasamos el valor NUEVO a revisarNueva porque el estado todavía no se actualiza en esta línea.)
    function cambiarNumero(texto: string) {
        setNumero(texto)
        onCambiar(revisarNueva(texto, vencimiento, cvv))
    }

    function cambiarVencimiento(texto: string) {
        setVencimiento(texto)
        onCambiar(revisarNueva(numero, texto, cvv))
    }

    function cambiarCvv(texto: string) {
        setCvv(texto)
        onCambiar(revisarNueva(numero, vencimiento, texto))
    }

    return (
        <section className="tarjeta-base tarjeta-paso">
            <div className="encabezado-tarjeta-paso">
                <h2>Método de pago</h2>
                <p>Elige una tarjeta guardada o ingresa una nueva.</p>
            </div>

            <div className="opciones-lista" role="radiogroup" aria-label="Método de pago">
                <label className={opcion === "guardada" ? "opcion-fila opcion-elegida" : "opcion-fila"}>
                    <input type="radio" name="metodo-pago" className="radio" checked={opcion === "guardada"} onChange={elegirGuardada} />
                    <span>
                        <span className="opcion-titulo">{TARJETA_GUARDADA}</span>
                        <span className="opcion-detalle">Vence 08/28</span>
                    </span>
                    <img src={iconoTarjeta} alt="" width={24} height={24} className="opcion-icono" />
                </label>

                <label className={opcion === "nueva" ? "opcion-fila opcion-elegida" : "opcion-fila"}>
                    <input type="radio" name="metodo-pago" className="radio" checked={opcion === "nueva"} onChange={elegirNueva} />
                    <span className="opcion-titulo">Ingresar nueva tarjeta</span>
                </label>
            </div>

            {/* El formulario solo aparece si eligió "Ingresar nueva tarjeta".
                OJO: este estado no está dibujado en el Figma. */}
            {opcion === "nueva" && (
                <div className="tarjeta-nueva">
                    <div className="campo-suscripcion tarjeta-nueva-numero">
                        <label htmlFor="tarjeta-numero">Número de tarjeta</label>
                        {/* inputMode="numeric" muestra el teclado de números en el celular.
                            autoComplete="cc-number" deja que el navegador ofrezca tarjetas guardadas. */}
                        <input id="tarjeta-numero" className="campo" inputMode="numeric" autoComplete="cc-number"
                            placeholder="1234 5678 9012 3456" value={numero} onChange={(evento) => cambiarNumero(evento.target.value)} />
                    </div>
                    <div className="campo-suscripcion">
                        <label htmlFor="tarjeta-vencimiento">Vencimiento</label>
                        <input id="tarjeta-vencimiento" className="campo" autoComplete="cc-exp" placeholder="MM/AA"
                            value={vencimiento} onChange={(evento) => cambiarVencimiento(evento.target.value)} />
                    </div>
                    <div className="campo-suscripcion">
                        <label htmlFor="tarjeta-cvv">CVV</label>
                        <input id="tarjeta-cvv" className="campo" inputMode="numeric" autoComplete="cc-csc" placeholder="123"
                            value={cvv} onChange={(evento) => cambiarCvv(evento.target.value)} />
                    </div>
                </div>
            )}

            <p className="nota-simple">
                <img src={iconoInfo} alt="" width={20} height={20} />
                Pago simulado: no procesamos ni almacenamos datos de tarjeta.
            </p>
        </section>
    )
}

export {MetodoPago}
