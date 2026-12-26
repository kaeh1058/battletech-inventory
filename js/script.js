// GENERAR IDENTIFICADORES ÚNICOS

function generarId() {

    return crypto.randomUUID();

}

// BUSCAR INFORMACIÓN EN CAMOSPECS.COM

function cargarFaccionesCamoSpecs() {
    const selectorFaccion = document.getElementById("faccion");

    selectorFaccion.innerHTML = '<option value="">Facción...</option>';

    Object.keys(datosCamoSpecs).sort().forEach(faccion => {
        const opcion = document.createElement("option");

        opcion.value = faccion;
        opcion.textContent = faccion;

        selectorFaccion.appendChild(opcion);
    });
}

function cargarUnidadesCamoSpecs(faccion) {
    const selectorUnidad = document.getElementById("unidad");

    selectorUnidad.innerHTML = '<option value="">Selecciona una unidad...</option>';

    if (!faccion || !datosCamoSpecs[faccion]) {
        selectorUnidad.disabled = true;
        return;
    }

    datosCamoSpecs[faccion].slice().sort((a, b) =>
        a.nombre.localeCompare(b.nombre)
    ).forEach(unidad => {
        const opcion = document.createElement("option");

        opcion.value = unidad.nombre;
        opcion.textContent = unidad.nombre;

        selectorUnidad.appendChild(opcion);
    });

    selectorUnidad.disabled = false;
}

document.getElementById("faccion").addEventListener("change", function () {
    cargarUnidadesCamoSpecs(this.value);
});

document.getElementById("unidad").addEventListener("change", function () {

    const faccion = document.getElementById("faccion").value;
    const unidad = datosCamoSpecs[faccion].find(item => item.nombre === this.value);

    urlCamoSpecsSeleccionada = unidad ? unidad.url : "";

});

// BUSCAR INFORMACIÓN EN SARNA.NET

async function buscarEnSarna(nombre) {
    const idBusqueda = ++busquedaSarnaActual;

    try {
        const respuesta = await fetch(
            `https://www.sarna.net/wiki/api.php?action=query&list=search&srsearch=${encodeURIComponent(nombre)}&format=json&origin=*`
        );

        const datos = await respuesta.json();

        if (idBusqueda !== busquedaSarnaActual) {
            return;
        }

        const contenedor = document.getElementById("resultados-sarna");

        contenedor.innerHTML = "";
        contenedor.style.display = "block";

        datos.query.search.forEach(resultado => {
            const elemento = document.createElement("div");

            elemento.className = "resultado-sarna";
            elemento.textContent = resultado.title;

            elemento.onclick = function () {
                document.getElementById("nombre").value = resultado.title;

                urlSarnaSeleccionada = "https://www.sarna.net/wiki/" +
                    encodeURIComponent(resultado.title.replace(/ /g, "_"));

                contenedor.style.display = "none";

                console.log("URL de Sarna seleccionada:", urlSarnaSeleccionada);
            };

            contenedor.appendChild(elemento);
        });

    } catch (error) {
        console.error("Error al consultar Sarna.net:", error);
    }
}

document.getElementById("nombre").addEventListener("input", function () {
    const nombre = this.value.trim();

    clearTimeout(temporizadorSarna);

    if (nombre.length >= 2) {
        temporizadorSarna = setTimeout(() => {
            buscarEnSarna(nombre);
        }, 400);
    } else {
        busquedaSarnaActual++;
        document.getElementById("resultados-sarna").style.display = "none";
    }
});

// DETECTAR SI TRABAJAMOS EN LOCALHOST
const modoLocal = location.hostname === "localhost" ||
    location.hostname === "127.0.0.1";

// CARPETA DE ALMACENAMIENTO DE IMÁGENES

let carpetaImagenes = null;

let miniaturaEnEdicion = null;

// SARNA.NET
let urlSarnaSeleccionada = "";
let temporizadorSarna;
let busquedaSarnaActual = 0;

// CAMOSPECS
let urlCamoSpecsSeleccionada = "";
let temporizadorCamoSpecs;
let busquedaCamoSpecsActual = 0;
let faccionesCamoSpecs = [];


// BASE DE DATOS PARA RECORDAR LA CARPETA

function abrirBaseDatos() {

    return new Promise((resolve, reject) => {

        const solicitud = indexedDB.open("BattleTechInventory", 1);

        solicitud.onupgradeneeded = function () {

            const db = solicitud.result;

            db.createObjectStore("carpetas");

        };

        solicitud.onsuccess = function () {

            resolve(solicitud.result);

        };

        solicitud.onerror = function () {

            reject(solicitud.error);

        };

    });

}

// CARGAR DATOS GUARDADOS

const datosGuardados = JSON.parse(
    localStorage.getItem("miniaturas")
) || [];

let miniaturas = datosGuardados.map((miniatura) => {

    // Si el dato antiguo es un texto, lo convertimos en objeto

    if (typeof miniatura === "string") {

        return {
            id: generarId(),
            nombre: miniatura
        };

    }

    // Si ya es un objeto, lo conservamos

    return miniatura;

});

// FOTOGRAFÍAS PENDIENTES DE GUARDAR
let archivosSeleccionados = [];

// RECORDAR LA FOTOGRAFÍA MOSTRADA EN CADA MINIATURA
let indicesFotografias = {};

// DATOS DE LA FOTOGRAFÍA MOSTRADA EN EL VISOR
let fotografiasVisor = [];
let indiceVisor = 0;

// GUARDAR DATOS

function guardar() {

    localStorage.setItem(
        "miniaturas",
        JSON.stringify(miniaturas)
    );

}

// FORMATEAR FECHAS
function formatearFecha(fecha) {

    const partes = fecha.split("-");

    return partes[2] + "/" + partes[1] + "/" + partes[0];

}

// MOSTRAR MINIATURAS Y ACTUALIZAR CONTADOR

