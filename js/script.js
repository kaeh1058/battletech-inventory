// GENERAR IDENTIFICADORES ÚNICOS

function generarId() {

    return crypto.randomUUID();

}

// CARPETA DE ALMACENAMIENTO DE IMÁGENES

let carpetaImagenes = null;

let miniaturaEnEdicion = null;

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

        const informacion = document.createElement("div");

        informacion.className = "informacion-miniatura";

        // NOMBRE

        const titulo = document.createElement("h3");

        titulo.textContent = miniatura.nombre;

        informacion.appendChild(titulo);

        // FOTOGRAFÍA

        if (miniatura.imagen) {

            const imagen = document.createElement("img");

            imagen.src = miniatura.imagen;

            imagen.alt = miniatura.nombre;

            imagen.className = "imagen-miniatura";

            elemento.appendChild(imagen);

        }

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

        // ZONA DE ACCIONES

        const acciones = document.createElement("div");

        acciones.className = "acciones-miniatura";


        // BOTÓN AÑADIR O CAMBIAR FOTOGRAFÍA

        const botonImagen = document.createElement("button");

        botonImagen.className = "editar-imagen";

        botonImagen.textContent = miniatura.imagen
            ? "Cambiar foto"
            : "Añadir foto";

        botonImagen.onclick = function () {

            seleccionarImagenExistente(miniatura.id);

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

    // CARGAR DATOS EN EL FORMULARIO

    document.getElementById("nombre").value = miniatura.nombre;

    document.getElementById("variante").value = miniatura.variante || "";

    document.getElementById("tonelaje").value = miniatura.tonelaje || "";

    document.getElementById("clase").value = miniatura.clase || "";

    document.getElementById("faccion").value = miniatura.faccion || "";

    document.getElementById("unidad").value = miniatura.unidad || "";

    document.getElementById("fecha-inicio").value = miniatura.fechaInicio || "";

    document.getElementById("fecha-fin").value = miniatura.fechaFin || "";

    // CAMBIAR TEXTO DEL BOTÓN

    document.getElementById("boton-anadir").textContent = "Guardar cambios";

    document.getElementById("boton-cancelar").hidden = false;

}

// CANCELAR EDICIÓN
function cancelarEdicion() {

    // SALIR DEL MODO EDICIÓN
    miniaturaEnEdicion = null;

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

    // OCULTAR VISTA PREVIA
    document.getElementById("vista-previa").style.display = "none";

}

// MOSTRAR VISTA PREVIA DE LA FOTOGRAFÍA

function previsualizarImagen() {

    const campoImagen = document.getElementById("imagen");

    const vistaPrevia = document.getElementById("vista-previa");

    const archivo = campoImagen.files[0];

    if (!archivo) return;

    const rutaImagen = URL.createObjectURL(archivo);

    vistaPrevia.src = rutaImagen;

    vistaPrevia.style.display = "block";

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

        if (permiso !== "granted") {

            permiso = await carpeta.requestPermission({
                mode: "readwrite"
            });

        }

        // ACTIVAR CARPETA

        if (permiso === "granted") {

            carpetaImagenes = carpeta;

        }

    } catch (error) {

        console.error("Error recuperando la carpeta:", error);

    }

}

// GUARDAR FOTOGRAFÍA EN LA CARPETA IMAGES

async function guardarImagen(archivo) {

    // RECUPERAR CARPETA SI NO ESTÁ DISPONIBLE
    if (!carpetaImagenes) {
        await recuperarCarpetaImagenes();
    }

    // COMPROBAR QUE HAY UNA CARPETA SELECCIONADA
    if (!carpetaImagenes) {
        alert("Selecciona la carpeta images para guardar las fotografías.");
        await seleccionarCarpetaImagenes();

        if (!carpetaImagenes) return null;
    }

    // COMPROBAR FORMATO

    const formatosPermitidos = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!formatosPermitidos.includes(archivo.type)) {

        alert("Utiliza una fotografía JPG, PNG o WebP.");

        return null;

    }

    // COMPROBAR TAMAÑO: MÁXIMO 2 MB

    if (archivo.size > 2 * 1024 * 1024) {

        alert("La fotografía supera los 2 MB.");

        return null;

    }

    try {

        // GENERAR NOMBRE ÚNICO

        const nombreArchivo = Date.now() + "-" + archivo.name;

        // CREAR ARCHIVO EN LA CARPETA

        const nuevoArchivo = await carpetaImagenes.getFileHandle(
            nombreArchivo,
            { create: true }
        );

        // ESCRIBIR FOTOGRAFÍA

        const escritor = await nuevoArchivo.createWritable();

        await escritor.write(archivo);

        await escritor.close();

        // DEVOLVER RUTA

        return "images/" + nombreArchivo;

    } catch (error) {

        console.error(error);

        alert("No se pudo guardar la fotografía: " + error.message);

        return null;

    }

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

    const campoImagen = document.getElementById("imagen");

    const archivo = campoImagen.files[0];


    // COMPROBAR EL NOMBRE

    if (nombre === "") {

        alert("Introduce el nombre del mech.");

        return;

    }


    // GUARDAR FOTOGRAFÍA SI SE HA SELECCIONADO

    let rutaImagen = "";

    if (archivo) {

        rutaImagen = await guardarImagen(archivo);

        if (!rutaImagen) return;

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

        if (rutaImagen) {
            miniatura.imagen = rutaImagen;
        }

    } else {

        // CREAR UNA MINIATURA NUEVA

        miniaturas.push({
            id: generarId(),
            nombre: nombre,
            variante: variante,
            tonelaje: tonelaje,
            clase: clase,
            faccion: faccion,
            unidad: unidad,
            imagen: rutaImagen,
            fechaInicio: fechaInicio,
            fechaFin: fechaFin
        });

    }

    console.log("Miniaturas antes de guardar:", miniaturas);
    console.log("Cantidad:", miniaturas.length);
    console.log("Editando:", miniaturaEnEdicion);

    // GUARDAR DATOS

    guardar();

    // SALIR DEL MODO EDICIÓN

    miniaturaEnEdicion = null;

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

}// EXPORTAR COLECCIÓN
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
            (miniatura.imagen === undefined || typeof miniatura.imagen === "string") &&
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
            imagen: miniatura.imagen || "",
            fechaInicio: miniatura.fechaInicio || "",
            fechaFin: miniatura.fechaFin || ""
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


// INICIAR APLICACIÓN

async function iniciarAplicacion() {

    await recuperarCarpetaImagenes();

    mostrar();

}

iniciarAplicacion();