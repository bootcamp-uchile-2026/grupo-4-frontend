// RESUMEN: funciones de fechas: la entrega de una compra, la fecha de hoy (para guardar en el pedido)
// y las fechas de la suscripción (próximo viernes de entrega, fecha larga en español).
// Devuelve la fecha de dentro de "dias" días, en formato corto. Ej: "22 ago".
// La usan la compra (fecha de entrega) y la suscripción (próxima caja).
function fechaEnDias(dias: number) {
    const fecha = new Date()                   // hoy
    fecha.setDate(fecha.getDate() + dias)      // le sumamos los días
    return fecha.toLocaleDateString("es-CL", { day: "numeric", month: "short" })
}

// La fecha de hoy con año, en formato corto. Ej: "22 ago 2026".
// La usa la compra: queda guardada en el pedido para mostrarla en "Pedidos recientes".
function fechaDeHoy() {
    return new Date().toLocaleDateString("es-CL", { day: "2-digit", month: "short", year: "numeric" })
}

export {fechaEnDias, fechaDeHoy}

// =====================================================================
// Fechas de la suscripción (entregas y cobros)
// =====================================================================

// Busca un viernes de un mes. "cual" dice cuál: 1 = primero, 2 = segundo, 3 = tercero, 4 = último.
// anio: ej 2026 · mes: 0 = enero ... 11 = diciembre (así cuenta los meses JavaScript).
function viernesDelMes(anio: number, mes: number, cual: number) {
    // 1) Juntamos en una lista todos los viernes del mes.
    const viernes: Date[] = []
    const fecha = new Date(anio, mes, 1)       // partimos el día 1 del mes
    while (fecha.getMonth() === mes) {         // mientras sigamos dentro del mismo mes...
        // getDay() devuelve el día de la semana: 0 = domingo, 1 = lunes ... 5 = viernes.
        if (fecha.getDay() === 5) {
            viernes.push(new Date(fecha))      // guardamos una COPIA de la fecha
        }
        fecha.setDate(fecha.getDate() + 1)     // ...avanzamos un día
    }

    // 2) Elegimos el que pidieron. Un mes siempre tiene 4 o 5 viernes.
    if (cual === 4) {
        return viernes[viernes.length - 1]     // el último de la lista
    }
    return viernes[cual - 1]                   // la lista parte en 0: el primero es viernes[0]
}

// La próxima fecha de una entrega que todavía no pasó.
// Ej: si hoy es 28 de noviembre y piden el "último viernes", y ese ya pasó, devuelve el de diciembre.
function proximaEntrega(cual: number) {
    const hoy = new Date()
    const deEsteMes = viernesDelMes(hoy.getFullYear(), hoy.getMonth(), cual)
    if (deEsteMes > hoy) {
        return deEsteMes
    }
    // new Date maneja solo el cambio de año: el mes 12 se convierte en enero del año siguiente.
    const mesSiguiente = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 1)
    return viernesDelMes(mesSiguiente.getFullYear(), mesSiguiente.getMonth(), cual)
}

// De varias entregas (ej: [1, 3]), la que llega antes.
function primeraEntrega(entregas: number[]) {
    let masCercana = proximaEntrega(entregas[0])
    for (const cual of entregas) {
        const fecha = proximaEntrega(cual)
        if (fecha < masCercana) {
            masCercana = fecha
        }
    }
    return masCercana
}

// Fecha larga en español. Ej: "18 de diciembre de 2026".
// Con conDia = true agrega el día de la semana: "Viernes, 27 de noviembre de 2026".
function fechaLarga(fecha: Date, conDia: boolean) {
    const texto = fecha.toLocaleDateString("es-CL", { day: "numeric", month: "long", year: "numeric" })
    if (!conDia) {
        return texto
    }
    const dia = fecha.toLocaleDateString("es-CL", { weekday: "long" })   // ej: "viernes"
    // Ponemos la primera letra en mayúscula: "viernes" → "Viernes".
    return dia.charAt(0).toUpperCase() + dia.slice(1) + ", " + texto
}

// La fecha de dentro de "dias" días, como objeto Date (para usarla con fechaLarga).
function fechaDentroDe(dias: number) {
    const fecha = new Date()
    fecha.setDate(fecha.getDate() + dias)
    return fecha
}

export {proximaEntrega, primeraEntrega, fechaLarga, fechaDentroDe}