function mostrar() {

    const coleccion = document.getElementById("coleccion");

    const contador = document.getElementById("contador");

    const busqueda = document.getElementById("busqueda");

    const textoBusqueda = busqueda.value.trim().toLowerCase();

    coleccion.innerHTML = "";

    contador.textContent =
        "Miniaturas registradas: " + miniaturas.length;

    let encontradas = 0;

    miniaturas.forEach((miniatura) => {

        const coincide = miniatura.nombre.toLowerCase().includes(textoBusqueda);

        if (!coincide) {

            return;

        }

        encontradas = encontradas + 1;

        // CREAR TARJETA

        const elemento = document.createElement("div");

        elemento.className = "miniatura";

        elemento.dataset.id = miniatura.id;

        const informacion = document.createElement("div");

        informacion.className = "informacion-miniatura";

        // NOMBRE

        const titulo = document.createElement("h3");

        titulo.textContent = miniatura.nombre;

        informacion.appendChild(titulo);


        // GALERÍA DE FOTOGRAFÍAS
        const galeria = document.createElement("div");
        galeria.className = "galeria-miniatura";

        const imagen = document.createElement("img");

        const fotografias = miniatura.imagenes || [];

        let indice = indicesFotografias[miniatura.id] || 0;

        // Evitar índices fuera del rango si cambia la galería
        if (indice >= fotografias.length) {
            indice = 0;
            indicesFotografias[miniatura.id] = 0;
        }

        if (fotografias.length > 0) {
            imagen.src = fotografias[indice];
        } else {
            imagen.src = "images/imagen-predeterminada.webp";
        }

        imagen.alt = miniatura.nombre;
        imagen.className = "imagen-miniatura";

        // ABRIR EL VISOR AL PULSAR LA FOTOGRAFÍA
        imagen.style.cursor = "zoom-in";

        imagen.addEventListener("click", function () {

            console.log("CLIC EN FOTOGRAFÍA DETECTADO");

            abrirVisor(fotografias, indice);

        });

        galeria.appendChild(imagen);

        // NAVEGACIÓN ENTRE FOTOGRAFÍAS
        if (fotografias.length > 1) {

            const navegacion = document.createElement("div");
            navegacion.className = "navegacion-fotografias";

            const anterior = document.createElement("button");
            anterior.type = "button";
            anterior.className = "flecha-fotografia";
            anterior.textContent = "‹";

            const contadorFotos = document.createElement("span");
            contadorFotos.className = "contador-fotografias";

            const siguiente = document.createElement("button");
            siguiente.type = "button";
            siguiente.className = "flecha-fotografia";
            siguiente.textContent = "›";

            function actualizarGaleria() {
                imagen.src = fotografias[indice];
                contadorFotos.textContent =
                    (indice + 1) + " / " + fotografias.length;

                anterior.disabled = indice === 0;
                siguiente.disabled = indice === fotografias.length - 1;

                indicesFotografias[miniatura.id] = indice;
            }

            anterior.onclick = function () {
                if (indice > 0) {
                    indice--;
                    actualizarGaleria();
                }
            };

            siguiente.onclick = function () {
                if (indice < fotografias.length - 1) {
                    indice++;
                    actualizarGaleria();
                }
            };

            navegacion.appendChild(anterior);
            navegacion.appendChild(contadorFotos);
            navegacion.appendChild(siguiente);

            galeria.appendChild(navegacion);

            actualizarGaleria();
        }

        elemento.appendChild(galeria);


        // VARIANTE

        if (miniatura.variante) {

            const variante = document.createElement("p");

            const etiqueta = document.createElement("strong");
            etiqueta.textContent = "Variante: ";

            variante.appendChild(etiqueta);
            variante.appendChild(document.createTextNode(miniatura.variante));

            informacion.appendChild(variante);

        }

        // TONELAJE

        if (miniatura.tonelaje) {

            const tonelaje = document.createElement("p");

            const etiqueta = document.createElement("strong");
            etiqueta.textContent = "Tonelaje: ";

            tonelaje.appendChild(etiqueta);
            tonelaje.appendChild(document.createTextNode(miniatura.tonelaje + " t"));

            informacion.appendChild(tonelaje);

        }

        // CLASE

        if (miniatura.clase) {

            const clase = document.createElement("p");

            const etiqueta = document.createElement("strong");
            etiqueta.textContent = "Clase: ";

            clase.appendChild(etiqueta);
            clase.appendChild(document.createTextNode(miniatura.clase));

            informacion.appendChild(clase);

        }

        // FACCION

        if (miniatura.faccion) {

            const faccion = document.createElement("p");

            const etiqueta = document.createElement("strong");
            etiqueta.textContent = "Facción: ";

            faccion.appendChild(etiqueta);
            faccion.appendChild(document.createTextNode(miniatura.faccion));

            informacion.appendChild(faccion);

        }

        // UNIDAD

        if (miniatura.unidad) {

            const unidad = document.createElement("p");

            const etiqueta = document.createElement("strong");
            etiqueta.textContent = "Unidad: ";

            unidad.appendChild(etiqueta);
            unidad.appendChild(document.createTextNode(miniatura.unidad));

            informacion.appendChild(unidad);

        }

        // ORIGEN

        if (miniatura.origen) {

            const origen = document.createElement("p");

            const etiqueta = document.createElement("strong");
            etiqueta.textContent = "Origen: ";

            origen.appendChild(etiqueta);
            origen.appendChild(document.createTextNode(miniatura.origen));

            informacion.appendChild(origen);

        }

        // FECHA DE INICIO DE PINTURA

        if (miniatura.fechaInicio) {

            const fechaInicio = document.createElement("p");

            const etiqueta = document.createElement("strong");
            etiqueta.textContent = "Inicio de pintura: ";

            fechaInicio.appendChild(etiqueta);
            fechaInicio.appendChild(
                document.createTextNode(formatearFecha(miniatura.fechaInicio))
            );

            informacion.appendChild(fechaInicio);

        }

        // FECHA DE FINALIZACIÓN DE PINTURA

        if (miniatura.fechaFin) {

            const fechaFin = document.createElement("p");

            const etiqueta = document.createElement("strong");
            etiqueta.textContent = "Fin de pintura: ";

            fechaFin.appendChild(etiqueta);
            fechaFin.appendChild(
                document.createTextNode(formatearFecha(miniatura.fechaFin))
            );

            informacion.appendChild(fechaFin);

        }

        // ENLACE A SARNA.NET
        if (miniatura.urlSarna) {
            const enlaceSarna = document.createElement("a");
            enlaceSarna.href = miniatura.urlSarna;
            enlaceSarna.textContent = "Ver mech en Sarna.net";
            enlaceSarna.className = "enlace-sarna";
            enlaceSarna.target = "_blank";
            enlaceSarna.rel = "noopener noreferrer";

            informacion.appendChild(enlaceSarna);
        }

        // ENLACE A CAMOSPECS
        if (miniatura.urlCamoSpecs) {
            const enlaceCamoSpecs = document.createElement("a");
            enlaceCamoSpecs.href = miniatura.urlCamoSpecs;
            enlaceCamoSpecs.textContent = "Ver unidad en CamoSpecs";
            enlaceCamoSpecs.className = "enlace-sarna";
            enlaceCamoSpecs.target = "_blank";
            enlaceCamoSpecs.rel = "noopener noreferrer";
            informacion.appendChild(enlaceCamoSpecs);
        }

        // ZONA DE ACCIONES

        const acciones = document.createElement("div");

        acciones.className = "acciones-miniatura";


        // BOTÓN AÑADIR O CAMBIAR FOTOGRAFÍA

        const botonImagen = document.createElement("button");

        botonImagen.className = "editar-imagen";

        // TEXTO DEL BOTÓN SEGÚN LA GALERÍA
        botonImagen.textContent = miniatura.imagenes && miniatura.imagenes.length > 0
            ? "Gestionar fotos"
            : "Añadir fotos";

        // ABRIR SELECTOR DE FOTOGRAFÍAS
        botonImagen.onclick = function () {

            seleccionarImagenesExistentes(miniatura.id);

        };

        acciones.appendChild(botonImagen);

        // BOTÓN EDITAR MINIATURA

        const botonEditar = document.createElement("button");

        botonEditar.className = "editar-miniatura";

        botonEditar.textContent = "Editar";

        botonEditar.onclick = function () {

            editarMiniatura(miniatura.id);

        };

        acciones.appendChild(botonEditar);

        // BOTÓN ELIMINAR

        const boton = document.createElement("button");

        boton.className = "eliminar";

        boton.textContent = "Eliminar";

        boton.onclick = function () {

            eliminarMiniatura(miniatura.id);

        };

        acciones.appendChild(boton);


        // MONTAR TARJETA

        elemento.appendChild(informacion);

        elemento.appendChild(acciones);

        coleccion.appendChild(elemento);

    });

    // MENSAJE SIN RESULTADOS

    if (textoBusqueda !== "" && encontradas === 0) {

        const mensaje = document.createElement("p");

        mensaje.className = "sin-resultados";

        mensaje.textContent = "No se han encontrado miniaturas.";

        coleccion.appendChild(mensaje);

    }

}

