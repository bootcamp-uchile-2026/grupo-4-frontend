// RESUMEN: página final de la suscripción (/suscripcion/confirmacion).
// Muestra el ✓ de éxito, el resumen del plan contratado y las próximas fechas (las calcula la API).
// "Volver al inicio" lleva a /tienda (el Inicio de la tienda; "/" es la portada de bienvenida).

import { useEffect } from "react"
import { Link, Navigate } from "react-router"
import { formatoPrecio } from "../components/carrito/formato_precio"
import { Footer } from "../components/footer/footer"
import "../components/suscripcion/suscripcion.css"
import iconoExito from "../assets/suscripcion/exito.svg"
import iconoInfo from "../assets/suscripcion/info.svg"
import { borradorVacio, detalleBeneficio } from "../datos/suscripcion"
import type { BorradorSuscripcion, Suscripcion } from "../datos/suscripcion"
import { fechaDesdeApi, fechaLarga } from "../datos/fechas"

type ConfirmacionProps = {
    suscripcion: Suscripcion | null
    cargando: boolean        // true = la suscripción todavía llega de la API (ej: al recargar la página)
    onCambiarBorrador: (borrador: BorradorSuscripcion) => void
}

function SuscripcionConfirmacion({ suscripcion, cargando, onCambiarBorrador }: ConfirmacionProps) {
    // Al abrir la confirmación: subimos al principio y vaciamos el borrador
    // (la suscripción ya quedó guardada; así nadie puede volver a "pagar" el mismo borrador).
    useEffect(() => {
        window.scrollTo(0, 0)
        onCambiarBorrador(borradorVacio)
        // El comentario de abajo le dice a ESLint que queremos esto UNA sola vez (al abrir),
        // aunque onCambiarBorrador no esté en la lista [].
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    // Mientras llega de la API, no mostramos nada (es un instante).
    if (cargando) {
        return <main className="contenedor confirmacion-suscripcion" aria-busy="true"></main>
    }
    // Si no hay suscripción (ej: escribió la dirección a mano), lo mandamos a los planes.
    if (!suscripcion) {
        return <Navigate to="/suscripcion" replace />
    }
    const plan = suscripcion.plan

    // Las fechas vienen de la API como "2027-01-10": las pasamos a texto largo.
    // Ej: "Domingo, 10 de enero de 2027" y "22 de enero de 2027". Si no hay fecha, "Por confirmar".
    let textoEntrega = "Por confirmar"
    if (suscripcion.proximaEntrega !== "") {
        textoEntrega = fechaLarga(fechaDesdeApi(suscripcion.proximaEntrega), true)
    }
    let textoCobro = "Por confirmar"
    if (suscripcion.proximoCobro !== "") {
        textoCobro = fechaLarga(fechaDesdeApi(suscripcion.proximoCobro), false)
    }

    return (
        <>
        <main className="contenedor confirmacion-suscripcion">
            <span className="confirmacion-icono">
                <img src={iconoExito} alt="" width={44} height={44} />
            </span>
            <h1>¡Qué buena idea tuviste al suscribirte!</h1>
            <p className="texto-muted">
                Ya eres parte de La Sobremesa. Prepárate para descubrir nuevos sabores y compartir buenos momentos.
            </p>

            <section className="tarjeta-base tarjeta-paso confirmacion-resumen">
                <div className="confirmacion-plan">
                    <div className="dato">
                        <span className="dato-etiqueta">Plan contratado</span>
                        <strong>{plan.nombre}</strong>
                    </div>
                    <p className="confirmacion-precio">
                        <strong>{formatoPrecio(plan.precio)}</strong> <span>/mes</span>
                    </p>
                </div>

                <hr className="divisor" />

                {/* Filas etiqueta (izquierda) → valor (derecha) */}
                <dl className="filas-resumen">
                    <div>
                        <dt>Próxima entrega</dt>
                        <dd>{textoEntrega}</dd>
                    </div>
                    <div>
                        <dt>Próximo cobro</dt>
                        <dd>{textoCobro}</dd>
                    </div>
                    <div>
                        <dt>Monto mensual</dt>
                        <dd>{formatoPrecio(plan.precio)}</dd>
                    </div>
                    {plan.beneficioExclusivo !== "" && (
                        <div>
                            <dt>Beneficio exclusivo</dt>
                            <dd>
                                {plan.beneficioExclusivo}
                                <span className="dato-detalle">{detalleBeneficio}</span>
                            </dd>
                        </div>
                    )}
                </dl>
            </section>

            <p className="nota-simple">
                <img src={iconoInfo} alt="" width={20} height={20} />
                Puedes pausar o cancelar tu suscripción cuando quieras.
            </p>

            <Link to="/cuenta/suscripcion" className="boton boton-primario boton-lg boton-bloque">Ver mi suscripción</Link>
            <Link to="/tienda" className="enlace-texto">Volver al inicio</Link>
        </main>
        <Footer></Footer>
        </>
    )
}

export {SuscripcionConfirmacion}
