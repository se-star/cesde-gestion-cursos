# Gestión de cursos — Cesde

Aplicación web para administrar los cursos del programa Técnico Laboral como Asistente en Desarrollo de Software y los docentes que los dictan.

Permite agregar, consultar, editar y eliminar cursos y docentes, con tres filtros de búsqueda, validación de formularios y una interfaz que se adapta a celular, tableta y escritorio.

Prueba de idoneidad docente — submódulos de Front.

---

## Tecnologías

| Componente | Herramienta | Por qué |
|---|---|---|
| Interfaz | Vue 3 (build global desde CDN) | Reactividad sin paso de compilación: el proyecto se clona y se ejecuta sin `build` |
| API simulada | JSON-Server | Requisito de la prueba; genera una API REST completa a partir de `db.json` |
| Estilos | CSS propio con variables | Sin framework: el diseño responsive queda explícito y es legible para un estudiante |
| Servidor estático | http-server | Sirve la aplicación por HTTP para evitar restricciones del protocolo `file://` |

---

## Requisitos previos

- **Node.js 18 o superior.** Verifíquelo con `node --version`.
- npm (viene incluido con Node.js).

---

## Instalación y ejecución

### 1. Clonar el repositorio

```bash
git clone https://github.com/USUARIO/cesde-gestion-cursos.git
cd cesde-gestion-cursos
```

### 2. Instalar las dependencias

```bash
npm install
```

### 3. Levantar la API (primera terminal)

```bash
npm run api
```

Debe quedar escuchando en `http://localhost:3000`. Compruébelo abriendo <http://localhost:3000/cursos> en el navegador: debe ver el listado de cursos en formato JSON.

**Deje esta terminal abierta.** Si la cierra, la aplicación pierde la conexión con los datos.

### 4. Levantar la aplicación (segunda terminal)

```bash
npm run web
```

El navegador se abre automáticamente en `http://localhost:5500`.

> Si prefiere no usar `http-server`, puede abrir `index.html` con la extensión **Live Server** de Visual Studio Code. Lo que no se recomienda es abrir el archivo con doble clic: algunos navegadores bloquean las peticiones `fetch` desde el protocolo `file://`.

### 5. Restablecer los datos de ejemplo

Los cambios se escriben directamente en `db.json`. Para volver al estado inicial, restaure el archivo:

```bash
git checkout db.json
```

---

## Estructura del proyecto

```
cesde-gestion-cursos/
├── index.html          Estructura de la interfaz y plantillas de Vue
├── css/
│   └── estilos.css     Variables, componentes y reglas responsive
├── js/
│   └── app.js          Estado, filtros, validaciones y llamados a la API
├── db.json             Base de datos simulada que consume JSON-Server
├── package.json        Dependencias y scripts de ejecución
└── README.md
```

---

## Modelo de datos

Dos entidades con una relación **uno a muchos**: un docente dicta muchos cursos y cada curso tiene un docente asignado.

```
DOCENTE                          CURSO
─────────────                    ──────────────────
id                    1 ────< N  id
nombre                           nombre
documento                        descripcion
correo                           duracionSemanas
                                 precio
                                 fechaInicio
                                 docenteId  (FK → DOCENTE.id)
```

### Campos

**Curso**

| Campo | Tipo | Descripción |
|---|---|---|
| `nombre` | texto | Nombre del curso |
| `descripcion` | texto | Descripción del contenido |
| `duracionSemanas` | entero | Duración en semanas |
| `precio` | decimal | Valor en pesos colombianos |
| `fechaInicio` | fecha y hora | Inicio del curso |
| `docenteId` | entero | Docente que lo dicta |

**Docente**

| Campo | Tipo | Descripción |
|---|---|---|
| `nombre` | texto | Nombre completo |
| `documento` | texto | Número de documento, único |
| `correo` | texto | Correo electrónico |

---

## Endpoints que expone JSON-Server

| Método | Ruta | Acción |
|---|---|---|
| GET | `/cursos` | Listar todos los cursos |
| POST | `/cursos` | Crear un curso |
| PUT | `/cursos/:id` | Actualizar un curso |
| DELETE | `/cursos/:id` | Eliminar un curso |
| GET | `/docentes` | Listar todos los docentes |
| POST | `/docentes` | Crear un docente |
| PUT | `/docentes/:id` | Actualizar un docente |
| DELETE | `/docentes/:id` | Eliminar un docente |

