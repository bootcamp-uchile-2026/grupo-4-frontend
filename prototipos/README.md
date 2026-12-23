<!-- RESUMEN: explica qué hay en la carpeta prototipos/ y por qué la app no la usa. -->
# Prototipos HTML (no se usan en la app)

Estas son las primeras maquetas de La Sobremesa, hechas en HTML y CSS antes de pasar a React (hasta el hito 2, octubre de 2026). Se guardan como historia del proyecto.

**La aplicación no las carga.** Vite solo construye desde el `index.html` de la raíz y el código de `src/`. Estos archivos no tienen JavaScript y no llegan a `dist/`.

| Carpeta o archivo | Qué era | Página de React que lo reemplaza |
|---|---|---|
| `Home/` | Inicio | `/` (portada) y `/tienda` |
| `PLP/` | Catálogo | `/catalogo` |
| `PDP/` | Ficha de producto | `/producto/:id` |
| `carrito/` | Carrito y checkout | `/carrito` y `/checkout` |
| `Cuenta Usuario/` | Mi cuenta | `/cuenta` |
| `design-system/` | Colores, letras y botones del diseño (`design-system.css`) | `src/components/estilos/estilos.css` |
| `estilos-proyectos/` | Estilos compartidos de las maquetas | `src/components/estilos/estilos.css` |
| `styles.css` | Estilos de una página de suscripción (su HTML ya no existe) | `/suscripcion` |

Las carpetas se movieron juntas en diciembre de 2026, así que los enlaces entre ellas siguen funcionando. Algunas páginas a las que enlazan nunca existieron (por ejemplo `Home/faq.html`).
