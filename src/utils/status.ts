import type { IconName } from '@/components/Icon';
import type { OrderStatus } from '@/api/types';
import type { Palette } from '@/constants/theme';

export const statusColors = (c: Palette, s: OrderStatus) =>
  s === 'delivered'
    ? { fg: c.success, bg: c.successSoft }
    : s === 'cancelled'
      ? { fg: c.error, bg: c.errorSoft }
      : { fg: c.primary, bg: c.primarySoft };

export const STATUS_ICONS: Record<OrderStatus, IconName> = {
  accepted: 'receipt',
  cooking: 'chef',
  on_the_way: 'bike',
  delivered: 'check-circle',
  cancelled: 'x-circle',
};