function mostrar() {

    const coleccion = document.getElementById("coleccion");

    const contador = document.getElementById("contador");

    const busqueda = document.getElementById("busqueda");

    const textoBusqueda = busqueda.value.trim().toLowerCase();

    coleccion.innerHTML = "";

    contador.textContent =
        "Miniaturas registradas: " + miniaturas.length;

    let encontradas = 0;

    miniaturas.forEach((miniatura) => {

        const coincide = miniatura.nombre.toLowerCase().includes(textoBusqueda);

        if (!coincide) {

            return;

        }

        encontradas = encontradas + 1;

        // CREAR TARJETA

        const elemento = document.createElement("div");

        elemento.className = "miniatura";

        elemento.dataset.id = miniatura.id;

        const informacion = document.createElement("div");

        informacion.className = "informacion-miniatura";

        // NOMBRE

        const titulo = document.createElement("h3");

        titulo.textContent = miniatura.nombre;

        informacion.appendChild(titulo);


        // GALERÍA DE FOTOGRAFÍAS
        const galeria = document.createElement("div");
        galeria.className = "galeria-miniatura";

        const imagen = document.createElement("img");
        const fotografias = miniatura.imagenes || [];

        let indice = indicesFotografias[miniatura.id] || 0;

        if (indice >= fotografias.length) {
            indice = 0;
            indicesFotografias[miniatura.id] = 0;
        }

        if (fotografias.length > 0) {
            imagen.src = fotografias[indice];
        } else {
            imagen.src = "images/imagen-predeterminada.webp";
        }

        imagen.alt = miniatura.nombre;
        imagen.className = "imagen-miniatura";

        // ABRIR EL VISOR AL PULSAR LA FOTOGRAFÍA
        imagen.style.cursor = "zoom-in";

        imagen.addEventListener("click", function () {

            console.log("CLIC EN FOTOGRAFÍA DETECTADO");

            abrirVisor(fotografias, indice);

        });

        galeria.appendChild(imagen);

        // NAVEGACIÓN ENTRE FOTOGRAFÍAS
        if (fotografias.length > 1) {

            const navegacion = document.createElement("div");
            navegacion.className = "navegacion-fotografias";

            const anterior = document.createElement("button");
            anterior.type = "button";
            anterior.className = "flecha-fotografia";
            anterior.textContent = "‹";

            const contadorFotos = document.createElement("span");
            contadorFotos.className = "contador-fotografias";

            const siguiente = document.createElement("button");
            siguiente.type = "button";
            siguiente.className = "flecha-fotografia";
            siguiente.textContent = "›";

            function actualizarGaleria() {
                imagen.src = fotografias[indice];
                contadorFotos.textContent =
                    (indice + 1) + " / " + fotografias.length;

                anterior.disabled = indice === 0;
                siguiente.disabled = indice === fotografias.length - 1;

                indicesFotografias[miniatura.id] = indice;
            }

            anterior.onclick = function () {
                if (indice > 0) {
                    indice--;
                    actualizarGaleria();
                }
            };

            siguiente.onclick = function () {
                if (indice < fotografias.length - 1) {
                    indice++;
                    actualizarGaleria();
                }
            };

            navegacion.appendChild(anterior);
            navegacion.appendChild(contadorFotos);
            navegacion.appendChild(siguiente);

            galeria.appendChild(navegacion);

            actualizarGaleria();
        }

        elemento.appendChild(galeria);


        // VARIANTE

        if (miniatura.variante) {

            const variante = document.createElement("p");

            const etiqueta = document.createElement("strong");
            etiqueta.textContent = "Variante: ";

            variante.appendChild(etiqueta);
            variante.appendChild(document.createTextNode(miniatura.variante));

            informacion.appendChild(variante);

        }

        // TONELAJE

        if (miniatura.tonelaje) {

            const tonelaje = document.createElement("p");

            const etiqueta = document.createElement("strong");
            etiqueta.textContent = "Tonelaje: ";

            tonelaje.appendChild(etiqueta);
            tonelaje.appendChild(document.createTextNode(miniatura.tonelaje + " t"));

            informacion.appendChild(tonelaje);

        }

        // CLASE

        if (miniatura.clase) {

            const clase = document.createElement("p");

            const etiqueta = document.createElement("strong");
            etiqueta.textContent = "Clase: ";

            clase.appendChild(etiqueta);
            clase.appendChild(document.createTextNode(miniatura.clase));

            informacion.appendChild(clase);

        }

        // FACCION

        if (miniatura.faccion) {

            const faccion = document.createElement("p");

            const etiqueta = document.createElement("strong");
            etiqueta.textContent = "Facción: ";

            faccion.appendChild(etiqueta);
            faccion.appendChild(document.createTextNode(miniatura.faccion));

            informacion.appendChild(faccion);

        }

        // UNIDAD

        if (miniatura.unidad) {

            const unidad = document.createElement("p");

            const etiqueta = document.createElement("strong");
            etiqueta.textContent = "Unidad: ";

            unidad.appendChild(etiqueta);
            unidad.appendChild(document.createTextNode(miniatura.unidad));

            informacion.appendChild(unidad);

        }

        // ORIGEN

        if (miniatura.origen) {

            const origen = document.createElement("p");

            const etiqueta = document.createElement("strong");
            etiqueta.textContent = "Origen: ";

            origen.appendChild(etiqueta);
            origen.appendChild(document.createTextNode(miniatura.origen));

            informacion.appendChild(origen);

        }

        // FECHA DE INICIO DE PINTURA

        if (miniatura.fechaInicio) {

            const fechaInicio = document.createElement("p");

            const etiqueta = document.createElement("strong");
            etiqueta.textContent = "Inicio de pintura: ";

            fechaInicio.appendChild(etiqueta);
            fechaInicio.appendChild(
                document.createTextNode(formatearFecha(miniatura.fechaInicio))
            );

            informacion.appendChild(fechaInicio);

        }

        // FECHA DE FINALIZACIÓN DE PINTURA

        if (miniatura.fechaFin) {

            const fechaFin = document.createElement("p");

            const etiqueta = document.createElement("strong");
            etiqueta.textContent = "Fin de pintura: ";

            fechaFin.appendChild(etiqueta);
            fechaFin.appendChild(
                document.createTextNode(formatearFecha(miniatura.fechaFin))
            );

            informacion.appendChild(fechaFin);

        }

        // ENLACE A SARNA.NET
        if (miniatura.urlSarna) {
            const enlaceSarna = document.createElement("a");
            enlaceSarna.href = miniatura.urlSarna;
            enlaceSarna.textContent = "Ver mech en Sarna.net";
            enlaceSarna.className = "enlace-sarna";
            enlaceSarna.target = "_blank";
            enlaceSarna.rel = "noopener noreferrer";

            informacion.appendChild(enlaceSarna);
        }

        // ENLACE A CAMOSPECS
        if (miniatura.urlCamoSpecs) {
            const enlaceCamoSpecs = document.createElement("a");
            enlaceCamoSpecs.href = miniatura.urlCamoSpecs;
            enlaceCamoSpecs.textContent = "Ver unidad en CamoSpecs";
            enlaceCamoSpecs.className = "enlace-sarna";
            enlaceCamoSpecs.target = "_blank";
            enlaceCamoSpecs.rel = "noopener noreferrer";
            informacion.appendChild(enlaceCamoSpecs);
        }

        // ZONA DE ACCIONES

        const acciones = document.createElement("div");

        acciones.className = "acciones-miniatura";


        // BOTÓN AÑADIR O CAMBIAR FOTOGRAFÍA

        const botonImagen = document.createElement("button");

        botonImagen.className = "editar-imagen";

        // TEXTO DEL BOTÓN SEGÚN LA GALERÍA
        botonImagen.textContent = miniatura.imagenes && miniatura.imagenes.length > 0
            ? "Gestionar fotos"
            : "Añadir fotos";

        // ABRIR SELECTOR DE FOTOGRAFÍAS
        botonImagen.onclick = function () {

            seleccionarImagenesExistentes(miniatura.id);

        };

        acciones.appendChild(botonImagen);

        // BOTÓN EDITAR MINIATURA

        const botonEditar = document.createElement("button");

        botonEditar.className = "editar-miniatura";

        botonEditar.textContent = "Editar";

        botonEditar.onclick = function () {

            editarMiniatura(miniatura.id);

        };

        acciones.appendChild(botonEditar);

        // BOTÓN ELIMINAR

        const boton = document.createElement("button");

        boton.className = "eliminar";

        boton.textContent = "Eliminar";

        boton.onclick = function () {

            eliminarMiniatura(miniatura.id);

        };

        acciones.appendChild(boton);


        // MONTAR TARJETA

        elemento.appendChild(informacion);

        elemento.appendChild(acciones);

        coleccion.appendChild(elemento);

    });

    // MENSAJE SIN RESULTADOS

    if (textoBusqueda !== "" && encontradas === 0) {

        const mensaje = document.createElement("p");

        mensaje.className = "sin-resultados";

        mensaje.textContent = "No se han encontrado miniaturas.";

        coleccion.appendChild(mensaje);

    }

}

