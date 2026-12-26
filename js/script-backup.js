// GENERAR IDENTIFICADORES ÚNICOS

function generarId() {

    return crypto.randomUUID();

}

// CARPETA DE ALMACENAMIENTO DE IMÁGENES

let carpetaImagenes = null;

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

            variante.textContent = "Variante: " + miniatura.variante;

            informacion.appendChild(variante);

        }

        // TONELAJE

        if (miniatura.tonelaje) {

            const tonelaje = document.createElement("p");

            tonelaje.textContent = "Tonelaje: " + miniatura.tonelaje + " t";

            informacion.appendChild(tonelaje);

        }

        // CLASE

        if (miniatura.clase) {

            const clase = document.createElement("p");

            clase.textContent = "Clase: " + miniatura.clase;

            informacion.appendChild(clase);

        }

        // FACCION

        if (miniatura.faccion) {

            const faccion = document.createElement("p");

            faccion.textContent = "Facción: " + miniatura.faccion;

            informacion.appendChild(faccion);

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

// SELECCIONAR CARPETA DE IMÁGENES

async function seleccionarCarpetaImagenes() {

    try {

        carpetaImagenes = await window.showDirectoryPicker({
            mode: "readwrite"
        });

        alert("Carpeta de imágenes seleccionada correctamente.");

    } catch (error) {

        if (error.name === "AbortError") {
            return;
        }

        alert("No se pudo seleccionar la carpeta: " + error.message);

        console.error(error);

    }

}

// GUARDAR FOTOGRAFÍA EN LA CARPETA IMAGES

async function guardarImagen(archivo) {

    // Comprobar compatibilidad del navegador

    if (!window.showDirectoryPicker) {

        alert("Tu navegador no permite guardar archivos directamente en carpetas.");

        return null;

    }

    // Comprobar formato

    const formatosPermitidos = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!formatosPermitidos.includes(archivo.type)) {

        alert("Formato no permitido. Utiliza JPG, PNG o WebP.");

        return null;

    }

    // Comprobar tamaño máximo: 2 MB

    if (archivo.size > 2 * 1024 * 1024) {

        alert("La fotografía supera los 2 MB.");

        return null;

    }

    // Seleccionar carpeta de destino

    let carpeta;

    try {

        carpeta = await window.showDirectoryPicker({
            mode: "readwrite"
        });

    } catch (error) {

        alert(
            "Error: " + error.name + "\n" +
            "Detalles: " + error.message
        );

        console.error(error);

        return null;

    }

    // Generar nombre de archivo

    const nombreArchivo = Date.now() + "-" + archivo.name;

    // Crear archivo en la carpeta

    const nuevoArchivo = await carpeta.getFileHandle(
        nombreArchivo,
        { create: true }
    );

    // Escribir fotografía

    const escritor = await nuevoArchivo.createWritable();

    await escritor.write(archivo);

    await escritor.close();

    // Devolver ruta relativa

    return "images/" + nombreArchivo;

}

// AÑADIR MINIATURA

// AÑADIR MINIATURA

async function anadirMiniatura() {

    // RECOGER LOS DATOS DEL FORMULARIO

    const nombre = document.getElementById("nombre").value.trim();

    const variante = document.getElementById("variante").value.trim();

    const tonelaje = document.getElementById("tonelaje").value;

    const clase = document.getElementById("clase").value;

    const faccion = document.getElementById("faccion").value.trim();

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


    // CREAR LA MINIATURA

    miniaturas.push({

        id: generarId(),

        nombre: nombre,

        variante: variante,

        tonelaje: tonelaje,

        clase: clase,

        faccion: faccion,

        imagen: rutaImagen

    });


    // GUARDAR DATOS

    guardar();


    // LIMPIAR FORMULARIO

    document.getElementById("nombre").value = "";

    document.getElementById("variante").value = "";

    document.getElementById("tonelaje").value = "";

    document.getElementById("clase").value = "";

    document.getElementById("faccion").value = "";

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


// GUARDAR LA CONVERSIÓN DE LOS DATOS ANTIGUOS

if (datosGuardados.some((miniatura) => typeof miniatura === "string")) {

    guardar();

}


// INICIAR APLICACIÓN

mostrar();