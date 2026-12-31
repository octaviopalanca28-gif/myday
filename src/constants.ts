import type { LifeArea, Priority, RepeatRule, GoalHorizon, VisualProfile } from './types';

export const APP_IMAGES = {
  heroWorkspace: '/src/assets/images/hero_daily_workspace_1798746400988.jpg',
  morningPlanning: '/src/assets/images/morning_planning_coffee_1798747987400.jpg',
  // Female editorial set
  femaleMental: '/src/assets/images/cat_mental_reading_1798746400807.jpg',
  femaleFisico: '/src/assets/images/woman_gym_strength_1798747985872.jpg',
  femaleFitnessAlt: '/src/assets/images/woman_fitness_stretch_1798747985153.jpg',
  femaleEspiritual: '/src/assets/images/cat_espiritual_meditation_1798746401310.jpg',
  femaleProfissional: '/src/assets/images/cat_profissional_work_1798746402657.jpg',
  femaleStudyAlt: '/src/assets/images/female_focus_study_1798748403938.jpg',
  femaleRunning: '/src/assets/images/cat_running_outdoor_1798746401133.jpg',
  // Male editorial set
  maleMental: '/src/assets/images/male_mental_reading_1798748403806.jpg',
  maleFisico: '/src/assets/images/cat_fisico_fitness_1798746401040.jpg',
  maleFitnessAlt: '/src/assets/images/male_fitness_kettlebell_1798748405452.jpg',
  maleEspiritual: '/src/assets/images/male_espiritual_meditation_1798748403386.jpg',
  maleProfissional: '/src/assets/images/male_profissional_work_1798748404235.jpg',
  maleStudyAlt: '/src/assets/images/focus_study_desk_1798747986423.jpg',
  maleRunning: '/src/assets/images/male_running_outdoor_1798748404076.jpg',
  // Default aliases
  mental: '/src/assets/images/cat_mental_reading_1798746400807.jpg',
  fisico: '/src/assets/images/cat_fisico_fitness_1798746401040.jpg',
  espiritual: '/src/assets/images/male_espiritual_meditation_1798748403386.jpg',
  profissional: '/src/assets/images/cat_profissional_work_1798746402657.jpg',
  running: '/src/assets/images/male_running_outdoor_1798748404076.jpg',
} as const;

export interface ProfileImageSet {
  heroWorkspace: string;
  morningPlanning: string;
  mental: string;
  fisico: string;
  espiritual: string;
  profissional: string;
  running: string;
  fitnessAlt: string;
  studyAlt: string;
  areaImage: (area: LifeArea) => string;
}

export const VISUAL_PROFILE_OPTIONS: Array<{
  id: VisualProfile;
  label: string;
  description: string;
}> = [
  { id: 'male', label: 'Masculino', description: 'Fotografias de treino, leitura e foco com homens' },
  { id: 'female', label: 'Feminino', description: 'Fotografias de treino, leitura e foco com mulheres' },
  { id: 'balanced', label: 'Equilibrado', description: 'Mistura equilibrada de homens e mulheres' },
];

export function getProfileImages(profile: VisualProfile = 'balanced'): ProfileImageSet {
  const set =
    profile === 'female'
      ? {
          mental: APP_IMAGES.femaleMental,
          fisico: APP_IMAGES.femaleFisico,
          espiritual: APP_IMAGES.femaleEspiritual,
          profissional: APP_IMAGES.femaleProfissional,
          running: APP_IMAGES.femaleRunning,
          fitnessAlt: APP_IMAGES.femaleFitnessAlt,
          studyAlt: APP_IMAGES.femaleStudyAlt,
        }
      : profile === 'male'
      ? {
          mental: APP_IMAGES.maleMental,
          fisico: APP_IMAGES.maleFisico,
          espiritual: APP_IMAGES.maleEspiritual,
          profissional: APP_IMAGES.maleProfissional,
          running: APP_IMAGES.maleRunning,
          fitnessAlt: APP_IMAGES.maleFitnessAlt,
          studyAlt: APP_IMAGES.maleStudyAlt,
        }
      : {
          // Exact 50/50 equilibrium across the 4 pillars and inspiration strip
          mental: APP_IMAGES.femaleMental,
          fisico: APP_IMAGES.maleFisico,
          espiritual: APP_IMAGES.maleEspiritual,
          profissional: APP_IMAGES.femaleProfissional,
          running: APP_IMAGES.maleRunning,
          fitnessAlt: APP_IMAGES.femaleFitnessAlt,
          studyAlt: APP_IMAGES.maleStudyAlt,
        };

  return {
    heroWorkspace: APP_IMAGES.heroWorkspace,
    morningPlanning: APP_IMAGES.morningPlanning,
    ...set,
    areaImage: (area: LifeArea) => {
      if (area === 'mental') return set.mental;
      if (area === 'fisico') return set.fisico;
      if (area === 'espiritual') return set.espiritual;
      if (area === 'profissional') return set.profissional;
      return set.running;
    },
  };
}

