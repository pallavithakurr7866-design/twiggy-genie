import type {
  AddToCartRequest,
  Cart,
  MenuRequest,
  Order,
  PlaceOrderRequest,
  Preview,
  SearchRequest,
} from '@twiggy/contracts';
import { callService, USER_HEADER } from '@twiggy/service-kit';
import { config } from '../../config.js';

/** The commerce API as this one signed user sees it. */
export function commerceFor(assertion: string) {
  const headers = { [USER_HEADER]: assertion };
  const catalog = <T>(path: string, body: unknown) =>
    callService<T>(config.CATALOG_URL, path, { body, headers });
  const ordering = <T>(path: string, body?: unknown, method?: 'GET' | 'POST') =>
    callService<T>(config.ORDERING_URL, path, { body, headers, method });
  return {
    search: (filters: SearchRequest) => catalog<object>('/search', filters),
    menu: (restaurantId: string, filters: MenuRequest) =>
      catalog<object>(`/restaurants/${encodeURIComponent(restaurantId)}/menu`, filters),
    addToCart: (request: AddToCartRequest) => ordering<Cart>('/cart/items', request),
    cart: () => ordering<Cart>('/cart'),
    preview: () => ordering<Preview>('/orders/preview', undefined, 'POST'),
    place: (request: PlaceOrderRequest) => ordering<Order>('/orders', request),
    order: (id: string) => ordering<Order>(`/orders/${encodeURIComponent(id)}`),
    cancel: (id: string) =>
      ordering<Order>(`/orders/${encodeURIComponent(id)}/cancel`, undefined, 'POST'),
  };
}
export type Commerce = ReturnType<typeof commerceFor>;
