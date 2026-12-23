// RESUMEN: funciones de fechas: la entrega de una compra, la fecha de hoy (para guardar en el pedido),
// los textos de "cuándo llega" del paso Entrega del checkout (ej: "mar 1 – mié 2 dic")
// y las fechas de la suscripción (próxima entrega según el día del mes, fecha larga en español
// y las fechas "2027-01-10" que usa la API).
// Desde dic 2026 "cuándo llega" cuenta DÍAS HÁBILES (lunes a viernes), porque así entrega la API los plazos
// de despacho (diasEstimadosMin y diasEstimadosMax). Los feriados no se descuentan: la API no los informa.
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

// La próxima fecha de una entrega que todavía no pasó. "dia" es el día del mes (1 a 28).
// Ej: si hoy es 22 de diciembre y la entrega es el día 10, devuelve el 10 de enero.
function proximaEntrega(dia: number) {
    const hoy = new Date()
    const deEsteMes = new Date(hoy.getFullYear(), hoy.getMonth(), dia)
    if (deEsteMes > hoy) {
        return deEsteMes
    }
    // new Date maneja solo el cambio de año: el mes 12 se convierte en enero del año siguiente.
    return new Date(hoy.getFullYear(), hoy.getMonth() + 1, dia)
}

// De varias entregas (ej: [5, 20]), la que llega antes.
function primeraEntrega(entregas: number[]) {
    let masCercana = proximaEntrega(entregas[0])
    for (const dia of entregas) {
        const fecha = proximaEntrega(dia)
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

// Convierte una fecha de la API ("2027-01-10", o "2027-01-10T15:00:00Z") en un Date.
// Le ponemos las 12 del día: si la dejáramos a medianoche, en Chile podría verse como el día anterior.
function fechaDesdeApi(texto: string) {
    return new Date(texto.slice(0, 10) + "T12:00:00")   // slice(0, 10) = solo "2027-01-10"
}

// Lo contrario: un Date → "2027-01-10", como lo pide la API.
// padStart(2, "0") pone un 0 adelante si hace falta: 3 → "03".
function fechaParaApi(fecha: Date) {
    const mes = String(fecha.getMonth() + 1).padStart(2, "0")   // getMonth() parte en 0 (enero)
    const dia = String(fecha.getDate()).padStart(2, "0")
    return fecha.getFullYear() + "-" + mes + "-" + dia
}

export {proximaEntrega, primeraEntrega, fechaLarga, fechaDentroDe, fechaDesdeApi, fechaParaApi}

// =====================================================================
// "Cuándo llega" en el paso Entrega del checkout (Flujo 7)
// =====================================================================

// Nombres de los días y meses, escritos por nosotros para que se vean igual en todos los navegadores.
// getDay() da 0 = domingo ... 6 = sábado. getMonth() da 0 = enero ... 11 = diciembre.
const DIAS_CORTOS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"]
const DIAS_LARGOS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"]
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]
const MESES_LARGOS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]

// Suma "dias" días HÁBILES a una fecha: se salta los sábados y domingos.
// Ej: desde el viernes 25 de diciembre, 1 día hábil = lunes 28 (no el sábado 26).
// Con 0 días devuelve la misma fecha.
function sumarDiasHabiles(base: Date, dias: number) {
    const fecha = new Date(base)   // copia, para no cambiar la fecha original
    let contados = 0
    while (contados < dias) {
        fecha.setDate(fecha.getDate() + 1)   // pasamos al día siguiente
        const diaSemana = fecha.getDay()     // 0 = domingo, 6 = sábado
        if (diaSemana !== 0 && diaSemana !== 6) {
            contados++                        // solo cuenta si es de lunes a viernes
        }
    }
    return fecha
}

// Texto corto de cuándo llega. "desde" y "hasta" = días HÁBILES contados desde hoy.
// Un solo día: "vie 27 nov". Varios días: "mar 1 – mié 2 dic".
// Si el rango cruza de mes, el mes va en las dos fechas: "lun 30 nov – mar 1 dic".
function llegadaCorta(desde: number, hasta: number) {
    return llegadaCortaDesde(new Date(), desde, hasta)
}

// Igual que llegadaCorta, pero contando desde otra fecha (ej: el día en que se hizo un pedido).
// Ej: llegadaCortaDesde(new Date("2026-12-01"), 3, 5) → "vie 4 – mar 8 dic" (se salta el sábado y el domingo)
function llegadaCortaDesde(base: Date, desde: number, hasta: number) {
    const inicio = sumarDiasHabiles(base, desde)
    const fin = sumarDiasHabiles(base, hasta)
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
// También cuenta días hábiles, igual que llegadaCorta.
function llegadaLarga(desde: number, hasta: number) {
    const hoy = new Date()
    const inicio = sumarDiasHabiles(hoy, desde)
    const fin = sumarDiasHabiles(hoy, hasta)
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

export {llegadaCorta, llegadaCortaDesde, llegadaLarga, sumarDiasHabiles}
