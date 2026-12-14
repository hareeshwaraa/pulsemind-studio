export interface Model {
  id: string;
  label: string;
  apiIdentifier: string;
  description: string;
}

export const models: Array<Model> = [
  {
    id: 'gpt-4o-mini',
    label: 'GPT-4o Mini',
    apiIdentifier: 'gpt-4o-mini',
    description: 'Fast, low-latency model for everyday chat and quick drafts',
  },
  {
    id: 'gpt-4o',
    label: 'GPT-4o',
    apiIdentifier: 'gpt-4o',
    description: 'Flagship multimodal model for complex reasoning and Canvas',
  },
  {
    id: 'gpt-4-turbo',
    label: 'GPT-4 Turbo',
    apiIdentifier: 'gpt-4-turbo',
    description: 'High-capacity context model for long-form synthesis',
  },
] as const;

export const DEFAULT_MODEL_NAME: string = 'gpt-4o-mini';
