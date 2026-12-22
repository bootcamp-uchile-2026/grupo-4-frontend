// RESUMEN: funciones de fechas: la entrega de una compra, la fecha de hoy (para guardar en el pedido),
// los textos de "cuándo llega" del paso Entrega del checkout (ej: "mar 1 – mié 2 dic")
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

// =====================================================================
// "Cuándo llega" en el paso Entrega del checkout (Flujo 7)
// =====================================================================

// Nombres de los días y meses, escritos por nosotros para que se vean igual en todos los navegadores.
// getDay() da 0 = domingo ... 6 = sábado. getMonth() da 0 = enero ... 11 = diciembre.
const DIAS_CORTOS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"]
const DIAS_LARGOS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"]
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]
const MESES_LARGOS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]

// Texto corto de cuándo llega. "desde" y "hasta" = días contados desde hoy.
// Un solo día: "vie 27 nov". Varios días: "mar 1 – mié 2 dic".
// Si el rango cruza de mes, el mes va en las dos fechas: "lun 30 nov – mar 1 dic".
function llegadaCorta(desde: number, hasta: number) {
    return llegadaCortaDesde(new Date(), desde, hasta)
}

// Igual que llegadaCorta, pero contando desde otra fecha (ej: el día en que se hizo un pedido).
// Ej: llegadaCortaDesde(new Date("2026-12-01"), 3, 5) → "vie 4 – dom 6 dic"
function llegadaCortaDesde(base: Date, desde: number, hasta: number) {
    // new Date(base) hace una copia, así no cambiamos la fecha original.
    const inicio = new Date(base)
    inicio.setDate(inicio.getDate() + desde)
    const fin = new Date(base)
    fin.setDate(fin.getDate() + hasta)
    const textoFin = DIAS_CORTOS[fin.getDay()] + " " + fin.getDate() + " " + MESES_CORTOS[fin.getMonth()]
    if (desde === hasta) {
        return textoFin
    }
    let textoInicio = DIAS_CORTOS[inicio.getDay()] + " " + inicio.getDate()
    if (inicio.getMonth() !== fin.getMonth()) {
        textoInicio = textoInicio + " " + MESES_CORTOS[inicio.getMonth()]
    }
    return textoInicio + " – " + textoFin
}

// Texto largo de cuándo llega (fila "Llega" de "Cómo llega tu pedido").
// Un solo día: "El viernes 27 de noviembre". Varios: "Entre el martes 1 y el miércoles 2 de diciembre".
function llegadaLarga(desde: number, hasta: number) {
    const inicio = fechaDentroDe(desde)
    const fin = fechaDentroDe(hasta)
    const textoFin = DIAS_LARGOS[fin.getDay()] + " " + fin.getDate() + " de " + MESES_LARGOS[fin.getMonth()]
    if (desde === hasta) {
        return "El " + textoFin
    }
    let textoInicio = DIAS_LARGOS[inicio.getDay()] + " " + inicio.getDate()
    if (inicio.getMonth() !== fin.getMonth()) {
        textoInicio = textoInicio + " de " + MESES_LARGOS[inicio.getMonth()]
    }
    return "Entre el " + textoInicio + " y el " + textoFin
}

export {llegadaCorta, llegadaCortaDesde, llegadaLarga}