export const AREA_CONFIG: Record<
  LifeArea,
  {
    label: string;
    subtitle: string;
    image: string;
    colorHex: string;
    dotClass: string;
    textClass: string;
    borderClass: string;
    bgSoftClass: string;
  }
> = {
  mental: {
    label: 'Mental',
    subtitle: 'Leitura, aprendizagem, estudos e conhecimento',
    image: APP_IMAGES.mental,
    colorHex: '#2563EB',
    dotClass: 'bg-blue-600',
    textClass: 'text-blue-700 dark:text-blue-400',
    borderClass: 'border-blue-600/30',
    bgSoftClass: 'bg-blue-50 dark:bg-blue-950/40',
  },
  fisico: {
    label: 'Físico',
    subtitle: 'Academia, caminhadas, corrida e exercícios',
    image: APP_IMAGES.fisico,
    colorHex: '#16A34A',
    dotClass: 'bg-[#16A34A]',
    textClass: 'text-[#15803D] dark:text-emerald-400',
    borderClass: 'border-[#16A34A]/30',
    bgSoftClass: 'bg-emerald-50 dark:bg-emerald-950/40',
  },
  espiritual: {
    label: 'Espiritual',
    subtitle: 'Oração, meditação, reflexão e gratidão',
    image: APP_IMAGES.espiritual,
    colorHex: '#0D9488',
    dotClass: 'bg-teal-600',
    textClass: 'text-teal-700 dark:text-teal-400',
    borderClass: 'border-teal-600/30',
    bgSoftClass: 'bg-teal-50 dark:bg-teal-950/40',
  },
  profissional: {
    label: 'Profissional',
    subtitle: 'Trabalho, negócios, vendas, marketing e competências',
    image: APP_IMAGES.profissional,
    colorHex: '#1E293B',
    dotClass: 'bg-slate-700 dark:bg-slate-300',
    textClass: 'text-slate-700 dark:text-slate-300',
    borderClass: 'border-slate-500/30',
    bgSoftClass: 'bg-slate-100 dark:bg-slate-800/70',
  },
  pessoal: {
    label: 'Pessoal',
    subtitle: 'Rotina, família, organização e bem-estar',
    image: APP_IMAGES.running,
    colorHex: '#475569',
    dotClass: 'bg-slate-500',
    textClass: 'text-slate-600 dark:text-slate-400',
    borderClass: 'border-slate-400/30',
    bgSoftClass: 'bg-slate-100 dark:bg-slate-800/60',
  },
};

export const PRIORITY_LABEL: Record<Priority, string> = {
  alta: 'Alta',
  media: 'Média',
  baixa: 'Baixa',
};

export const REPEAT_LABEL: Record<RepeatRule, string> = {
  nenhuma: 'Não repetir',
  diaria: 'Todos os dias',
  dias_uteis: 'Dias úteis (Seg–Sex)',
  semanal: 'Semanalmente',
  mensal: 'Mensalmente',
};

export const HORIZON_LABEL: Record<GoalHorizon, string> = {
  diaria: 'Diária',
  semanal: 'Semanal',
  mensal: 'Mensal',
  anual: 'Anual',
};

export const CURRENCIES = [
  { code: 'EUR', symbol: '€', label: 'Euro (€)' },
  { code: 'USD', symbol: '$', label: 'Dólar ($)' },
  { code: 'AOA', symbol: 'Kz', label: 'Kwanza (Kz)' },
  { code: 'BRL', symbol: 'R$', label: 'Real (R$)' },
  { code: 'GBP', symbol: '£', label: 'Libra (£)' },
  { code: 'MZN', symbol: 'MT', label: 'Metical (MT)' },
];

export function formatCurrency(value: number, currencyCode = 'EUR'): string {
  const safeValue = Number.isFinite(value) ? value : 0;
  try {
    return new Intl.NumberFormat('pt-PT', {
      style: 'currency',
      currency: currencyCode,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safeValue);
  } catch {
    const found = CURRENCIES.find((c) => c.code === currencyCode);
    return `${safeValue.toFixed(2)} ${found?.symbol || currencyCode}`;
  }
}