// EDITAR MINIATURA

function editarMiniatura(id) {

    const miniatura = miniaturas.find(function (elemento) {
        return elemento.id === id;
    });

    if (!miniatura) return;

    miniaturaEnEdicion = id;
    urlSarnaSeleccionada = miniatura.urlSarna || "";
    urlCamoSpecsSeleccionada = miniatura.urlCamoSpecs || "";

    // CARGAR DATOS EN EL FORMULARIO

    document.getElementById("nombre").value = miniatura.nombre;

    document.getElementById("variante").value = miniatura.variante || "";

    document.getElementById("tonelaje").value = miniatura.tonelaje || "";

    document.getElementById("clase").value = miniatura.clase || "";

    document.getElementById("faccion").value = miniatura.faccion || "";

    cargarUnidadesCamoSpecs(miniatura.faccion);

    document.getElementById("unidad").value = miniatura.unidad || "";

    document.getElementById("fecha-inicio").value = miniatura.fechaInicio || "";

    document.getElementById("fecha-fin").value = miniatura.fechaFin || "";

    // RECUPERAR ORIGEN
    document.getElementById("origen").value = miniatura.origen || "";

    // CAMBIAR TEXTO DEL BOTÓN

    document.getElementById("boton-anadir").textContent = "Guardar cambios";

    document.getElementById("boton-cancelar").hidden = false;

    // MOVER EL FORMULARIO DEBAJO DE LA TARJETA SELECCIONADA

    const formulario = document.getElementById("formulario");

    const tarjeta = document.querySelector(
        '.miniatura[data-id="' + id + '"]'
    );

    if (tarjeta) {
        tarjeta.insertAdjacentElement("afterend", formulario);
    }

}

// DEVOLVER EL FORMULARIO A SU POSICIÓN ORIGINAL

function restaurarFormulario() {

    const formulario = document.getElementById("formulario");
    const posicion = document.getElementById("posicion-formulario");

    posicion.insertAdjacentElement("afterend", formulario);

}

// CANCELAR EDICIÓN
function cancelarEdicion() {

    // SALIR DEL MODO EDICIÓN
    miniaturaEnEdicion = null;
    urlSarnaSeleccionada = "";

    // DEVOLVER EL FORMULARIO ARRIBA
    restaurarFormulario();

    // RESTABLECER TEXTO DEL BOTÓN
    document.getElementById("boton-anadir").textContent = "Añadir miniatura";

    // OCULTAR BOTÓN CANCELAR
    document.getElementById("boton-cancelar").hidden = true;

    // LIMPIAR FORMULARIO
    document.getElementById("nombre").value = "";
    document.getElementById("variante").value = "";
    document.getElementById("tonelaje").value = "";
    document.getElementById("clase").value = "";
    document.getElementById("faccion").value = "";
    document.getElementById("unidad").value = "";
    document.getElementById("fecha-inicio").value = "";
    document.getElementById("fecha-fin").value = "";
    document.getElementById("imagen").value = "";

    // LIMPIAR ORIGEN
    document.getElementById("origen").value = "";

    // OCULTAR VISTA PREVIA
    document.getElementById("vista-previa").style.display = "none";

}

// MOSTRAR Y ORGANIZAR LAS FOTOGRAFÍAS SELECCIONADAS
function previsualizarImagen() {

    const campoImagen = document.getElementById("imagen");
    const organizador = document.getElementById("organizador-fotografias");
    const lista = document.getElementById("lista-fotografias");
    console.log("Organizador:", organizador);
    console.log("Lista:", lista);

    const archivos = Array.from(campoImagen.files);

    // COMPROBAR LOS ARCHIVOS SELECCIONADOS
    console.log("Fotografías seleccionadas:", archivos);

    if (archivos.length === 0) {
        organizador.style.display = "none";
        return;
    }

    organizador.style.display = "block";
    lista.innerHTML = "";
    console.log("Archivos que se van a mostrar:", archivos.length);

    archivos.forEach((archivo, indice) => {

        const elemento = document.createElement("div");

        // PREVISUALIZACIÓN DE LA FOTOGRAFÍA
        const imagen = document.createElement("img");
        imagen.src = URL.createObjectURL(archivo);
        imagen.alt = archivo.name;
        imagen.style.width = "75px";
        imagen.style.height = "75px";
        imagen.style.objectFit = "cover";
        imagen.style.borderRadius = "6px";

        // NOMBRE Y POSICIÓN DE LA FOTOGRAFÍA
        const nombre = document.createElement("span");
        nombre.textContent = (indice + 1) + ". " + archivo.name;

        // BOTÓN PARA SUBIR
        const subir = document.createElement("button");
        subir.textContent = "↑";
        subir.disabled = indice === 0;
        subir.onclick = () => moverFotografia(indice, -1);

        // BOTÓN PARA BAJAR
        const bajar = document.createElement("button");
        bajar.textContent = "↓";
        bajar.disabled = indice === archivosSeleccionados.length - 1;
        bajar.onclick = () => moverFotografia(indice, 1);

        elemento.appendChild(imagen);
        elemento.appendChild(nombre);
        elemento.appendChild(subir);
        elemento.appendChild(bajar);

        lista.appendChild(elemento);

    });

    // COMPROBAR EL CONTENIDO GENERADO
    console.log("Contenido de la lista:", lista.innerHTML);

}

// CAMBIAR LA POSICIÓN DE UNA FOTOGRAFÍA
function moverFotografia(indice, direccion) {

    const nuevaPosicion = indice + direccion;

    // COMPROBAR LOS LÍMITES DE LA LISTA
    if (
        nuevaPosicion < 0 ||
        nuevaPosicion >= archivosSeleccionados.length
    ) {
        return;
    }

    // INTERCAMBIAR LAS FOTOGRAFÍAS
    const temporal = archivosSeleccionados[indice];

    archivosSeleccionados[indice] = archivosSeleccionados[nuevaPosicion];
    archivosSeleccionados[nuevaPosicion] = temporal;

    // ACTUALIZAR EL ORGANIZADOR
    actualizarListaFotografias();
}

