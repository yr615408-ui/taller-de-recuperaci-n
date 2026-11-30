const MAX_TURNOS = 15;     // cuántos mensajes puedes enviar
const META = 100;          // confianza para ganar

let confianza = 30;        // arrancas con 30
let turnos = MAX_TURNOS;
let terminado = false;
const historial = [];      // { rol: "jugador" | "dragon", texto }

// --- Mecánica 1: palabra que cambia el ánimo de inmediato ---
const PALABRA_ANIMO = "cybertron";   // sin tildes y en minúscula: cámbiala por la tuya
const MENSAJE_ANIMO = "¡Cybertron! Hace mucho que nadie nombra mi hogar con cariño. Quizás te juzgué mal, humano.";

// --- Mecánica 2: retos ---
const RETOS = [
  { pregunta: "Completa mi lema: 'La ___ es el derecho de todos los seres vivos'.", respuestas: ["libertad"] },
  { pregunta: "Un amigo comete un error: ¿le mientes o le dices la verdad?", respuestas: ["verdad"] }
];
let retoActivo = null;   // guarda el reto que está esperando respuesta

// ---------- Elementos de la página ----------
const formulario = document.getElementById("formulario");
const entrada = document.getElementById("entrada");
const boton = formulario.querySelector("button");
const chat = document.getElementById("chat");
const robot = document.getElementById("robot");
const barra = document.getElementById("confianza");
const estado = document.getElementById("estado");
const marcadorTurnos = document.getElementById("turnos");

// ---------- Dibujar la pantalla ----------
function agregarMensaje(texto, clase) {
    const burbuja = document.createElement("div");
    burbuja.className = "msg " + clase;
    burbuja.textContent = texto;                  // textContent: nunca interpreta HTML
    chat.appendChild(burbuja);
    chat.scrollTop = chat.scrollHeight;
    historial.push({ rol: clase === "jugador" ? "jugador" : "dragon", texto });
    const voz = new SpeechSynthesisUtterance(texto);
    voz.lang = "es-ES";
    speechSynthesis.speak(voz);
}

function actualizarPantalla() {
    const valor = Math.max(0, Math.min(META, confianza));
    barra.style.width = valor + "%";
    barra.style.background = valor >= 60 ? "#a21b22" : valor >= 30 ? "#2746b7" : "#dad72f";
    estado.textContent = `Confianza: ${Math.round(valor)} / ${META}`;
    marcadorTurnos.textContent = `Turnos restantes: ${turnos}`;

    robot.classList.remove("feliz", "enojado");
    if (valor >= 60) robot.classList.add("feliz");
    else if (valor < 25) robot.classList.add("enojado");
}

function terminar(gano) {
    terminado = true;
    entrada.disabled = true;
    boton.disabled = true;
    agregarMensaje(
        gano
            ? "Has ganado mi confianza, humano. Te revelaré la ubicación secreta de la paz."
            : "Se acabó. Vuelve cuando aprendas a hablar con respeto. Recarga la página para intentarlo otra vez.",
        "dragon-msg"
    );
}

function revisarFin() {
    if (confianza >= META) terminar(true);
    else if (confianza <= 0 || turnos === 0) terminar(false);
    else {
        entrada.disabled = false;
        boton.disabled = false;
        entrada.focus();
    }
}

// ---------- Cada mensaje que envías ----------
formulario.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    if (terminado) return;

    const texto = entrada.value.trim();
    if (!texto) return;

    const previo = historial.slice();
    agregarMensaje(texto, "jugador");
    entrada.value = "";
    entrada.disabled = true;
    boton.disabled = true;

    // ===== MECÁNICA 2: si hay un reto activo, este mensaje es la respuesta =====
    if (retoActivo) {
        const acerto = retoActivo.respuestas.some(r => contiene(normalizar(texto), r));
        retoActivo = null;
        confianza += acerto ? 25 : -15;
        turnos--;
        agregarMensaje(acerto ? "¡Bien dicho! Superaste mi reto." : "Esa no era la respuesta. Piénsalo mejor.", "dragon-msg");
        actualizarPantalla();
        revisarFin();
        return;
    }

    const ia = await consultarDragonIA(texto, previo);
    const intencion = detectarIntencion(texto);
    let sentimiento, cambio, respuesta;

    if (ia && typeof ia.respuesta === "string") {
        if (typeof ia.sentimiento === "number") {
            sentimiento = ia.sentimiento;
            cambio = sentimiento * 2.5;
        } else {
            sentimiento = analizarSentimiento(texto);
            cambio = sentimiento * 6;
        }
        respuesta = ia.respuesta;
    } else {
        sentimiento = analizarSentimiento(texto);
        cambio = sentimiento * 6;
        respuesta = null;
    }

    confianza += Math.max(-25, Math.min(25, cambio));

    // ===== MECÁNICA 1: la palabra especial cambia el ánimo de inmediato =====
    const animoForzado = normalizar(texto).split(" ").includes(PALABRA_ANIMO);
    if (animoForzado) {
        confianza += 20;
        respuesta = MENSAJE_ANIMO;
    }

    turnos--;

    const humor = (animoForzado || (sentimiento >= 0 && confianza >= 25)) ? "bien" : "mal";
    if (!respuesta) respuesta = (RESPUESTAS[intencion] || RESPUESTAS.desconocida)[humor];
    agregarMensaje(respuesta, "dragon-msg");

    // ===== MECÁNICA 2: Optimus lanza un reto si se lo pides de buen humor =====
    if (intencion === "reto" && humor === "bien") {
        retoActivo = RETOS[Math.floor(Math.random() * RETOS.length)];
        agregarMensaje("⚔️ " + retoActivo.pregunta, "dragon-msg");
    }

    actualizarPantalla();
    revisarFin();
});

actualizarPantalla();