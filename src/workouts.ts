export interface ExerciseStep {
  name: string;
  durationSec: number;
  repsHint: string;
  tip: string;
}

export interface QuickWorkout {
  id: string;
  title: string;
  durationMin: number;
  level: 'Iniciante' | 'Intermédio' | 'Todos os níveis';
  location: 'Em casa' | 'Ginásio' | 'Casa ou ginásio';
  description: string;
  imageKey: 'fisico' | 'fitnessAlt' | 'running';
  exercises: ExerciseStep[];
}

export const QUICK_WORKOUTS: QuickWorkout[] = [
  {
    id: 'energia-matinal',
    title: 'Energia Matinal Rápida',
    durationMin: 8,
    level: 'Todos os níveis',
    location: 'Em casa',
    description: 'Acorda o corpo em poucos minutos, ativa a circulação e melhora o foco logo pela manhã.',
    imageKey: 'running',
    exercises: [
      { name: 'Marcha ativa no lugar', durationSec: 45, repsHint: 'Ritmo constante', tip: 'Sobe os joelhos até à altura da cintura e acompanha com os braços.' },
      { name: 'Agachamentos livres', durationSec: 45, repsHint: '12–15 reps', tip: 'Peito aberto, peso nos calcanhares e desce de forma controlada.' },
      { name: 'Flexões inclinadas ou no chão', durationSec: 40, repsHint: '8–12 reps', tip: 'Mantém o abdómen firme e o corpo alinhado da cabeça aos pés.' },
      { name: 'Polichinelos leves', durationSec: 40, repsHint: 'Ritmo moderado', tip: 'Aterra suavemente na ponta dos pés para proteger os joelhos.' },
      { name: 'Prancha frontal', durationSec: 40, repsHint: 'Estático', tip: 'Olha para o chão e evita deixar a lombar cair.' },
      { name: 'Alongamento de coluna e ombros', durationSec: 50, repsHint: 'Respiração lenta', tip: 'Inspira fundo pelo nariz ao subir os braços e expira ao soltar.' },
    ],
  },
  {
    id: 'forca-corpo-inteiro',
    title: 'Força Corpo Inteiro',
    durationMin: 15,
    level: 'Intermédio',
    location: 'Casa ou ginásio',
    description: 'Trabalha pernas, peito, costas e core num bloco direto sem perder tempo.',
    imageKey: 'fisico',
    exercises: [
      { name: 'Aquecimento articular', durationSec: 60, repsHint: 'Ombros e ancas', tip: 'Faz rotações amplas para preparar as articulações.' },
      { name: 'Agachamento com pausa', durationSec: 60, repsHint: '12 reps', tip: 'Pausa 2 segundos em baixo e sobe com potência.' },
      { name: 'Flexões clássicas', durationSec: 60, repsHint: '10–14 reps', tip: 'Podes apoiar os joelhos se precisares de manter boa forma.' },
      { name: 'Avanços alternados (Lunges)', durationSec: 60, repsHint: '10 por perna', tip: 'Mantém o tronco reto e o joelho alinhado ao pé.' },
      { name: 'Remada com halteres ou mochila', durationSec: 60, repsHint: '12 reps', tip: 'Aperta as omoplatas no topo do movimento.' },
      { name: 'Descanso ativo', durationSec: 40, repsHint: 'Hidratação', tip: 'Respira fundo e caminha ligeiramente.' },
      { name: 'Ponte de glúteos', durationSec: 60, repsHint: '15 reps', tip: 'Aperta os glúteos durante 1 segundo no ponto mais alto.' },
      { name: 'Prancha com toque no ombro', durationSec: 50, repsHint: '12 toques', tip: 'Evita balançar a anca ao tirar uma mão do chão.' },
      { name: 'Alongamento final', durationSec: 60, repsHint: 'Pernas e peito', tip: 'Sustenta cada posição por 20 segundos respirando devagar.' },
    ],
  },
  {
    id: 'core-postura',
    title: 'Core & Postura',
    durationMin: 10,
    level: 'Todos os níveis',
    location: 'Em casa',
    description: 'Fortalece o abdómen e alivia tensões nas costas após horas ao computador.',
    imageKey: 'fitnessAlt',
    exercises: [
      { name: 'Gato e camelo (mobilidade)', durationSec: 50, repsHint: 'Movimento suave', tip: 'Alterna arqueando e arredondando as costas lentamente.' },
      { name: 'Prancha frontal', durationSec: 45, repsHint: 'Estático', tip: 'Cotovelos diretamente abaixo dos ombros.' },
      { name: 'Dead Bug (abdómen)', durationSec: 50, repsHint: '10 por lado', tip: 'Mantém a lombar colada ao tapete durante todo o exercício.' },
      { name: 'Prancha lateral direita', durationSec: 40, repsHint: 'Estático', tip: 'Empurra a anca para cima mantendo linha reta.' },
      { name: 'Prancha lateral esquerda', durationSec: 40, repsHint: 'Estático', tip: 'Respira de forma constante sem prender o ar.' },
      { name: 'Bird Dog (equilíbrio)', durationSec: 50, repsHint: '10 por lado', tip: 'Estica braço e perna opostos sem rodar a bacia.' },
      { name: 'Postura da criança', durationSec: 60, repsHint: 'Relaxamento', tip: 'Alonga bem os braços à frente e liberta os ombros.' },
    ],
  },
  {
    id: 'cardio-rapido',
    title: 'Cardio Rápido em Casa',
    durationMin: 12,
    level: 'Intermédio',
    location: 'Em casa',
    description: 'Sobe a frequência cardíaca e ganha resistência sem precisar de sair de casa.',
    imageKey: 'running',
    exercises: [
      { name: 'Polichinelos rápidos', durationSec: 45, repsHint: 'Ritmo forte', tip: 'Mantém os ombros relaxados e respiração ritmada.' },
      { name: 'Corrida estacionária (joelhos altos)', durationSec: 45, repsHint: 'Ritmo ativo', tip: 'Mantém o tronco ligeiramente inclinado à frente.' },
      { name: 'Descanso', durationSec: 25, repsHint: 'Recupera', tip: 'Solta os braços e inspira fundo.' },
      { name: 'Mountain Climbers', durationSec: 45, repsHint: 'Ritmo firme', tip: 'Traz os joelhos ao peito mantendo o quadril baixo.' },
      { name: 'Agachamento + elevação de panturrilha', durationSec: 50, repsHint: '14 reps', tip: 'Sobe na ponta dos pés no final de cada repetição.' },
      { name: 'Descanso', durationSec: 25, repsHint: 'Recupera', tip: 'Bebe um golo pequeno de água.' },
      { name: 'Sombra de boxe rápido', durationSec: 50, repsHint: 'Energia total', tip: 'Gira a cintura nos socos mantendo a guarda alta.' },
      { name: 'Desaceleração e respiração', durationSec: 60, repsHint: 'Calma', tip: 'Caminha pelo espaço até baixar os batimentos.' },
    ],
  },
  {
    id: 'academia-pratica',
    title: 'Academia — Sessão Prática',
    durationMin: 20,
    level: 'Todos os níveis',
    location: 'Ginásio',
    description: 'Roteiro objetivo para chegar à academia, treinar bem e sair sem enrolação.',
    imageKey: 'fisico',
    exercises: [
      { name: 'Esteira ou bicicleta (aquecimento)', durationSec: 180, repsHint: '3 min', tip: 'Ritmo confortável apenas para subir a temperatura corporal.' },
      { name: 'Supino ou press de peito', durationSec: 120, repsHint: '3 x 10–12 reps', tip: 'Carga desafiadora mantendo controlo na descida.' },
      { name: 'Puxada frontal ou remada', durationSec: 120, repsHint: '3 x 10–12 reps', tip: 'Puxa com as costas e evita balançar o tronco.' },
      { name: 'Leg press ou agachamento', durationSec: 150, repsHint: '3 x 12 reps', tip: ' amplitude segura e joelhos alinhados com a ponta do pé.' },
      { name: 'Desenvolvimento de ombros', durationSec: 120, repsHint: '3 x 10 reps', tip: 'Mantém o abdómen contraído para proteger a lombar.' },
      { name: 'Prancha abdominal final', durationSec: 60, repsHint: '2 x 30s', tip: 'Respira calmamente durante todo o tempo.' },
    ],
  },
  {
    id: 'alongamento-recuperacao',
    title: 'Alongamento & Alívio',
    durationMin: 8,
    level: 'Iniciante',
    location: 'Em casa',
    description: 'Ideal para o fim do dia, libertando rigidez no pescoço, costas e pernas.',
    imageKey: 'fitnessAlt',
    exercises: [
      { name: 'Pescoço e trapézio', durationSec: 50, repsHint: '25s cada lado', tip: 'Inclina suavemente a cabeça sem puxar com força.' },
      { name: 'Abertura de peito na parede', durationSec: 50, repsHint: '25s cada lado', tip: 'Alivia a postura curva do trabalho ou estudo.' },
      { name: 'Flexão suave à frente', durationSec: 60, repsHint: 'Relaxa as costas', tip: 'Dobra ligeiramente os joelhos se sentires tensão.' },
      { name: 'Alongamento de quadríceps', durationSec: 50, repsHint: '25s cada perna', tip: 'Apoia uma mão numa parede para equilíbrio.' },
      { name: 'Torção suave sentado', durationSec: 60, repsHint: '30s cada lado', tip: 'Mantém a coluna longa ao rodar o tronco.' },
      { name: 'Respiração 4-4-4 final', durationSec: 60, repsHint: '4 ciclos', tip: 'Inspira 4s, segura 4s e expira 4s para desacelerar.' },
    ],
  },
];

export function getWorkoutById(id?: string): QuickWorkout | undefined {
  if (!id) return undefined;
  return QUICK_WORKOUTS.find((w) => w.id === id);
}