// ACTUALIZAR LA LISTA DE FOTOGRAFÍAS
function actualizarListaFotografias() {
    const lista = document.getElementById("lista-fotografias");
    lista.innerHTML = "";

    archivosSeleccionados.forEach((archivo, indice) => {
        const elemento = document.createElement("div");

        // PREVISUALIZACIÓN DE LA FOTOGRAFÍA
        const imagen = document.createElement("img");

        if (typeof archivo === "string") {
            imagen.src = archivo;
            imagen.alt = archivo.split("/").pop();
        } else {
            imagen.src = URL.createObjectURL(archivo);
            imagen.alt = archivo.name;
        }

        imagen.style.width = "75px";
        imagen.style.height = "75px";
        imagen.style.objectFit = "cover";
        imagen.style.borderRadius = "6px";

        // NOMBRE Y POSICIÓN
        const nombre = document.createElement("span");

        const nombreArchivo = typeof archivo === "string"
            ? archivo.split("/").pop()
            : archivo.name;

        nombre.textContent = (indice + 1) + ". " + nombreArchivo;

        // BOTÓN PARA SUBIR
        const subir = document.createElement("button");
        subir.textContent = "↑";
        subir.disabled = indice === 0;
        subir.onclick = () => moverFotografia(indice, -1);

        // BOTÓN PARA BAJAR
        const bajar = document.createElement("button");
        bajar.textContent = "↓";
        bajar.disabled = indice === archivosSeleccionados.length - 1;
        bajar.onclick = () => moverFotografia(indice, 1);

        // BOTÓN PARA ELIMINAR ESTA FOTOGRAFÍA
        const eliminar = document.createElement("button");
        eliminar.textContent = "🗑️";
        eliminar.title = "Eliminar esta fotografía";
        eliminar.classList.add("boton-eliminar-fotografia");

        eliminar.onclick = () => {
            const confirmar = confirm(
                "¿Quieres quitar esta fotografía de la galería?\n\n" +
                nombreArchivo +
                "\n\nEl archivo original SE BORRARÁ de la carpeta images."
            );

            if (!confirmar) return;

            archivosSeleccionados.splice(indice, 1);
            actualizarListaFotografias();
        };

        // AÑADIR ELEMENTOS A LA LISTA
        elemento.appendChild(imagen);
        elemento.appendChild(nombre);
        elemento.appendChild(subir);
        elemento.appendChild(bajar);
        elemento.appendChild(eliminar);

        lista.appendChild(elemento);
    });
}

// SELECCIONAR Y RECORDAR CARPETA DE IMÁGENES

async function seleccionarCarpetaImagenes() {

    try {

        // SELECCIONAR CARPETA

        carpetaImagenes = await window.showDirectoryPicker({
            mode: "readwrite"
        });

        // ABRIR BASE DE DATOS

        const db = await abrirBaseDatos();

        // GUARDAR IDENTIFICADOR DE LA CARPETA

        const transaccion = db.transaction("carpetas", "readwrite");

        const almacen = transaccion.objectStore("carpetas");

        almacen.put(carpetaImagenes, "images");

        // ESPERAR A QUE SE GUARDE

        await new Promise((resolve, reject) => {

            transaccion.oncomplete = resolve;

            transaccion.onerror = () => reject(transaccion.error);

        });

        db.close();

        alert("Carpeta de imágenes seleccionada y guardada correctamente.");

    } catch (error) {

        if (error.name === "AbortError") {
            return;
        }

        alert("No se pudo seleccionar la carpeta: " + error.message);

        console.error(error);

    }

}

// RECUPERAR CARPETA DE IMÁGENES AL INICIAR

async function recuperarCarpetaImagenes() {

    try {

        // ABRIR BASE DE DATOS

        const db = await abrirBaseDatos();

        // BUSCAR CARPETA GUARDADA

        const transaccion = db.transaction("carpetas", "readonly");

        const almacen = transaccion.objectStore("carpetas");

        const solicitud = almacen.get("images");

        const carpeta = await new Promise((resolve, reject) => {

            solicitud.onsuccess = () => resolve(solicitud.result);

            solicitud.onerror = () => reject(solicitud.error);

        });

        db.close();

        // COMPROBAR SI EXISTE UNA CARPETA GUARDADA

        if (!carpeta) return;

        // COMPROBAR PERMISOS

        let permiso = await carpeta.queryPermission({
            mode: "readwrite"
        });

        // ACTIVAR CARPETA SI YA TENEMOS PERMISOS

        if (permiso === "granted") {
            carpetaImagenes = carpeta;
        }

    } catch (error) {

        console.error("Error recuperando la carpeta:", error);

    }

}

// GESTIONAR FOTOGRAFÍAS EXISTENTES

// GESTIONAR FOTOGRAFÍAS EXISTENTES
function seleccionarImagenesExistentes(id) {

    // RECUPERAR LA MINIATURA
    miniaturas = JSON.parse(localStorage.getItem("miniaturas")) || [];
    const miniatura = miniaturas.find(m => m.id === id);

    if (!miniatura) return;

    // CONSERVAR LAS FOTOGRAFÍAS ORIGINALES
    const fotografiasOriginales = [...(miniatura.imagenes || [])];

    // CARGAR LAS FOTOGRAFÍAS EN SU ORDEN ORIGINAL
    archivosSeleccionados = [...fotografiasOriginales];

    // LOCALIZAR EL ORGANIZADOR
    const organizador = document.getElementById("organizador-fotografias");

    const tarjeta = document.querySelector(
        '.miniatura[data-id="' + id + '"]'
    );

    // COLOCAR EL ORGANIZADOR DEBAJO DE LA TARJETA
    if (tarjeta) {
        tarjeta.insertAdjacentElement("afterend", organizador);
    }

    // MOSTRAR LAS FOTOGRAFÍAS
    organizador.style.display = "block";
    actualizarListaFotografias();

    // CREAR O RECUPERAR EL BOTÓN DE GUARDADO
    let botonGuardar = document.getElementById("guardar-fotografias");

    if (!botonGuardar) {
        botonGuardar = document.createElement("button");
        botonGuardar.id = "guardar-fotografias";
        botonGuardar.textContent = "Guardar fotografías";
        organizador.appendChild(botonGuardar);
    }

    // CREAR O RECUPERAR EL BOTÓN DE CANCELAR
    let botonCancelar = document.getElementById("cancelar-organizacion-fotografias");

    if (!botonCancelar) {
        botonCancelar = document.createElement("button");
        botonCancelar.id = "cancelar-organizacion-fotografias";
        botonCancelar.textContent = "Cancelar";
        organizador.appendChild(botonCancelar);
    }

    // CANCELAR LOS CAMBIOS
    botonCancelar.onclick = function () {
        archivosSeleccionados = [];

        organizador.style.display = "none";

        document.getElementById("formulario").appendChild(organizador);
    };

    // GUARDAR EL NUEVO ORDEN Y LAS FOTOGRAFÍAS NUEVAS
    botonGuardar.onclick = async function () {

        miniaturas = JSON.parse(localStorage.getItem("miniaturas")) || [];

        const miniaturaActualizada = miniaturas.find(m => m.id === id);

        if (!miniaturaActualizada) return;

        // CREAR EL NOMBRE BASE DEL MECH
        const nombreBase = miniaturaActualizada.nombre +
            (miniaturaActualizada.variante
                ? "-" + miniaturaActualizada.variante
                : "");

        // CONSTRUIR LA GALERÍA FINAL RESPETANDO EL ORDEN
        const rutasFinales = [];

        for (const archivo of archivosSeleccionados) {

            // LAS FOTOGRAFÍAS YA GUARDADAS CONSERVAN SU RUTA
            if (typeof archivo === "string") {
                rutasFinales.push(archivo);
                continue;
            }

            // GUARDAR CADA ARCHIVO EN SU POSICIÓN ACTUAL
            const ruta = await guardarImagen(archivo, nombreBase);

            if (!ruta) {
                return;
            }

            rutasFinales.push(ruta);
        }

        // ACTUALIZAR LA GALERÍA
        miniaturaActualizada.imagenes = rutasFinales;

        // IDENTIFICAR LAS FOTOGRAFÍAS RETIRADAS
        const fotografiasRetiradas = fotografiasOriginales.filter(
            ruta => !rutasFinales.includes(ruta)
        );

        // GUARDAR PRIMERO LOS CAMBIOS DE LA COLECCIÓN
        localStorage.setItem("miniaturas", JSON.stringify(miniaturas));

        // BORRAR SOLO LAS FOTOGRAFÍAS QUE YA NO UTILIZA
        // NINGUNA MINIATURA DE LA COLECCIÓN
        for (const ruta of fotografiasRetiradas) {

            const sigueEnUso = miniaturas.some(miniatura =>
                (miniatura.imagenes || []).includes(ruta) ||
                miniatura.imagen === ruta
            );

            if (sigueEnUso) {
                console.info("Se conserva una fotografía compartida:", ruta);
                continue;
            }

            try {
                await eliminarArchivoImagen(ruta);

            } catch (error) {

                console.error(
                    "No se pudo eliminar la fotografía:",
                    ruta,
                    error
                );

                alert(
                    "La galería se ha guardado, pero no se pudo borrar del disco esta fotografía:\n" +
                    ruta +
                    "\n\nPuedes eliminarla manualmente más adelante."
                );
            }
        }

        // LIMPIAR Y OCULTAR EL ORGANIZADOR
        archivosSeleccionados = [];
        organizador.style.display = "none";

        // DEVOLVER EL ORGANIZADOR A SU POSICIÓN ORIGINAL
        document.getElementById("formulario").appendChild(organizador);

        mostrar();
    };
}


