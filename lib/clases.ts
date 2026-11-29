// Única lista de clases individuales: la usan el panel del alumno, el admin y los correos.
// Los números de Vimeo NO van aquí (este archivo llega al navegador): están en lib/videos.ts.
export const CLASES_INDIVIDUALES: Array<{ id: number; title: string; nivel: string }> = [
  { id: 101, title: "Desbloqueando los ojos espirituales", nivel: "Basico" },
  { id: 102, title: "Cómo recibir Espíritu de Profecía", nivel: "Basico" },
  { id: 103, title: "Primeros pasos profetizando", nivel: "Basico" },
  { id: 104, title: "La honra y el llamado a profetizar", nivel: "Basico" },
  { id: 105, title: "Profecía por interpretación", nivel: "Basico" },
  { id: 106, title: "Profecía al tocar una persona", nivel: "Basico" },
  { id: 107, title: "Cómo ver letras y nombres en el espíritu", nivel: "Basico" },
  { id: 108, title: "Abrir los ojos y tener visiones", nivel: "Basico" },
  { id: 1, title: "El Secreto de la Meditación 1", nivel: "Intermedio" },
  { id: 2, title: "El Secreto de la Meditación 2", nivel: "Intermedio" },
  { id: 3, title: "El Secreto de la Meditación 3", nivel: "Intermedio" },
  { id: 4, title: "El Secreto de la Meditación 4", nivel: "Intermedio" },
  { id: 7, title: "4 horas instrumental para meditar", nivel: "Intermedio" },
  { id: 201, title: "LA LLAVE DE LA CIENCIA: ESTO ACTIVA LO PROFÉTICO", nivel: "Avanzado" },
  { id: 202, title: "La Meditación de los profetas para salir del cuerpo", nivel: "Avanzado" },
  { id: 203, title: "Actos Proféticos 1", nivel: "Avanzado" },
  { id: 204, title: "Actos Proféticos 2", nivel: "Avanzado" },
  { id: 205, title: "Acto profético 3", nivel: "Avanzado" },
  { id: 206, title: "Ángeles, Fantasmas y sombras", nivel: "Avanzado" },
  { id: 207, title: "El secreto de la prosperidad", nivel: "Avanzado" },
  { id: 208, title: "esto me hizo millonario (Parte 1)", nivel: "Avanzado" },
  { id: 209, title: "esto me hizo millonario (Parte 2)", nivel: "Avanzado" },
  { id: 210, title: "Si lo crees ya eres profeta", nivel: "Avanzado" },
  { id: 301, title: "Profecía Forense 1", nivel: "Avanzado" },
  { id: 401, title: "Meditación Imaginaria: Navegando en lo Invisible", nivel: "Avanzado" },
  { id: 402, title: "Este es mi SECRETO para hacer millones... Entrar en meditación antes que llegue", nivel: "Avanzado" },
];

export const CLASS_NAMES: Record<number, string> = {
  100: "Nivel Básico completo (8 clases)",
  ...Object.fromEntries(CLASES_INDIVIDUALES.map((c) => [c.id, c.title])),
};
