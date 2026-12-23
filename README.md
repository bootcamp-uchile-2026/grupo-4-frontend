<!-- RESUMEN: presentación del frontend de La Sobremesa: qué es, cómo instalarlo, qué páginas tiene,
     qué partes de la API usa, qué se guarda en el navegador y cómo trabaja el equipo.
     Dic 2026: las maquetas HTML antiguas se movieron a prototipos/ (la app no las usa). -->

# 🧺 La Sobremesa — Frontend

Ecommerce de productos artesanales chilenos (mermeladas, quesos, aceites, vinos)
con suscripción mensual de cajas. Proyecto del Bootcamp DCC 2026 — Grupo 4.

El diseño sale del Figma **"Wireframes finales"** (letra Poppins, solo versión de escritorio).

<!-- Pendiente: agregar una captura del Home en docs/captura-home.png y descomentar la línea de abajo -->
<!-- ![Captura del Home](docs/captura-home.png) -->

## 🛠️ Tecnologías

- [React 19](https://react.dev) + [TypeScript](https://www.typescriptlang.org)
- [Vite](https://vite.dev) — servidor de desarrollo y build
- [React Router 8](https://reactrouter.com) — navegación entre páginas
- [Zod](https://zod.dev) — validación de formularios
- ESLint — revisión de estilo de código
- CSS propio (sin librerías de estilos), con los colores y medidas del Figma en variables (`src/components/estilos/estilos.css`)

## 📋 Requisitos previos

- Node.js 20 o superior
- npm

## 🚀 Instalación

```bash
git clone https://github.com/bootcamp-uchile-2026/grupo-4-frontend.git
cd grupo-4-frontend
npm install
npm run dev
```

Abre http://localhost:5173 en el navegador. El puerto es fijo (`vite.config.ts`): la API solo acepta pedidos desde `localhost:5173` y `127.0.0.1:5173`. Si está ocupado, ciérralo antes de correr `npm run dev`.

## 📜 Scripts

| Comando           | Qué hace                                          |
|-------------------|---------------------------------------------------|
| `npm run dev`     | Levanta el sitio en modo desarrollo               |
| `npm run build`   | Revisa tipos y genera la versión final en `dist/` |
| `npm run preview` | Muestra la versión final localmente               |
| `npm run lint`    | Revisa el código con ESLint                       |

## 🗺️ Páginas

| Ruta | Página |
|------|--------|
| `/` | Portada de bienvenida (Figma "0. home"): 3 versiones (productos, suscripción, productores) que se cambian con las miniaturas |
| `/tienda` | Inicio de la tienda: carrusel, categorías, destacados, productores y newsletter |
| `/catalogo` | Catálogo (PLP): filtros por categoría, productor, conservación y disponibilidad, orden y paginación de a 9 |
| `/producto/:id` | Ficha de producto (PDP): fotos, compra, acordeón de información, **reseñas** y "También te puede gustar" |
| `/productores` · `/productores/:id` | Productores y el perfil de cada uno con sus productos |
| `/categorias` | Categorías (solo ver) |
| `/carrito` | Carrito |
| `/checkout` → `/checkout/entrega` → `/checkout/pago` | Checkout en 3 pasos: Datos, Entrega y Pago |
| `/checkout/confirmacion/:numero` | Compra confirmada |
| `/suscripcion` | Planes de suscripción y "¿Cómo funciona?" |
| `/suscripcion/personaliza` → `/entregas` → `/pago` → `/confirmacion` | Pasos para suscribirse |
| `/cuenta` | Mi cuenta: resumen (o crear cuenta / iniciar sesión si no hay sesión) |
| `/cuenta/pedidos` · `/cuenta/pedidos/:numero` | Mis pedidos y el detalle de cada uno |
| `/cuenta/suscripcion` | Mi suscripción: pausar o cancelar |
| `/cuenta/favoritos` | Favoritos |
| `/cuenta/mis-datos` | Mis datos: datos personales, **direcciones de entrega** y cambiar contraseña |
| `/admin` | Panel de administración: resumen (solo rol ADMIN) |
| `/admin/productos` · `/admin/categorias` · `/admin/proveedores` · `/admin/usuarios` | CRUD de cada uno (solo rol ADMIN) |
| cualquier otra | Página no encontrada (404) |

## 🔌 API (backend)

El frontend usa la **LaSobremesa API**.
URL base (sin barra al final): https://13-184-190-150.sslip.io ·
Documentación Swagger: https://13-184-190-150.sslip.io/api

| Dónde | Endpoint | Para qué |
|-------|----------|----------|
| Home | `GET /categorias`, `GET /productos?orden=ventas&limite=5`, `GET /proveedores` | Categorías, más vendidos y productores |
| Catálogo | `GET /productos?pagina=1&limite=9&orden=precio_asc…` (+ filtros) | Productos paginados, filtrados y ordenados por la API |
| Ficha de producto | `GET /productos/{id}`, `GET /proveedores`, `GET /categorias/{id}` | El producto, su productor y su categoría |
| Ficha de producto | `GET /resenas?productoId=` · `POST /resenas` | Ver reseñas y dejar una (solo cuentas CLIENTE) |
| Productores | `GET /proveedores/{id}`, `GET /productos?proveedorId=` | Perfil y productos de un productor |
| Suscripción | `GET /suscripciones` | Precio y estado de los planes |
| Ingreso | `POST /registro`, `POST /autenticacion/login`, `POST /recuperacion-password`, `POST /recuperacion-password/confirmar` | Crear cuenta, iniciar sesión (el token dura 15 minutos) y recuperar contraseña con el código del correo (dura 15 minutos) |
| Mi cuenta | `GET /usuarios/me`, `PATCH /usuarios/me` | Ver y editar mis datos y mi contraseña (pide `passwordActual`) |
| Favoritos | `GET/POST/DELETE /usuarios/me/favoritos` | Los ♡ de cada cuenta |
| Carrito | `GET/DELETE /carrito`, `POST/PATCH/DELETE /carrito/items` | Con sesión, el carrito también se guarda en la cuenta |
| Admin | `/productos`, `/categorias`, `/proveedores`, `/usuarios`, `/roles`, `/productos/{id}/stock`, `/pedidos` | CRUD, fotos (`POST /…/{id}/imagenes`), resumen y ranking (`GET /productos?orden=ventas`), con `Authorization: Bearer <token>` |

## 💾 Qué se guarda en el navegador

Algunas cosas todavía no existen en la API, así que se guardan en `localStorage`
con el hook `useEstadoGuardado` (no se pierden al recargar):

| Clave | Qué guarda |
|-------|------------|
| `sobremesa-usuario-api` | Quién inició sesión (nombre, email, rol y token) |
| `sobremesa-carrito-api` | El carrito (sin sesión, o como copia del de la cuenta) |
| `sobremesa-pedidos-api` | Los pedidos hechos en el checkout |
| `sobremesa-checkout-borrador` | Lo que se va escribiendo en los pasos del checkout |
| `sobremesa-suscripcion-v2` · `sobremesa-suscripcion-borrador` | La suscripción y lo que se va eligiendo al suscribirse |
| `sobremesa-direcciones` | Las direcciones de entrega de Mis datos (cada una con el email de su cuenta) |

> 🔒 Los datos de tarjetas **nunca** se guardan ni se envían.

## 🔐 Cuentas y panel de administración

Hay **un solo ingreso** para todos (en Mi cuenta, y también en modales del Checkout, la Suscripción, los ♡ y las reseñas).
Las cuentas creadas desde la web quedan siempre como **CLIENTE**: solo un ADMIN puede cambiar roles.

```
Crear cuenta ── POST /registro (rol CLIENTE) ──┐
      ↕ (enlace "Inicia sesión" / "Crea una") │
Iniciar sesión ────────────────────────────────┤
                                               ▼
                    iniciarSesion() en datos/api.ts
                       ├─ POST /autenticacion/login → { access_token }
                       └─ GET /usuarios/me (con el token) → nombre, apellido, email, rol
                                               ▼
                    App guarda el usuario (con rol y token) → "Hola, Camilo"
                                               │
                    ¿rol === "ADMIN"? → el menú de Mi cuenta muestra
                                         "Panel de administración"

Alguien escribe /admin/productos
   └─ RutaAdmin: ¿no hay usuario o su rol no es ADMIN? → <Navigate to="/cuenta" />

Dentro del panel, cada acción envía "Authorization: Bearer <token>"
   ├─ Crear  → POST
   ├─ Editar → PATCH /…/id
   ├─ Borrar → DELETE /…/id
   └─ Después de 15 min → 401 → "Tu sesión expiró…"
```

## 📁 Estructura

```
src/
├── pages/        # Una página por ruta (Home, PLP, PDP, Checkout..., y admin/ con el panel)
├── components/   # Piezas de cada sección (catalogo, ficha_producto, checkout, cuenta, admin...)
│   └── estilos/  # estilos.css: colores, letras y medidas del Figma, y los botones
├── datos/        # Conexión con la API (api.ts), validaciones con Zod y tipos de cada parte
├── hooks/        # Hooks propios (useEstadoGuardado → localStorage)
├── assets/       # Logo, íconos del Figma e imágenes
├── App.tsx       # Datos compartidos (usuario, carrito, favoritos, direcciones...) y todas las rutas
└── main.tsx      # Punto de entrada

prototipos/       # Maquetas HTML de antes de React (Home, PLP, PDP...). La app no las usa: ver prototipos/README.md
```

## 🌿 Flujo de trabajo

- `main`: versión estable · `develop`: integración
- Cada tarea en su rama: `feature/<número>` (ej: `feature/85`), creada desde `develop`
- Pull Request hacia `develop`, con al menos 1 revisión del equipo
- Mensajes de commit en español, en presente: "Se agrega el componente Productor"

## ✍️ Convenciones

- Componentes en PascalCase (`TarjetaPlan`), archivos en snake_case (`tarjeta_plan.tsx`)
- Cada archivo empieza con un comentario `RESUMEN:` que cuenta qué hace
- Comentarios en español, explicando el "por qué"
- Correr `npm run lint` y `npm run build` antes de abrir un PR

## 👥 Equipo

| Nombre   | GitHub     |
|----------|------------|
| [Nombre] | [@usuario] |

## 📄 Licencia

MIT — ver [LICENSE](LICENSE).