// ELIMINAR FÍSICAMENTE UNA FOTOGRAFÍA QUE YA NO SE UTILIZA
async function eliminarArchivoImagen(ruta) {
    // Solo permitimos rutas relativas de la carpeta images.
    if (
        typeof ruta !== "string" ||
        !ruta.startsWith("images/") ||
        ruta.includes("..") ||
        ruta.includes("\\") ||
        ruta.includes("://")
    ) {
        throw new Error("La ruta de la fotografía no es válida.");
    }

    const nombreArchivo = ruta.slice("images/".length);

    if (
        !nombreArchivo ||
        nombreArchivo.includes("/") ||
        nombreArchivo === "imagen-predeterminada.webp" ||
        !/^[a-zA-Z0-9._-]+$/.test(nombreArchivo) ||
        !/\.(jpg|jpeg|png|webp)$/i.test(nombreArchivo)
    ) {
        throw new Error("El nombre de la fotografía no es válido.");
    }

    // EN LOCAL, SOLICITAR AL SERVIDOR QUE ELIMINE EL ARCHIVO.
    if (modoLocal) {
        const respuesta = await fetch("/eliminar-imagen", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ nombre: nombreArchivo })
        });

        if (!respuesta.ok) {
            throw new Error("El servidor no pudo eliminar el archivo (HTTP " + respuesta.status + ").");
        }

        const resultado = await respuesta.json();
        if (!resultado.eliminada) {
            throw new Error("El servidor no confirmó la eliminación.");
        }

        return;
    }

    // EN GITHUB PAGES, UTILIZAR LA CARPETA ELEGIDA POR EL USUARIO.
    if (!carpetaImagenes) {
        throw new Error('No hay una carpeta images seleccionada. Pulsa "Seleccionar carpeta".');
    }

    let permiso = await carpetaImagenes.queryPermission({ mode: "readwrite" });
    if (permiso !== "granted") {
        permiso = await carpetaImagenes.requestPermission({ mode: "readwrite" });
    }

    if (permiso !== "granted") {
        throw new Error("No hay permiso para modificar la carpeta de imágenes.");
    }

    await carpetaImagenes.removeEntry(nombreArchivo);
}


// GUARDAR UNA FOTOGRAFÍA CON NOMBRE ÚNICO
async function guardarImagen(archivo, nombreBase = "imagen") {
    if (!(archivo instanceof File)) {
        alert("El archivo seleccionado no es válido.");
        return null;
    }

    const formatosPermitidos = ["image/jpeg", "image/png", "image/webp"];
    if (!formatosPermitidos.includes(archivo.type)) {
        alert("Formato no permitido. Utiliza JPG, PNG o WebP.");
        return null;
    }

    if (archivo.size > 2 * 1024 * 1024) {
        alert("La fotografía supera el límite de 2 MB.");
        return null;
    }

    const extensionPorTipo = {
        "image/jpeg": ".jpg",
        "image/png": ".png",
        "image/webp": ".webp"
    };
    const extensionOriginal = archivo.name.match(/\.(jpe?g|png|webp)$/i);
    const extension = extensionOriginal
        ? "." + extensionOriginal[1].toLowerCase()
        : extensionPorTipo[archivo.type];

    const baseLimpia = String(nombreBase || "imagen")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-zA-Z0-9_-]/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "") || "imagen";

    try {
        // EN LOCAL, EL SERVIDOR COMPRUEBA Y GUARDA EL ARCHIVO.
        if (modoLocal) {
            const lector = new FileReader();
            const contenidoBase64 = await new Promise((resolve, reject) => {
                lector.onload = () => {
                    const resultado = String(lector.result);
                    resolve(resultado.substring(resultado.indexOf(",") + 1));
                };
                lector.onerror = () => reject(lector.error);
                lector.readAsDataURL(archivo);
            });

            for (let numero = 1; numero <= 9999; numero++) {
                const nombreArchivo = `${baseLimpia}-${numero}${extension}`;
                const comprobacion = await fetch(
                    `/comprobar-imagen?nombre=${encodeURIComponent(nombreArchivo)}`
                );

                if (!comprobacion.ok) {
                    throw new Error("No se pudo comprobar si el nombre de la fotografía existe.");
                }

                const estado = await comprobacion.json();
                if (estado.existe) continue;

                const respuesta = await fetch("/subir-imagen", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        nombre: nombreArchivo,
                        contenido: contenidoBase64
                    })
                });

                // Si otro guardado ha ocupado el nombre entretanto, probar el siguiente.
                if (respuesta.status === 409) continue;
                if (!respuesta.ok) {
                    throw new Error("El servidor no pudo guardar la fotografía.");
                }

                const resultado = await respuesta.json();
                return resultado.ruta;
            }

            throw new Error("No se ha encontrado un nombre libre para la fotografía.");
        }

        // EN GITHUB PAGES, GUARDAR EN LA CARPETA ELEGIDA POR EL USUARIO.
        if (!carpetaImagenes) {
            alert('Antes de guardar fotografías, pulsa "Seleccionar carpeta" y elige la carpeta images de tu proyecto.');
            return null;
        }

        const permiso = await carpetaImagenes.queryPermission({ mode: "readwrite" });
        if (permiso !== "granted") {
            const permisoSolicitado = await carpetaImagenes.requestPermission({ mode: "readwrite" });
            if (permisoSolicitado !== "granted") {
                throw new Error("No hay permiso para escribir en la carpeta de imágenes.");
            }
        }

        for (let numero = 1; numero <= 9999; numero++) {
            const nombreArchivo = `${baseLimpia}-${numero}${extension}`;
            try {
                await carpetaImagenes.getFileHandle(nombreArchivo);
                // Ya existe: no sobrescribirlo.
                continue;
            } catch (error) {
                if (error.name !== "NotFoundError") throw error;
            }

            const archivoDestino = await carpetaImagenes.getFileHandle(
                nombreArchivo,
                { create: true }
            );
            const escritura = await archivoDestino.createWritable();
            await escritura.write(archivo);
            await escritura.close();
            return `images/${nombreArchivo}`;
        }

        throw new Error("No se ha encontrado un nombre libre para la fotografía.");
    } catch (error) {
        console.error("Error al guardar la fotografía:", error);
        alert("No se pudo guardar la fotografía: " + error.message);
        return null;
    }
}

// GUARDAR VARIAS FOTOGRAFÍAS CON NOMBRE DEL MECH

async function guardarVariasImagenes(archivos, nombreBase) {

    const rutas = [];

    for (const archivo of archivos) {

        const ruta = await guardarImagen(archivo, nombreBase);

        if (!ruta) {
            return null;
        }

        rutas.push(ruta);
    }

    return rutas;
}

