// RESUMEN: paso 1 de 3 de la suscripción (/suscripcion/personaliza).
// Muestra el plan elegido, deja elegir el estilo (Picnic o En casa) y los regalos del kit.
// Todo lo que elige se guarda en el "borrador", que vive en App.

import { useEffect } from "react"
// Navigate = "redirige a otra página" (como un Link que se aprieta solo).
// useNavigate = permite cambiar de página desde una función (ej: al apretar "Continuar").
import { Navigate, useNavigate } from "react-router"
import { PasosSuscripcion } from "../components/suscripcion/pasos_suscripcion"
import { EncabezadoPaso } from "../components/suscripcion/encabezado_paso"
import { ResumenPlan } from "../components/suscripcion/resumen_plan"
import { ElegirEstilo } from "../components/suscripcion/elegir_estilo"
import { ElegirRegalos } from "../components/suscripcion/elegir_regalos"
import { BotonesPaso } from "../components/suscripcion/botones_paso"
import { Footer } from "../components/footer/footer"
import "../components/suscripcion/suscripcion.css"
import type { BorradorSuscripcion, Estilo } from "../datos/suscripcion"
import type { Usuario } from "../datos/usuario"

type PersonalizaProps = {
    usuario: Usuario | null
    borrador: BorradorSuscripcion
    onCambiarBorrador: (borrador: BorradorSuscripcion) => void
}

function SuscripcionPersonaliza({ usuario, borrador, onCambiarBorrador }: PersonalizaProps) {
    const navigate = useNavigate()

    // Al abrir el paso, subimos al principio de la página
    // (al cambiar de página, el navegador deja el scroll donde estaba).
    // Los hooks (useEffect, useNavigate...) van SIEMPRE antes de cualquier "return": es una regla de React.
    useEffect(() => {
        window.scrollTo(0, 0)
    }, [])

    // PROTECCIÓN: si no eligió plan o no ha iniciado sesión, no puede estar aquí.
    // "replace" reemplaza esta página en el historial: así "Atrás" no lo devuelve aquí.
    if (!borrador.plan || !usuario) {
        return <Navigate to="/suscripcion" replace />
    }

    // Guardamos el plan en una constante: desde aquí TypeScript ya sabe que no es null.
    const plan = borrador.plan

    // Al elegir un estilo. Si cambia de estilo, borramos los regalos (eran del otro estilo).
    function elegirEstilo(estilo: Estilo) {
        if (estilo !== borrador.estilo) {
            // "...borrador" copia todo el borrador, y después cambiamos solo estilo y regalos.
            onCambiarBorrador({ ...borrador, estilo: estilo, regalos: [] })
        }
    }

    function cambiarRegalos(regalos: string[]) {
        onCambiarBorrador({ ...borrador, regalos: regalos })
    }

    // Puede seguir solo si eligió estilo y TODOS los regalos que incluye su plan.
    const puedeContinuar = borrador.estilo !== null && borrador.regalos.length === plan.regalosIncluidos

    function continuar() {
        // Si todavía no tiene entregas, le dejamos una por defecto: el día 10 de cada mes
        // (el mismo ejemplo que usa la API; en el paso Entregas la puede cambiar).
        if (borrador.entregas.length === 0) {
            onCambiarBorrador({ ...borrador, entregas: [10] })
        }
        navigate("/suscripcion/entregas")
    }

    return (
        <>
        <main className="contenedor flujo-suscripcion">
            <PasosSuscripcion pasoActual={1}></PasosSuscripcion>
            <EncabezadoPaso
                paso={1}
                titulo="Personaliza tu suscripción"
                descripcion="Confirma tu plan y elige los regalos que mejor acompañan tu sobremesa."
            ></EncabezadoPaso>

            <ResumenPlan plan={plan}></ResumenPlan>

            <ElegirEstilo
                estiloElegido={borrador.estilo}
                cantidadRegalos={plan.regalosIncluidos}
                onElegir={elegirEstilo}
            ></ElegirEstilo>

            {/* Los regalos aparecen solo después de elegir el estilo */}
            {borrador.estilo !== null && (
                <ElegirRegalos
                    estilo={borrador.estilo}
                    elegidos={borrador.regalos}
                    maximo={plan.regalosIncluidos}
                    onCambiar={cambiarRegalos}
                ></ElegirRegalos>
            )}

            <BotonesPaso
                volverA="/suscripcion"
                textoContinuar="Continuar a entregas"
                puedeContinuar={puedeContinuar}
                onContinuar={continuar}
            ></BotonesPaso>
        </main>
        <Footer></Footer>
        </>
    )
}

export {SuscripcionPersonaliza}
