import type { IconName } from '@/components/Icon';

const img = (file: string) => `https://www.themealdb.com/images/media/meals/${file}`;

export type Slide = {
  key: string;
  title: string;
  text: string;
  hero: string;
  side: [string, string];
  badge: IconName;
};

export const slides: Slide[] = [
  {
    key: 'favorites',
    title: 'Все любимые блюда',
    text: 'Собрали любимую еду в одном месте — выбирайте, а остальное мы сделаем сами',
    hero: img('44bzep1761848278.jpg'),
    side: [img('x0lk931587671540.jpg'), img('g046bb1663960946.jpg')],
    badge: 'heart',
  },
  {
    key: 'restaurants',
    title: 'Лучшие рестораны рядом',
    text: 'Кафе и рестораны вашего города с честными оценками и отзывами',
    hero: img('kos9av1699014767.jpg'),
    side: [img('04axct1763793018.jpg'), img('sstssx1487349585.jpg')],
    badge: 'store',
  },
  {
    key: 'chef',
    title: 'Готовят профессионалы',
    text: 'Блюда готовят из свежих продуктов прямо перед доставкой',
    hero: img('ip5xtp1769779958.jpg'),
    side: [img('rvxxuy1468312893.jpg'), img('vrspxv1511722107.jpg')],
    badge: 'chef',
  },
  {
    key: 'delivery',
    title: 'Быстрая доставка',
    text: 'Следите за курьером на карте и пишите ему прямо в приложении',
    hero: img('kcv6hj1598733479.jpg'),
    side: [img('rwuyqx1511383174.jpg'), img('feh9k21784665694.jpg')],
    badge: 'bike',
  },
];
