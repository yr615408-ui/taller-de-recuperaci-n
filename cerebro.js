const LEXICO = {
  // positivas
  gracias: 2, bien: 2, mejor: 3, digno: 3, valiosa: 2, respeto: 3, honor: 3, amigo: 2, heroe: 4, hola: 1,
  amable: 3, educado: 3, inteligente: 4, interesante: 2, genial: 3, valiente: 2,
  // negativas
  bobo: -3, idiota: -4, tonto: -3, maldito: -4, mentiroso: -4, ignorar: -3, basura: -4, odio: -4,
  chatarra: -3, cobarde: -4, traidor: -4, estúpido: -4, inútil: -4, patético: -3, débil: -3,
  triste: -2, enojado: -3, terrible: -4, feo: -3, aburrido: -3,
  // de Optimus
  autobots: 2, paz: 3, prime: 2, cybertron: 2, decepticon: -3,
  // jerga
  parce: 1, bacano: 3, chevere: 2
};

function normalizar(texto) {
  return texto
    .toLowerCase()                                      // todo a minúscula
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")   // quita tildes
    .replace(/[^a-zñ\s]/g, " ")                         // quita signos
    .replace(/\s+/g, " ")                               // un solo espacio entre palabras
    .trim();
}

// Versión normalizada del léxico (así "estúpido" y "débil" sí coinciden)
const LEXICO_N = {};
for (const [palabra, valor] of Object.entries(LEXICO)) LEXICO_N[normalizar(palabra)] = valor;

// Solo palabras sueltas: el texto se compara palabra por palabra
const NEGADORES = ["no", "nunca", "jamas", "tampoco", "nada"].map(normalizar);

function analizarSentimiento(texto) {
  const palabras = normalizar(texto).split(" ");
  let puntaje = 0;

  palabras.forEach((palabra, i) => {
    let valor = LEXICO_N[palabra] || 0;

    // MI REGLA: "interesante" duplica el puntaje de la palabra que sigue
    if (palabras[i - 1] === "interesante") valor = valor * 2;

    // "no eres feo": la negación invierte el valor
    if (valor !== 0 && (NEGADORES.includes(palabras[i - 1]) || NEGADORES.includes(palabras[i - 2]))) {
      valor = -valor;
    }
    puntaje += valor;
  });

  if (texto.includes("!") && puntaje < 0) puntaje -= 1;   // gritar empeora el insulto
  return puntaje;
}

const INTENCIONES = [
  { nombre: "saludo",         claves: ["hola", "buenas", "saludos", "hey", "buenos días", "buenas tardes", "buenas noches"] },
  { nombre: "reto",           claves: ["reto", "prueba", "desafío", "demostrar"] },
  { nombre: "ubicacion",      claves: ["donde", "posición", "lugar", "sitio", "secreto", "escondes"] },
  { nombre: "nombre",         claves: ["nombre", "prime", "quien", "cómo te llamas", "cuál es tu nombre"] },
  { nombre: "moribundo",      claves: ["moribundo", "enfermo", "herido", "debil", "despedazado"] },
  { nombre: "despedida",      claves: ["adios", "chao", "bye", "hasta luego", "hasta mañana"] },
  { nombre: "agradecimiento", claves: ["gracias humano", "muchas gracias humano", "te lo agradezco", "agradecido", "estoy en deuda"] },
  { nombre: "insulto",        claves: ["feo", "tonto", "idiota", "cobarde", "basura", "malo", "horrible", "estúpido", "inútil", "patético", "débil", "triste", "enojado", "terrible"] },
  { nombre: "ayuda",          claves: ["ayuda", "socorro", "auxilio", "necesito ayuda", "ayúdame"] },
  { nombre: "decepticon",     claves: ["decepticon", "autobots", "transformers", "decepticons", "rodar"] },
  { nombre: "traidor",        claves: ["traidor", "traicionero", "ingrato", "despreciable"] },
  { nombre: "confianza",      claves: ["confianza", "fiable", "de fiar", "confiable"] }
];

// Busca la frase completa dentro del texto (sirve para claves de varias palabras)
function contiene(textoNormalizado, frase) {
  return (" " + textoNormalizado + " ").includes(" " + normalizar(frase) + " ");
}

function detectarIntencion(texto) {
  const limpio = normalizar(texto);
  for (const intencion of INTENCIONES) {
    if (intencion.claves.some(c => contiene(limpio, c))) return intencion.nombre;
  }
  return "desconocida";          // si no entendió nada
}

const RESPUESTAS = {
  saludo: {
    bien: "¡Saludos, soy Optimus Prime! ¿Cómo estás, viajero?",
    mal:  "¿Un humano? ¿Qué necesitas de mí, pequeño humano?"
  },
  reto: {
    bien: "Acepto ponerte a prueba, humano. Escucha mi pregunta.",
    mal:  "No pongo retos a quien me falta al respeto."
  },
  ubicacion: {
    bien: "La ubicación secreta de la paz solo se la confío a quien se gana mi confianza. Demuéstrame que eres digno.",
    mal:  "No estoy de humor para dar direcciones. Mejor vete."
  },
  nombre: {
    bien: "Me llaman Optimus Prime. ¿Y tú?",
    mal:  "Mi nombre es 'Autobots, a rodar'."
  },
  moribundo: {
    bien: "Lamento escuchar que estás herido. ¿Necesitas ayuda?",
    mal:  "No me importa tu estado. ¡Vete de aquí!"
  },
  traidor: {
    bien: "No soy un traidor, soy Optimus Prime. ¿Por qué me acusas de traición?",
    mal:  "¡No me llames traidor! ¡Soy un líder honorable!"
  },
  despedida: {
    bien: "Que la paz te acompañe, viajero. Vuelve cuando quieras.",
    mal:  "Retírate. No eres bienvenido en mi presencia."
  },
  agradecimiento: {
    bien: "Tu gratitud honra a los autobots. Gracias a ti también, humano.",
    mal:  "¿Gracias? Las palabras vacías no ganan mi confianza."
  },
  insulto: {
    bien: "¿Insultarme? Un héroe no responde con ira, pero tampoco olvida el respeto.",
    mal:  "¡Basta! Soy el líder de los autobots. Mide tus palabras, humano."
  },
  ayuda: {
    bien: "Los autobots siempre ayudamos a quien lo necesita. ¿Qué ocurre?",
    mal:  "No tengo tiempo para quien me falta al respeto. Retírate."
  },
  decepticon: {
    bien: "¡Cuidado! Los Decepticons son peligrosos. Mantente alerta.",
    mal:  "¡No me hables de los Decepticons! ¡Son mis enemigos!"
  },
  confianza: {
    bien: "¡Gracias por confiar en mí! Eres un buen viajero.",
    mal:  "No me hables de confianza. No me fío de los humanos."
  },
  desconocida: {
    bien: "No te entendí del todo, pero tu tono es amable. Dímelo de otra forma, humano.",
    mal:  "No comprendo tus palabras, y tu tono no me agrada."
  }
};

// ---------- IA en la nube (Bloque 8) ----------
// Le pide la respuesta al servidor (no a NVIDIA directamente).
// Si algo falla devuelve null y el juego usa el diccionario como plan B.
async function consultarDragonIA(texto, historial) {
  try {
    const respuesta = await fetch("/api/dragon", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mensaje: texto, historial }),
      signal: AbortSignal.timeout(20000)
    });
    if (!respuesta.ok) return null;
    return await respuesta.json();     // { sentimiento: -10..10 (o null), respuesta: "..." }
  } catch (error) {
    return null;
  }
}