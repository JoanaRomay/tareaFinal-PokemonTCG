const contenedorExpansiones = document.querySelector("#contenedor-expansiones");
const contenedorCartas = document.querySelector("#contenedor-cartas");
const mensajeExpansiones = document.querySelector("#mensaje-expansiones");
const botonAnterior = document.querySelector("#anterior");
const botonSiguiente = document.querySelector("#siguiente");
const formularioContacto = document.querySelector("#formulario-contacto");
const modalEnviado = document.querySelector("#modal-enviado");

const nombre = document.querySelector("#nombre");
const correo = document.querySelector("#correo");
const mensaje = document.querySelector("#mensaje");
const errorNombre = document.querySelector("#error-nombre");
const errorCorreo = document.querySelector("#error-correo");
const errorMensaje = document.querySelector("#error-mensaje");

let cartas = [];
let paginaActual = 1;
const cartasPorPagina = 10;

const API_BASE = "https://api.carddex.dev/v1";

async function cargarExpansiones() {

    try {
        const respuesta = await fetch(`${API_BASE}/sets`);
        if (!respuesta.ok) {
            throw new Error(`Error HTTP: ${respuesta.status}`);
        }

        const datos = await respuesta.json();
        const expansiones = Array.isArray(datos) ? datos : datos.data;

        if (!expansiones || expansiones.length === 0) {
            throw new Error("No se encontraron expansiones");
        }

        console.log("Primer set de cardDex:", expansiones[0]);

        const cantidad = mostrarExpansiones(expansiones, true);
        if (cantidad === 0) {
            mensajeExpansiones.textContent =
                "No se encontraron expansiones de Mega Evolution en este momento";
            mensajeExpansiones.style.color = "#b91c1c";
        } else {
            mensajeExpansiones.textContent = "";
        }
    } catch (error) {
        console.error("Error al cargar expansiones:", error);
        mensajeExpansiones.textContent =
            "No se pudieron cargar las expansiones. Intentá nuevamente más tarde";
        mensajeExpansiones.style.color = "#b91c1c";
    }
}

function mostrarExpansiones(expansiones, cargarPrimera) {
    const setsValidos = [];
    contenedorExpansiones.innerHTML = "";

    const expansionesOrdenadas = expansiones.slice().sort(function (a, b) {
        return (a.release_date || "").localeCompare(b.release_date || "");
    });

    expansionesOrdenadas.forEach(function (set) {
      
        const nombreSet = (set.name || "").toLowerCase();
        const serie = (set.series || "").toLowerCase();
        const idSet = (set.id || "").toLowerCase();
        
        const esMegaEvolution = 
            nombreSet.includes("mega evolution") || 
            serie.includes("mega evolution") || 
            idSet.includes("mega");

        if (!esMegaEvolution) {
            return; 
        }

        const id = set.id;
        const nombreOriginal = set.name || "Set sin nombre";

        const logoUrl = set.logo_url || set.logo || (set.images && set.images.logo);

        if (!id || !logoUrl) {
            return;
        }

        setsValidos.push(set);

        const contenedor = document.createElement("div");
        const imagen = document.createElement("img");

        imagen.src = logoUrl;
        imagen.alt = nombreOriginal;
        imagen.title = nombreOriginal;
        contenedor.appendChild(imagen);
        contenedorExpansiones.appendChild(contenedor);

        imagen.addEventListener("click", function () {
            cargarCartasDeSet(id, nombreOriginal);
        });
    });

    if (cargarPrimera && setsValidos.length > 0) {
        const primerSet = setsValidos[0];
        cargarCartasDeSet(primerSet.id, primerSet.name);
    }

    return setsValidos.length;
}

