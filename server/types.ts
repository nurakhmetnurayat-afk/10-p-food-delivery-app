export type Role = 'customer' | 'chef';

export type OrderStatus = 'accepted' | 'cooking' | 'on_the_way' | 'delivered' | 'cancelled';

export interface Category {
  id: string;
  name: string;
  emoji: string;
}

export interface Restaurant {
  id: string;
  name: string;
  tags: string[];
  rating: number;
  deliveryTime: string;
  deliveryFee: number;
  image: string;
  description?: string;
}

export interface Ingredient {
  emoji: string;
  name: string;
}

export interface Size {
  id: string;
  label: string;
  extra: number;
}

export interface Dish {
  id: string;
  restaurantId: string;
  category: string;
  name: string;
  price: number;
  emoji: string;
  image: string | null;
  description: string;
  ingredients?: Ingredient[];
  sizes?: Size[];
  popular?: boolean;
}

export interface Promo {
  code: string;
  percent: number;
  title: string;
}

export interface Courier {
  name: string;
  phone: string;
  avatar: string;
}

export interface UserRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  bio: string;
  role: Role;
  restaurant_id: string | null;
  password_hash: string;
  avatar: string | null;
  created_at: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  bio: string;
  role: Role;
  restaurantId?: string;
  avatar: string | null;
  createdAt: string;
}

export interface RestaurantRow {
  id: string;
  name: string;
  tags: string[];
  rating: number;
  delivery_time: string;
  delivery_fee: number;
  image: string;
  description: string;
  review_count: number;
  review_sum: number;
}

export interface DishRow {
  id: string;
  restaurant_id: string;
  category_id: string;
  name: string;
  price: number;
  emoji: string;
  image: string | null;
  description: string;
  ingredients: Ingredient[];
  sizes: Size[];
  popular: boolean;
  custom: boolean;
  restaurant_name: string;
  restaurant_rating: number;
  delivery_time: string;
}

export interface OrderRow {
  id: string;
  number: number;
  user_id: string;
  customer_name: string;
  restaurant_id: string;
  restaurant_name: string;
  restaurant_image: string;
  address: string;
  comment: string;
  payment: 'card' | 'cash';
  card_last4: string | null;
  promo_code: string | null;
  subtotal: number;
  delivery_fee: number;
  discount: number;
  total: number;
  courier: Courier;
  chef_controlled: boolean;
  created_at: string;
}

export interface OrderItemRow {
  order_id: string;
  dish_id: string;
  name: string;
  emoji: string;
  image: string | null;
  size: string | null;
  price: number;
  quantity: number;
}

export interface StatusEvent {
  status: OrderStatus;
  at: string;
}

export interface ReviewRow {
  id: string;
  order_id: string;
  restaurant_id: string;
  user_name: string;
  rating: number;
  title: string;
  text: string;
  created_at: string;
}

export interface AuthLocals {
  user: UserRow;
  token: string;
}
