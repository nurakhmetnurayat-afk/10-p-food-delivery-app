import type { Address } from '@/api/types';
import type { IconName } from '@/components/Icon';

export const LABELS: Record<Address['label'], { icon: IconName; title: string }> = {
  home: { icon: 'home', title: 'Дом' },
  work: { icon: 'briefcase', title: 'Работа' },
  other: { icon: 'pin', title: 'Другое' },
};

export const fullAddress = (a: Pick<Address, 'street' | 'apartment'>) =>
  [a.street, a.apartment && `кв. ${a.apartment}`].filter(Boolean).join(', ');
