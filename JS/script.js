// CARGAR DATOS GUARDADOS

let miniaturas = JSON.parse(
    localStorage.getItem("miniaturas")
) || [];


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

    coleccion.innerHTML = "";

    contador.textContent =
        "Miniaturas registradas: " + miniaturas.length;


    miniaturas.forEach((nombre, indice) => {

        const elemento = document.createElement("div");

        elemento.className = "miniatura";

        const texto = document.createElement("span");

        texto.textContent = nombre;

        const boton = document.createElement("button");

        boton.className = "eliminar";

        boton.textContent = "Eliminar";

        boton.onclick = function() {

            eliminarMiniatura(indice);

        };

        elemento.appendChild(texto);

        elemento.appendChild(boton);

        coleccion.appendChild(elemento);

    });

}


// AÑADIR MINIATURA

function anadirMiniatura() {

    const campo = document.getElementById("nombre");

    const nombre = campo.value.trim();

    if (nombre === "") return;

    miniaturas.push(nombre);

    guardar();

    campo.value = "";

    mostrar();

}


// ELIMINAR UNA MINIATURA

function eliminarMiniatura(indice) {

    const confirmar = confirm(
        "¿Seguro que quieres eliminar esta miniatura?"
    );

    if (!confirmar) return;

    miniaturas.splice(indice, 1);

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


// INICIAR APLICACIÓN

mostrar();