---

## Filtros de búsqueda

Los tres filtros son **acumulativos**: se aplican en cadena sobre el mismo listado, de modo que se pueden combinar entre sí.

1. **Texto libre** — busca coincidencias parciales, sin distinguir mayúsculas, en el nombre y en la descripción del curso.
2. **Docente** — muestra únicamente los cursos asignados al docente seleccionado.
3. **Precio máximo** — control deslizante que descarta los cursos que superen el valor elegido. Su tope se calcula automáticamente a partir del curso más costoso.

El botón **Limpiar** restablece los tres a la vez, y el contador de resultados indica cuántos cursos quedaron visibles frente al total.

---

## Validación de formularios

Ninguna operación llega a la API si el formulario tiene errores. Cada mensaje aparece junto al campo correspondiente y explica qué se espera, no solo que el dato está mal.

**Curso**

- Nombre: obligatorio, mínimo 5 caracteres.
- Descripción: obligatoria, mínimo 15 caracteres.
- Duración: número entero mayor que cero.
- Precio: obligatorio, no puede ser negativo.
- Fecha de inicio: obligatoria.
- Docente: obligatorio, debe existir en el sistema.

**Docente**

- Nombre: obligatorio, mínimo 5 caracteres.
- Documento: entre 6 y 12 dígitos, sin puntos ni espacios, y no puede repetirse.
- Correo: obligatorio y con formato válido.

**Regla de integridad.** No se permite eliminar un docente que tenga cursos asignados. La aplicación indica cuántos son y pide reasignarlos primero. Es el equivalente en la interfaz a una restricción de llave foránea con `ON DELETE RESTRICT`.

---

## Decisiones de diseño

**Vue desde CDN en lugar de Vite.** El proyecto se clona y se ejecuta sin compilar. Para un estudiante de técnico laboral esto elimina una capa de herramientas entre él y el código que quiere entender, y hace que la aplicación siga funcionando dentro de cinco años sin importar qué pasó con las versiones del empaquetador.

**Options API en lugar de Composition API.** La separación entre `data`, `computed` y `methods` hace visible la arquitectura del componente. Es más fácil de leer para quien está aprendiendo el patrón de reactividad por primera vez.

**CSS propio en lugar de un framework.** Con Bootstrap el diseño responsive se resuelve escribiendo nombres de clases; escribiéndolo a mano, las media queries y la rejilla quedan a la vista. En la tabla de docentes, por ejemplo, se puede leer exactamente cómo pasa de filas a tarjetas apiladas en pantallas menores a 700 px.

**Estado del curso comunicado por color.** Cada tarjeta calcula si el curso está en marcha, próximo a iniciar o programado a partir de su fecha, y lo muestra con una franja y una etiqueta. Es información que ya existía en los datos y que no obligaba al usuario a hacer la cuenta mentalmente.

**Accesibilidad.** Todos los campos tienen `label` asociado, los diálogos declaran `role="dialog"` y el foco del teclado siempre es visible.

---

## Cómo usaría este proyecto en clase

Está escrito para poder desarmarse frente al grupo. Tres usos concretos:

**Como código base para enseñar consumo de APIs.** Se entrega funcionando y se les pide agregar un cuarto filtro, por duración. Obliga a leer el `computed` de `cursosFiltrados`, entender por qué los filtros se encadenan y replicar el patrón. Es una tarea corta con resultado visible, que es lo que sostiene la motivación de un estudiante que empieza.

**Como puente entre el front y las bases de datos.** `db.json` es el modelo entidad-relación hecho visible: dos colecciones y una llave foránea. Antes de escribir una línea de SQL, el estudiante ya vio para qué sirve `docenteId` y qué pasa si borra un docente que tiene cursos. Cuando después llega la clase de integridad referencial, el concepto ya tiene un referente concreto.

**Como ejercicio de lectura de código ajeno.** Leer código que uno no escribió es la habilidad que más se necesita en el primer empleo y la que menos se practica en clase. Un ejercicio de una sesión: entregar la aplicación con tres errores introducidos a propósito y pedir que los encuentren usando las herramientas de desarrollo del navegador.

---

## Autor

Sebastián José Calao Durango
Licenciado en Informática · Maestría en Inteligencia Artificial (UNIR, en curso)