async function cargarCartasDeSet(setId, nombreSet) {

    try {
        const respuesta = await fetch(`${API_BASE}/sets/${setId}/cards`);
        if (!respuesta.ok) {
            throw new Error(`Error HTTP: ${respuesta.status}`);
        }

        const datos = await respuesta.json();
        let listaCartas = Array.isArray(datos) ? datos : datos.data;

        if (!Array.isArray(listaCartas)) {
            throw new Error("La respuesta de la API no contiene una lista de cartas");
        }

        const totalPaginas = datos.meta ? datos.meta.totalPages : 1;
        for (let pagina = 2; pagina <= totalPaginas; pagina++) {
            const respuestaPagina = await fetch(`${API_BASE}/sets/${setId}/cards?page=${pagina}`);
            if (!respuestaPagina.ok) {
                throw new Error(`Error HTTP: ${respuestaPagina.status}`);
            }

            const datosPagina = await respuestaPagina.json();
            const cartasPagina = Array.isArray(datosPagina) ? datosPagina : datosPagina.data;
            listaCartas = listaCartas.concat(cartasPagina);
        }

        if (listaCartas.length === 0) {
            contenedorCartas.innerHTML = `<p>El set "${nombreSet}" no tiene cartas disponibles.</p>`;
            cartas = [];
            return;
        }

        cartas = listaCartas;
        paginaActual = 1;
        mostrarCartas();

    } catch (error) {
        console.error("Error al cargar cartas:", error);
        contenedorCartas.innerHTML = "<p style='color: red;'>No se pudieron cargar las cartas de este set</p>";
        cartas = [];
    }
}

function mostrarCartas() {
    contenedorCartas.innerHTML = "";

    const inicio = (paginaActual - 1) * cartasPorPagina;
    const fin = inicio + cartasPorPagina;
    const cartasPagina = cartas.slice(inicio, fin);

    if (cartasPagina.length === 0) {
        contenedorCartas.innerHTML = "<p>No hay cartas en esta página.</p>";
        return;
    }

    cartasPagina.forEach(function (cartaDatos) {
        const carta = document.createElement("div");
        const imagen = document.createElement("img");

        const imgUrl =
            cartaDatos.image_small_url ||
            cartaDatos.image_url ||
            (cartaDatos.images && cartaDatos.images.small) ||
            (cartaDatos.images && cartaDatos.images.small_url);

        if (!imgUrl) {
            imagen.alt = cartaDatos.name || "Carta";
            imagen.style.background = "#ddd";
            imagen.style.height = "200px";
        } else {
            imagen.src = imgUrl;
            imagen.alt = cartaDatos.name || "Carta Pokémon";
        }

        carta.appendChild(imagen);
        contenedorCartas.appendChild(carta);
    });
}

function mantenerPaginacionEnVista() {
    document.querySelector("#paginacion").scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

botonSiguiente.addEventListener("click", function () {
    const totalPaginas = Math.ceil(cartas.length / cartasPorPagina);
    if (paginaActual < totalPaginas) {
        paginaActual++;
        mostrarCartas();
        mantenerPaginacionEnVista();
    }
});

botonAnterior.addEventListener("click", function () {
    if (paginaActual > 1) {
        paginaActual--;
        mostrarCartas();
        mantenerPaginacionEnVista();
    }
});

formularioContacto.addEventListener("submit", function (evento) {
    evento.preventDefault();

    let formularioValido = true;

    errorNombre.textContent = "";
    errorCorreo.textContent = "";
    errorMensaje.textContent = "";

    nombre.setAttribute("aria-invalid", "false");
    correo.setAttribute("aria-invalid", "false");
    mensaje.setAttribute("aria-invalid", "false");

    if (nombre.value.trim() === "") {
        errorNombre.textContent = "Completar campo";
        nombre.setAttribute("aria-invalid", "true");
        formularioValido = false;
    }

    if (correo.value.trim() === "") {
        errorCorreo.textContent = "Completar campo";
        correo.setAttribute("aria-invalid", "true");
        formularioValido = false;
    } else if (!correo.checkValidity()) {
        errorCorreo.textContent = "Ingresá un correo electrónico válido";
        correo.setAttribute("aria-invalid", "true");
        formularioValido = false;
    }

    if (mensaje.value.trim() === "") {
        errorMensaje.textContent = "Completar campo";
        mensaje.setAttribute("aria-invalid", "true");
        formularioValido = false;
    }

    if (formularioValido) {
        formularioContacto.reset();
        modalEnviado.showModal();
    }
});

const btnMenu = document.querySelector("#btn-menu");
const menuPrincipal = document.querySelector("#menu-principal");
if (btnMenu && menuPrincipal) {
    btnMenu.addEventListener("click", function () {
        const estaAbierto = menuPrincipal.classList.toggle("activo");
        btnMenu.setAttribute("aria-expanded", estaAbierto);
    });
}

cargarExpansiones();