// AÑADIR MINIATURA

async function anadirMiniatura() {

    // RECOGER LOS DATOS DEL FORMULARIO

    const nombre = document.getElementById("nombre").value.trim();

    const variante = document.getElementById("variante").value.trim();

    const tonelaje = document.getElementById("tonelaje").value;

    const clase = document.getElementById("clase").value;

    const faccion = document.getElementById("faccion").value.trim();

    const unidad = document.getElementById("unidad").value;

    const fechaInicio = document.getElementById("fecha-inicio").value;

    const fechaFin = document.getElementById("fecha-fin").value;

    // RECOGER TODAS LAS FOTOGRAFÍAS SELECCIONADAS
    const campoImagen = document.getElementById("imagen");

    const archivos = Array.from(campoImagen.files);

    // MOSTRAR EL ORDEN DE LOS ARCHIVOS SELECCIONADOS
    console.log("Orden de fotografías:", archivos.map(archivo => archivo.name));

    // ORIGEN DE LA MINIATURA
    const origen = document.getElementById("origen").value;

    // COMPROBAR EL NOMBRE

    if (nombre === "") {

        alert("Introduce el nombre del mech.");

        return;

    }

    // GUARDAR TODAS LAS FOTOGRAFÍAS CON NOMBRE Y VARIANTE

    let nuevasImagenes = [];

    if (archivos.length > 0) {

        const nombreBase = nombre + (variante ? "-" + variante : "");

        nuevasImagenes = await guardarVariasImagenes(archivos, nombreBase);

        if (!nuevasImagenes) return;

    }

    // COMPROBAR SI ESTAMOS EDITANDO

    if (miniaturaEnEdicion) {

        const miniatura = miniaturas.find((item) => item.id === miniaturaEnEdicion);

        if (!miniatura) return;

        miniatura.nombre = nombre;
        miniatura.variante = variante;
        miniatura.tonelaje = tonelaje;
        miniatura.clase = clase;
        miniatura.faccion = faccion;
        miniatura.unidad = unidad;
        miniatura.fechaInicio = fechaInicio;
        miniatura.fechaFin = fechaFin;

        // ACTUALIZAR ORIGEN
        miniatura.origen = origen;

        // ACTUALIZAR GALERÍA DE FOTOGRAFÍAS
        if (nuevasImagenes.length > 0) {
            miniatura.imagenes = nuevasImagenes;
        }

        if (urlSarnaSeleccionada) {
            miniatura.urlSarna = urlSarnaSeleccionada;
        }
        miniatura.urlCamoSpecs = urlCamoSpecsSeleccionada;

    } else {

        // CREAR UNA MINIATURA NUEVA

        miniaturas.push({
            id: generarId(),
            nombre: nombre,
            urlSarna: urlSarnaSeleccionada,
            urlCamoSpecs: urlCamoSpecsSeleccionada,
            variante: variante,
            tonelaje: tonelaje,
            clase: clase,
            faccion: faccion,
            unidad: unidad,
            // GALERÍA DE FOTOGRAFÍAS
            imagenes: nuevasImagenes,
            fechaInicio: fechaInicio,
            fechaFin: fechaFin,
            origen: origen,
        });

    }

    console.log("Miniaturas antes de guardar:", miniaturas);
    console.log("Cantidad:", miniaturas.length);
    console.log("Editando:", miniaturaEnEdicion);

    // GUARDAR DATOS

    guardar();

    // SALIR DEL MODO EDICIÓN

    miniaturaEnEdicion = null;
    urlSarnaSeleccionada = "";
    urlCamoSpecsSeleccionada = "";

    // DEVOLVER EL FORMULARIO A SU POSICIÓN ORIGINAL
    restaurarFormulario();

    // RESTABLECER TEXTO DEL BOTÓN

    document.getElementById("boton-anadir").textContent = "Añadir miniatura";

    // OCULTAR BOTÓN CANCELAR
    document.getElementById("boton-cancelar").hidden = true;

    // LIMPIAR FORMULARIO

    document.getElementById("nombre").value = "";

    document.getElementById("variante").value = "";

    document.getElementById("tonelaje").value = "";

    document.getElementById("clase").value = "";

    document.getElementById("faccion").value = "";

    document.getElementById("unidad").value = "";

    document.getElementById("fecha-inicio").value = "";

    document.getElementById("fecha-fin").value = "";

    campoImagen.value = "";

    document.getElementById("vista-previa").style.display = "none";


    // ACTUALIZAR COLECCIÓN

    mostrar();

}

// AÑADIR O CAMBIAR FOTOGRAFÍA DE UNA MINIATURA

async function seleccionarImagenExistente(id) {

    const campoImagen = document.getElementById("imagen");

    campoImagen.onchange = async function () {

        const archivo = campoImagen.files[0];

        if (!archivo) return;

        try {

            const rutaImagen = await guardarImagen(archivo);

            if (!rutaImagen) return;

            const miniatura = miniaturas.find((item) => item.id === id);

            if (!miniatura) return;

            miniatura.imagen = rutaImagen;

            guardar();

            mostrar();

        } catch (error) {

            alert(
                "Error: " + error.name + "\n" +
                "Detalles: " + error.message
            );

            console.error(error);

        }

        campoImagen.value = "";

        campoImagen.onchange = previsualizarImagen;

    };

    campoImagen.click();

}

// ELIMINAR UNA MINIATURA

function eliminarMiniatura(id) {

    const confirmar = confirm(
        "¿Seguro que quieres eliminar esta miniatura?"
    );

    if (!confirmar) return;

    miniaturas = miniaturas.filter((miniatura) => {

        return miniatura.id !== id;

    });

    guardar();

    mostrar();

}


// ELIMINAR TODA LA COLECCIÓN

function eliminarColeccion() {

    if (miniaturas.length === 0) {

        alert("La colección ya está vacía.");

        return;

    }

    const confirmar = confirm(
        "¿Estás seguro de que quieres eliminar TODA la colección? Esta acción no se puede deshacer."
    );

    if (!confirmar) return;

    miniaturas = [];

    guardar();

    mostrar();

}

// EXPORTAR COLECCIÓN
function exportarColeccion() {

    // CONVERTIR LA COLECCIÓN A JSON
    const datos = JSON.stringify(miniaturas, null, 4);

    // CREAR ARCHIVO
    const archivo = new Blob(
        [datos],
        { type: "application/json" }
    );

    // CREAR ENLACE DE DESCARGA
    const enlace = document.createElement("a");

    enlace.href = URL.createObjectURL(archivo);

    enlace.download = "battletech-inventory-backup.json";

    // INICIAR DESCARGA
    enlace.click();

    // LIBERAR RECURSOS
    URL.revokeObjectURL(enlace.href);

}

// EXPORTAR COLECCIÓN
function exportarColeccion() {

    // CONVERTIR LA COLECCIÓN A JSON
    const datos = JSON.stringify(miniaturas, null, 4);

    // CREAR ARCHIVO
    const archivo = new Blob(
        [datos],
        { type: "application/json" }
    );

    // CREAR ENLACE DE DESCARGA
    const enlace = document.createElement("a");

    enlace.href = URL.createObjectURL(archivo);

    enlace.download = "battletech-inventory-backup.json";

    // INICIAR DESCARGA
    enlace.click();

    // LIBERAR RECURSOS
    URL.revokeObjectURL(enlace.href);

}

