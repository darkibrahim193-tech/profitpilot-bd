import type { Order } from '../../types';

export function orderRevenue(order: Order): number {
  return order.status === 'delivered'
    ? order.quantity * order.sellingPrice + order.deliveryCharge
    : 0;
}

export function orderProfit(order: Order): number {
  if (order.status === 'delivered') {
    return (
      orderRevenue(order) -
      order.quantity * order.productCost -
      order.courierCost -
      order.packagingCost -
      order.adsCost
    );
  }
  if (order.status === 'returned') {
    return -(order.courierCost + order.packagingCost + order.adsCost);
  }
  if (order.status === 'cancelled') return -order.adsCost;
  return 0;
}
