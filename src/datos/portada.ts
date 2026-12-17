// RESUMEN: datos de las 3 versiones de la portada (Figma "0. home productos", "0. home suscripción"
// y "0. home productores"). Cada versión tiene su color, sus textos, su foto grande, su botón
// y sus 3 miniaturas (en cada versión las miniaturas cambian el color del borde).
// El orden de la lista es el de las miniaturas en el Figma: Suscripción, Productos, Productores.

import fotoSuscripcion from "../assets/portada/foto-suscripcion.png"
import fotoProductos from "../assets/portada/foto-productos.png"
import fotoProductores from "../assets/portada/foto-productores.png"

import miniSuscripcion1 from "../assets/portada/miniaturas-suscripcion-1.png"
import miniSuscripcion2 from "../assets/portada/miniaturas-suscripcion-2.png"
import miniSuscripcion3 from "../assets/portada/miniaturas-suscripcion-3.png"
import miniProductos1 from "../assets/portada/miniaturas-productos-1.png"
import miniProductos2 from "../assets/portada/miniaturas-productos-2.png"
import miniProductos3 from "../assets/portada/miniaturas-productos-3.png"
import miniProductores1 from "../assets/portada/miniaturas-productores-1.png"
import miniProductores2 from "../assets/portada/miniaturas-productores-2.png"
import miniProductores3 from "../assets/portada/miniaturas-productores-3.png"

import dibujoCopa from "../assets/portada/dibujo-copa.svg"
import dibujoQueso1 from "../assets/portada/dibujo-queso-1.svg"
import dibujoQueso2 from "../assets/portada/dibujo-queso-2.svg"
import dibujoRacimo from "../assets/portada/dibujo-racimo.svg"

type VersionPortada = {
    clave: string            // se usa en las clases de CSS. Ej: "productos" → "portada-productos"
    nombre: string           // texto chico de arriba y nombre de la miniatura. Ej: "Productos"
    tituloLinea1: string     // el título grande va en 2 líneas, igual que en el Figma
    tituloLinea2: string
    bajadaLinea1: string     // la frase de abajo, también en 2 líneas
    bajadaLinea2: string
    textoBoton: string       // botón verde. Ej: "Explora los productos"
    enlaceBoton: string      // a dónde lleva el botón. Ej: "/catalogo"
    foto: string             // foto grande redonda de la derecha
    giroFoto: number         // grados que el Figma gira la foto grande
    miniaturas: string[]     // las 3 miniaturas de ESTA versión (en orden)
    dibujos: string[]        // dibujo blanco que va encima de la miniatura elegida
}

const VERSIONES_PORTADA: VersionPortada[] = [
    {
        clave: "suscripcion",
        nombre: "Suscripción",
        tituloLinea1: "Que nunca falte una",
        tituloLinea2: "buena sobremesa.",
        bajadaLinea1: "Cada mes, una nueva selección de sabores",
        bajadaLinea2: "para descubrir, disfrutar y compartir.",
        textoBoton: "Conoce la suscripción",
        enlaceBoton: "/suscripcion",
        foto: fotoSuscripcion,
        giroFoto: -37.28,
        miniaturas: [miniSuscripcion1, miniSuscripcion2, miniSuscripcion3],
        dibujos: [dibujoCopa],
    },
    {
        clave: "productos",
        nombre: "Productos",
        tituloLinea1: "La vida sabe mejor",
        tituloLinea2: "cuando se comparte.",
        bajadaLinea1: "Sabores artesanales chilenos que convierten",
        bajadaLinea2: "cualquier encuentro en una ocasión especial.",
        textoBoton: "Explora los productos",
        enlaceBoton: "/catalogo",
        foto: fotoProductos,
        giroFoto: 38.2,
        miniaturas: [miniProductos1, miniProductos2, miniProductos3],
        // El queso viene en 2 dibujos que van uno encima del otro
        dibujos: [dibujoQueso1, dibujoQueso2],
    },
    {
        clave: "productores",
        nombre: "Productores",
        tituloLinea1: "Lo bueno nace de",
        tituloLinea2: "nuestra tierra.",
        bajadaLinea1: "Descubre las personas, los oficios y las historias",
        bajadaLinea2: "detrás de cada sabor.",
        textoBoton: "Conoce a los productores",
        enlaceBoton: "/productores",
        foto: fotoProductores,
        giroFoto: 77.56,
        miniaturas: [miniProductores1, miniProductores2, miniProductores3],
        dibujos: [dibujoRacimo],
    },
]

// La portada parte mostrando "Productos" (la del medio), como el primer cuadro del Figma.
const VERSION_INICIAL = 1

export { VERSIONES_PORTADA, VERSION_INICIAL }
export type { VersionPortada }
