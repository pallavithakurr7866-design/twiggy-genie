import type { Order, OrderStatus } from '@twiggy/contracts';

const NEWS: Partial<Record<OrderStatus, string>> = {
  ACCEPTED: 'has been accepted',
  PREPARING: 'is being prepared',
  OUT_FOR_DELIVERY: 'is out for delivery',
  DELIVERED: 'has been delivered',
  CANCELLED: 'was cancelled',
};

/** What changed since the last update, in words. Orders seen for the first time are not news. */
export function orderNews(seen: Map<string, OrderStatus>, orders: Order[]): string[] {
  const news: string[] = [];
  for (const order of orders) {
    const before = seen.get(order.order_id);
    const said = NEWS[order.status];
    if (before && before !== order.status && said)
      news.push(`Your ₹${order.total} order from ${order.restaurant.name} ${said}.`);
    seen.set(order.order_id, order.status);
  }
  return news;
}
