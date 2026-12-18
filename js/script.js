// GENERAR IDENTIFICADORES ÚNICOS

function generarId() {

    return crypto.randomUUID();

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

        const elemento = document.createElement("div");

        elemento.className = "miniatura";

        const texto = document.createElement("span");

        texto.textContent = miniatura.nombre;

        const boton = document.createElement("button");

        boton.className = "eliminar";

        boton.textContent = "Eliminar";

        boton.onclick = function() {

            eliminarMiniatura(miniatura.id);

        };

        elemento.appendChild(texto);

        elemento.appendChild(boton);

        coleccion.appendChild(elemento);

    });

    if (textoBusqueda !== "" && encontradas === 0) {

        const mensaje = document.createElement("p");

        mensaje.className = "sin-resultados";

        mensaje.textContent = "No se han encontrado miniaturas.";

        coleccion.appendChild(mensaje);

    }

}


// AÑADIR MINIATURA

function anadirMiniatura() {

    const campo = document.getElementById("nombre");

    const nombre = campo.value.trim();

    if (nombre === "") return;

    miniaturas.push({

        id: generarId(),

        nombre: nombre

    });

    guardar();

    campo.value = "";

    mostrar();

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