// IMPORTAR COLECCIÓN
async function importarColeccion(event) {

    const archivo = event.target.files[0];

    if (!archivo) return;

    try {

        // LEER ARCHIVO JSON
        const contenido = await archivo.text();

        // CONVERTIR JSON A ARRAY
        const datos = JSON.parse(contenido);

        // COMPROBAR QUE ES UN ARRAY
        if (!Array.isArray(datos)) {
            throw new Error("El archivo no contiene una colección válida.");
        }

        // COMPROBAR QUE LAS MINIATURAS TIENEN LOS DATOS NECESARIOS
        const valido = datos.every((miniatura) =>
            miniatura &&
            typeof miniatura === "object" &&
            typeof miniatura.id === "string" &&
            miniatura.id.trim() !== "" &&
            typeof miniatura.nombre === "string" &&
            (miniatura.variante === undefined || typeof miniatura.variante === "string") &&
            (miniatura.tonelaje === undefined || typeof miniatura.tonelaje === "string") &&
            (miniatura.clase === undefined || typeof miniatura.clase === "string") &&
            (miniatura.faccion === undefined || typeof miniatura.faccion === "string") &&
            (miniatura.unidad === undefined || typeof miniatura.unidad === "string") &&

            // VALIDAR GALERÍA DE FOTOGRAFÍAS
            (miniatura.imagenes === undefined || (
                Array.isArray(miniatura.imagenes) &&
                miniatura.imagenes.every(imagen => typeof imagen === "string")
            )) &&

            (miniatura.imagen === undefined || typeof miniatura.imagen === "string") &&
            (miniatura.urlSarna === undefined || typeof miniatura.urlSarna === "string") &&
            (miniatura.urlCamoSpecs === undefined || typeof miniatura.urlCamoSpecs === "string") &&
            (miniatura.origen === undefined || typeof miniatura.origen === "string") &&
            (miniatura.fechaInicio === undefined ||
                typeof miniatura.fechaInicio === "string") &&
            (miniatura.fechaFin === undefined ||
                typeof miniatura.fechaFin === "string")
        );

        const fechasValidas = datos.every((miniatura) => {
            return ["fechaInicio", "fechaFin"].every((campo) => {
                const fecha = miniatura[campo];

                if (fecha === undefined || fecha === "") {
                    return true;
                }

                if (typeof fecha !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
                    return false;
                }

                const [anyo, mes, dia] = fecha.split("-").map(Number);

                const fechaReal = new Date(Date.UTC(anyo, mes - 1, dia));

                return fechaReal.getUTCFullYear() === anyo &&
                    fechaReal.getUTCMonth() === mes - 1 &&
                    fechaReal.getUTCDate() === dia;
            });
        });

        if (!valido || !fechasValidas) {
            throw new Error("El archivo contiene miniaturas con datos incorrectos.");
        }

        // PEDIR CONFIRMACIÓN
        const confirmar = confirm(
            "¿Quieres sustituir tu colección actual por la colección importada?"
        );

        if (!confirmar) return;

        // SUSTITUIR COLECCIÓN
        miniaturas = datos.map((miniatura) => ({
            id: miniatura.id,
            nombre: miniatura.nombre,
            variante: miniatura.variante || "",
            tonelaje: miniatura.tonelaje || "",
            clase: miniatura.clase || "",
            faccion: miniatura.faccion || "",
            unidad: miniatura.unidad || "",

            // RECUPERAR GALERÍA DE FOTOGRAFÍAS
            imagenes: Array.isArray(miniatura.imagenes)
                ? miniatura.imagenes
                : [],

            urlSarna: miniatura.urlSarna || "",
            urlCamoSpecs: miniatura.urlCamoSpecs || "",
            fechaInicio: miniatura.fechaInicio || "",
            fechaFin: miniatura.fechaFin || "",
            origen: miniatura.origen || ""
        }));

        // GUARDAR Y ACTUALIZAR
        guardar();
        mostrar();

        alert("Colección importada correctamente.");

    } catch (error) {
        alert("No se pudo importar la colección: " + error.message);
        console.error(error);
    } finally {
        event.target.value = "";
    }
}

// GUARDAR LA CONVERSIÓN DE LOS DATOS ANTIGUOS

if (datosGuardados.some((miniatura) => typeof miniatura === "string")) {

    guardar();

}

// ABRIR EL VISOR AMPLIADO DE FOTOGRAFÍAS

function abrirVisor(fotografias, indiceInicial) {

    const visor = document.getElementById("visor-fotografias");
    const imagenAmpliada = document.getElementById("imagen-ampliada");

    // GUARDAR LAS FOTOGRAFÍAS Y EL ÍNDICE ACTUAL
    fotografiasVisor = fotografias;
    indiceVisor = indiceInicial;

    // MOSTRAR LA FOTOGRAFÍA SELECCIONADA
    imagenAmpliada.src = fotografiasVisor[indiceVisor];

    // ACTUALIZAR EL CONTADOR
    actualizarVisor();

    // MOSTRAR EL VISOR
    visor.hidden = false;

}

// ACTUALIZAR EL CONTENIDO DEL VISOR

function actualizarVisor() {

    const imagenAmpliada = document.getElementById("imagen-ampliada");
    const contador = document.getElementById("contador-visor");
    const anterior = document.getElementById("visor-anterior");
    const siguiente = document.getElementById("visor-siguiente");

    // MOSTRAR LA FOTOGRAFÍA ACTUAL
    imagenAmpliada.src = fotografiasVisor[indiceVisor];

    // ACTUALIZAR EL CONTADOR
    contador.textContent =
        (indiceVisor + 1) + " / " + fotografiasVisor.length;

    // ACTIVAR O DESACTIVAR LAS FLECHAS
    anterior.disabled = indiceVisor === 0;
    siguiente.disabled = indiceVisor === fotografiasVisor.length - 1;

}

// NAVEGACIÓN ENTRE FOTOGRAFÍAS DEL VISOR

document.getElementById("visor-anterior").addEventListener("click", function () {

    if (indiceVisor > 0) {
        indiceVisor--;
        actualizarVisor();
    }

});

document.getElementById("visor-siguiente").addEventListener("click", function () {

    if (indiceVisor < fotografiasVisor.length - 1) {
        indiceVisor++;
        actualizarVisor();
    }

});

// CERRAR EL VISOR DE FOTOGRAFÍAS

function cerrarVisor() {

    const visor = document.getElementById("visor-fotografias");

    visor.hidden = true;

    document.getElementById("imagen-ampliada").src = "";

}

// CERRAR CON EL BOTÓN X

document.getElementById("cerrar-visor").addEventListener("click", cerrarVisor);

// CERRAR AL PULSAR FUERA DE LA FOTOGRAFÍA

document.getElementById("visor-fotografias").addEventListener("click", function (event) {

    if (event.target === this) {
        cerrarVisor();
    }

});

// CERRAR CON LA TECLA ESC

document.addEventListener("keydown", function (event) {

    if (event.key === "Escape") {
        cerrarVisor();
    }

});

// INICIAR APLICACIÓN

async function iniciarAplicacion() {

    await recuperarCarpetaImagenes();

    cargarFaccionesCamoSpecs();

    mostrar();

}

iniciarAplicacion();

// AÑADIR FOTOGRAFÍAS A UNA GALERÍA EXISTENTE
function anadirFotografiasSeleccionadas() {
    const campoImagenes = document.getElementById("nuevas-fotografias");

    if (!campoImagenes || !campoImagenes.files.length) {
        return;
    }

    // RECUPERAR LAS NUEVAS FOTOGRAFÍAS
    const nuevasFotografias = Array.from(campoImagenes.files);

    // AÑADIRLAS AL FINAL DE LA LISTA ACTUAL
    archivosSeleccionados.push(...nuevasFotografias);

    // ACTUALIZAR LA PREVISUALIZACIÓN
    actualizarListaFotografias();

    // LIMPIAR EL SELECTOR PARA PODER VOLVER A USARLO
    campoImagenes.value = "";
}