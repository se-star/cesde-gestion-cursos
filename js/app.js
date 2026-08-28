/* =========================================================================
   Gestión de cursos — Cesde
   Aplicación Vue 3 que consume una API REST servida por JSON-Server.

   Organización del archivo:
     1. Configuración
     2. Estado (data)
     3. Propiedades calculadas (computed)
     4. Métodos: carga de datos, CRUD de cursos, CRUD de docentes,
        validaciones y utilidades de formato.
   ========================================================================= */

const { createApp } = Vue;

/* 1. CONFIGURACIÓN ------------------------------------------------------- */
const URL_API = 'http://localhost:3000';
/* Valores iniciales de los formularios. Se usan funciones para que cada
   vez que se abra el formulario se obtenga un objeto nuevo y no una
   referencia compartida. */
function cursoVacio() {
  return ({
    nombre: '',
    descripcion: '',
    duracionSemanas: null,
    precio: null,
    fechaInicio: '',
    docenteId: ''
  });
}

const docenteVacio = () => ({
  nombre: '',
  documento: '',
  correo: ''
});

createApp({
  /* 2. ESTADO ------------------------------------------------------------ */
  data() {
    return {
      vista: 'cursos',

      cursos: [],
      docentes: [],

      cargando: true,
      guardando: false,
      aviso: { texto: '', tipo: 'info' },

      // Filtros de búsqueda de cursos
      filtros: {
        texto: '',
        docenteId: '',
        precioMaximo: 2000000
      },

      // Formulario de curso
      formularioCursoAbierto: false,
      cursoEnEdicion: null,
      formCurso: cursoVacio(),
      erroresCurso: {},

      // Formulario de docente
      formularioDocenteAbierto: false,
      docenteEnEdicion: null,
      formDocente: docenteVacio(),
      erroresDocente: {}
    };
  },

  /* 3. PROPIEDADES CALCULADAS -------------------------------------------- */
  computed: {
    /* Tope del control deslizante de precio: el curso más caro, redondeado
       hacia arriba para que el filtro siempre alcance a incluirlo. */
    precioTope() {
      if (this.cursos.length === 0) return 2000000;
      const mayor = Math.max(...this.cursos.map(c => Number(c.precio) || 0));
      return Math.ceil(mayor / 100000) * 100000;
    },

    /* Los tres filtros se aplican en cadena sobre el mismo arreglo. */
    cursosFiltrados() {
      const texto = this.filtros.texto.toLowerCase();

      return this.cursos.filter(curso => {
        // Filtro 1: texto libre en nombre o descripción
        const coincideTexto =
          texto === '' ||
          curso.nombre.toLowerCase().includes(texto) ||
          curso.descripcion.toLowerCase().includes(texto);

        // Filtro 2: docente asignado
        const coincideDocente =
          this.filtros.docenteId === '' ||
          String(curso.docenteId) === this.filtros.docenteId;

        // Filtro 3: precio máximo
        const coincidePrecio = Number(curso.precio) <= this.filtros.precioMaximo;

        return coincideTexto && coincideDocente && coincidePrecio;
      });
    },

    hayFiltrosActivos() {
      return this.filtros.texto !== '' ||
             this.filtros.docenteId !== '' ||
             this.filtros.precioMaximo < this.precioTope;
    }
  },

  /* 4. MÉTODOS ------------------------------------------------------------ */
  methods: {

    /* ---------- Carga inicial ---------- */
    async cargarDatos() {
      this.cargando = true;
      try {
        const [respCursos, respDocentes] = await Promise.all([
          fetch(`${URL_API}/cursos`),
          fetch(`${URL_API}/docentes`)
        ]);

        if (!respCursos.ok || !respDocentes.ok) {
          throw new Error('La API respondió con un error.');
        }

        this.cursos = await respCursos.json();
        this.docentes = await respDocentes.json();
        this.filtros.precioMaximo = this.precioTope;
      } catch (error) {
        this.mostrarAviso(
          'No fue posible conectar con la API. Verifique que JSON-Server esté ejecutándose en el puerto 3000 con el comando: npm run api',
          'error'
        );
      } finally {
        this.cargando = false;
      }
    },

    /* ---------- CRUD de cursos ---------- */
    abrirFormularioCurso(curso = null) {
      this.erroresCurso = {};
      this.cursoEnEdicion = curso;
      this.formCurso = curso ? { ...curso } : cursoVacio();
      this.formularioCursoAbierto = true;
    },

    cerrarFormularioCurso() {
      this.formularioCursoAbierto = false;
      this.cursoEnEdicion = null;
      this.erroresCurso = {};
    },

    async guardarCurso() {
      if (!this.validarCurso()) return;

      this.guardando = true;
      const datos = {
        nombre: this.formCurso.nombre,
        descripcion: this.formCurso.descripcion,
        duracionSemanas: Number(this.formCurso.duracionSemanas),
        precio: Number(this.formCurso.precio),
        fechaInicio: this.formCurso.fechaInicio,
        docenteId: Number(this.formCurso.docenteId)
      };

      try {
        if (this.cursoEnEdicion) {
          // Editar: PUT /cursos/:id
          const resp = await fetch(`${URL_API}/cursos/${this.cursoEnEdicion.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(datos)
          });
          if (!resp.ok) throw new Error();
          const actualizado = await resp.json();
          const i = this.cursos.findIndex(c => c.id === this.cursoEnEdicion.id);
          this.cursos.splice(i, 1, actualizado);
          this.mostrarAviso('Curso actualizado.', 'exito');
        } else {
          // Agregar: POST /cursos
          const resp = await fetch(`${URL_API}/cursos`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(datos)
          });
          if (!resp.ok) throw new Error();
          this.cursos.push(await resp.json());
          this.mostrarAviso('Curso agregado.', 'exito');
        }
        this.filtros.precioMaximo = this.precioTope;
        this.cerrarFormularioCurso();
      } catch (error) {
        this.mostrarAviso('No se pudo guardar el curso. Revise la conexión con la API.', 'error');
      } finally {
        this.guardando = false;
      }
    },

    async eliminarCurso(curso) {
      if (!confirm(`¿Eliminar el curso "${curso.nombre}"? Esta acción no se puede deshacer.`)) return;

      try {
        const resp = await fetch(`${URL_API}/cursos/${curso.id}`, { method: 'DELETE' });
        if (!resp.ok) throw new Error();
        this.cursos = this.cursos.filter(c => c.id !== curso.id);
        this.mostrarAviso('Curso eliminado.', 'exito');
      } catch (error) {
        this.mostrarAviso('No se pudo eliminar el curso.', 'error');
      }
    },

    /* ---------- CRUD de docentes ---------- */
    abrirFormularioDocente(docente = null) {
      this.erroresDocente = {};
      this.docenteEnEdicion = docente;
      this.formDocente = docente ? { ...docente } : docenteVacio();
      this.formularioDocenteAbierto = true;
    },

    cerrarFormularioDocente() {
      this.formularioDocenteAbierto = false;
      this.docenteEnEdicion = null;
      this.erroresDocente = {};
    },

    async guardarDocente() {
      if (!this.validarDocente()) return;

      this.guardando = true;
      const datos = {
        nombre: this.formDocente.nombre,
        documento: this.formDocente.documento,
        correo: this.formDocente.correo
      };

      try {
        if (this.docenteEnEdicion) {
          const resp = await fetch(`${URL_API}/docentes/${this.docenteEnEdicion.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(datos)
          });
          if (!resp.ok) throw new Error();
          const actualizado = await resp.json();
          const i = this.docentes.findIndex(d => d.id === this.docenteEnEdicion.id);
          this.docentes.splice(i, 1, actualizado);
          this.mostrarAviso('Docente actualizado.', 'exito');
        } else {
          const resp = await fetch(`${URL_API}/docentes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(datos)
          });
          if (!resp.ok) throw new Error();
          this.docentes.push(await resp.json());
          this.mostrarAviso('Docente agregado.', 'exito');
        }
        this.cerrarFormularioDocente();
      } catch (error) {
        this.mostrarAviso('No se pudo guardar el docente.', 'error');
      } finally {
        this.guardando = false;
      }
    },

    async eliminarDocente(docente) {
      // Regla de negocio: no se permite dejar cursos sin docente asignado.
      const asignados = this.cursosPorDocente(docente.id);
      if (asignados > 0) {
        this.mostrarAviso(
          `${docente.nombre} tiene ${asignados} curso(s) asignado(s). Reasigne esos cursos antes de eliminar el docente.`,
          'error'
        );
        return;
      }

      if (!confirm(`¿Eliminar a ${docente.nombre}?`)) return;

      try {
        const resp = await fetch(`${URL_API}/docentes/${docente.id}`, { method: 'DELETE' });
        if (!resp.ok) throw new Error();
        this.docentes = this.docentes.filter(d => d.id !== docente.id);
        this.mostrarAviso('Docente eliminado.', 'exito');
      } catch (error) {
        this.mostrarAviso('No se pudo eliminar el docente.', 'error');
      }
    },

    /* ---------- Validaciones ---------- */
    validarCurso() {
      const e = {};
      const f = this.formCurso;

      if (!f.nombre) {
        e.nombre = 'Escriba el nombre del curso.';
      } else if (f.nombre.length < 5) {
        e.nombre = 'El nombre debe tener al menos 5 caracteres.';
      }

      if (!f.descripcion) {
        e.descripcion = 'Escriba una descripción del curso.';
      } else if (f.descripcion.length < 15) {
        e.descripcion = 'La descripción debe tener al menos 15 caracteres.';
      }

      if (f.duracionSemanas === null || f.duracionSemanas === '') {
        e.duracionSemanas = 'Indique la duración.';
      } else if (!Number.isInteger(Number(f.duracionSemanas)) || Number(f.duracionSemanas) < 1) {
        e.duracionSemanas = 'La duración debe ser un número entero mayor que cero.';
      }

      if (f.precio === null || f.precio === '') {
        e.precio = 'Indique el precio.';
      } else if (Number(f.precio) < 0) {
        e.precio = 'El precio no puede ser negativo.';
      }

      if (!f.fechaInicio) {
        e.fechaInicio = 'Seleccione la fecha y hora de inicio.';
      }

      if (!f.docenteId) {
        e.docenteId = 'Asigne un docente al curso.';
      }

      this.erroresCurso = e;
      return Object.keys(e).length === 0;
    },

    validarDocente() {
      const e = {};
      const f = this.formDocente;
      const patronCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

      if (!f.nombre) {
        e.nombre = 'Escriba el nombre del docente.';
      } else if (f.nombre.length < 5) {
        e.nombre = 'El nombre debe tener al menos 5 caracteres.';
      }

      if (!f.documento) {
        e.documento = 'Escriba el número de documento.';
      } else if (!/^\d{6,12}$/.test(f.documento)) {
        e.documento = 'El documento debe tener entre 6 y 12 dígitos, sin puntos ni espacios.';
      } else if (this.documentoRepetido(f.documento)) {
        e.documento = 'Ya existe un docente registrado con ese documento.';
      }

      if (!f.correo) {
        e.correo = 'Escriba el correo electrónico.';
      } else if (!patronCorreo.test(f.correo)) {
        e.correo = 'El correo no tiene un formato válido.';
      }

      this.erroresDocente = e;
      return Object.keys(e).length === 0;
    },

    documentoRepetido(documento) {
      return this.docentes.some(d =>
        d.documento === documento &&
        (!this.docenteEnEdicion || d.id !== this.docenteEnEdicion.id)
      );
    },

    /* ---------- Utilidades ---------- */
    nombreDocente(docenteId) {
      const docente = this.docentes.find(d => d.id === Number(docenteId));
      return docente ? docente.nombre : 'Sin asignar';
    },

    cursosPorDocente(docenteId) {
      return this.cursos.filter(c => Number(c.docenteId) === Number(docenteId)).length;
    },

    /* Clasifica el curso según su fecha de inicio, para la etiqueta de color. */
    estadoCurso(curso) {
      const inicio = new Date(curso.fechaInicio);
      const hoy = new Date();
      const dias = Math.ceil((inicio - hoy) / (1000 * 60 * 60 * 24));

      if (dias < 0) return { clave: 'curso', texto: 'En curso' };
      if (dias <= 30) return { clave: 'pronto', texto: `Inicia en ${dias} día(s)` };
      return { clave: 'programado', texto: 'Programado' };
    },

    formatearPrecio(valor) {
      return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        maximumFractionDigits: 0
      }).format(Number(valor) || 0);
    },

    formatearFecha(valor) {
      if (!valor) return '—';
      return new Date(valor).toLocaleString('es-CO', {
        day: '2-digit', month: 'long', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
      });
    },

    limpiarFiltros() {
      this.filtros.texto = '';
      this.filtros.docenteId = '';
      this.filtros.precioMaximo = this.precioTope;
    },

    mostrarAviso(texto, tipo = 'info') {
      this.aviso = { texto, tipo };
      if (tipo !== 'error') {
        setTimeout(() => { this.aviso = { texto: '', tipo: 'info' }; }, 4000);
      }
    }
  },

  /* Se ejecuta cuando la aplicación se monta en el DOM. */
  mounted() {
    this.cargarDatos();
  }
}).mount('#app');
