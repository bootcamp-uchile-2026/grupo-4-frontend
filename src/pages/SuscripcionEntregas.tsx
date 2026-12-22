// RESUMEN: paso 2 de 3 de la suscripción (/suscripcion/entregas).
// Elige los días de entrega (días del mes, ej: "Día 10 de cada mes") y la dirección de despacho,
// entre las direcciones guardadas en la cuenta. Si todavía no eligió, sale marcada la predeterminada
// (o la primera); se guarda en el borrador al apretar "Continuar al pago".

import { useEffect } from "react"
import { Navigate, useNavigate } from "react-router"
import { PasosSuscripcion } from "../components/suscripcion/pasos_suscripcion"
import { EncabezadoPaso } from "../components/suscripcion/encabezado_paso"
import { DiasEntrega } from "../components/suscripcion/dias_entrega"
import { DireccionDespacho } from "../components/suscripcion/direccion_despacho"
import { BotonesPaso } from "../components/suscripcion/botones_paso"
import { Footer } from "../components/footer/footer"
import "../components/suscripcion/suscripcion.css"
import type { BorradorSuscripcion } from "../datos/suscripcion"
import type { Usuario } from "../datos/usuario"
import type { DireccionGuardada } from "../datos/direcciones"

type EntregasProps = {
    usuario: Usuario | null
    borrador: BorradorSuscripcion
    direcciones: DireccionGuardada[]   // las direcciones guardadas en la cuenta
    cargandoDirecciones: boolean       // true = todavía llegan de la API
    onCambiarBorrador: (borrador: BorradorSuscripcion) => void
}

function SuscripcionEntregas({ usuario, borrador, direcciones, cargandoDirecciones, onCambiarBorrador }: EntregasProps) {
    const navigate = useNavigate()

    useEffect(() => {
        window.scrollTo(0, 0)
    }, [])

    // PROTECCIÓN 1: sin plan o sin sesión → a la lista de planes.
    if (!borrador.plan || !usuario) {
        return <Navigate to="/suscripcion" replace />
    }
    const plan = borrador.plan

    // PROTECCIÓN 2: si no terminó el paso 1 (estilo, regalos y al menos una entrega) → de vuelta al paso 1.
    const paso1Listo = borrador.estilo !== null && borrador.regalos.length === plan.regalosIncluidos && borrador.entregas.length > 0
    if (!paso1Listo) {
        return <Navigate to="/suscripcion/personaliza" replace />
    }

    function cambiarEntregas(entregas: number[]) {
        onCambiarBorrador({ ...borrador, entregas: entregas })
    }

    // La dirección marcada: la del borrador si todavía existe en la cuenta; si no, la predeterminada
    // (o la primera). La calculamos aquí, al dibujar, en vez de guardarla apenas llegan las direcciones.
    let elegida = 0
    for (const direccion of direcciones) {
        if (direccion.id === borrador.direccionId) {
            elegida = direccion.id
        }
    }
    if (elegida === 0) {
        for (const direccion of direcciones) {
            if (elegida === 0 || direccion.esPredeterminado) {
                elegida = direccion.id
            }
        }
    }

    function elegirDireccion(id: number) {
        onCambiarBorrador({ ...borrador, direccionId: id })
    }

    // Al continuar guardamos la dirección marcada (aunque haya sido la predeterminada que salió sola).
    function continuar() {
        onCambiarBorrador({ ...borrador, direccionId: elegida })
        navigate("/suscripcion/pago")
    }

    return (
        <>
        <main className="contenedor flujo-suscripcion">
            <PasosSuscripcion pasoActual={2}></PasosSuscripcion>
            <EncabezadoPaso
                paso={2}
                titulo="Organiza tus entregas"
                descripcion="Elige los días recurrentes que mejor se adapten a tu mes."
            ></EncabezadoPaso>

            {/* Resumen corto del plan (Figma: "Tu plan") */}
            <dl className="tarjeta-base tarjeta-paso plan-corto">
                <div className="dato">
                    <dt>Tu plan</dt>
                    <dd>{plan.nombre}</dd>
                </div>
                <div className="dato">
                    <dt>Productos al mes</dt>
                    <dd>{plan.productosMes}</dd>
                </div>
            </dl>

            <DiasEntrega plan={plan} entregas={borrador.entregas} onCambiar={cambiarEntregas}></DiasEntrega>

            <DireccionDespacho
                direcciones={direcciones}
                cargando={cargandoDirecciones}
                elegida={elegida}
                onElegir={elegirDireccion}
            ></DireccionDespacho>

            {/* Solo puede seguir si ya eligió dirección */}
            <BotonesPaso
                volverA="/suscripcion/personaliza"
                textoContinuar="Continuar al pago"
                puedeContinuar={elegida !== 0}
                onContinuar={continuar}
            ></BotonesPaso>
        </main>
        <Footer></Footer>
        </>
    )
}

export {SuscripcionEntregas}
