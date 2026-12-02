import type { Order, OrderStatus } from './types';

export const statusLabel: Record<OrderStatus, string> = {
  pending: 'Pending',
  approved: 'Approved',
  in_transit: 'In transit',
  arrived: 'Driver arrived',
  delivered: 'Delivered',
  ready: 'Ready for pick up',
  picked_up: 'Picked up',
  cancelled: 'Cancelled',
};

export const statusTone: Record<OrderStatus, 'neutral' | 'success' | 'warning' | 'danger' | 'info'> = {
  pending: 'warning',
  approved: 'info',
  in_transit: 'info',
  arrived: 'success',
  delivered: 'success',
  ready: 'success',
  picked_up: 'success',
  cancelled: 'danger',
};

export const isOpen = (s: OrderStatus) => ['pending', 'approved', 'in_transit', 'arrived', 'ready'].includes(s);

/**
 * Without a backend there is no pharmacy to move orders along, so in local mode
 * a fresh order steps through its statuses on a short timer to show the flow.
 * With Supabase, the pharmacy (or an admin) sets `status` on the orders table.
 */
export function liveStatus(order: Order, backend: boolean, now = Date.now()): OrderStatus {
  if (backend || !['pending', 'approved', 'in_transit'].includes(order.status)) return order.status;
  const age = (now - new Date(order.createdAt).getTime()) / 1000;
  if (age > 3600) return order.status;
  if (order.method === 'pickup') return age > 30 ? 'ready' : 'pending';
  if (age > 90) return 'arrived';
  if (age > 40) return 'in_transit';
  if (age > 15) return 'approved';
  return 'pending';
}

export function nextOrderCode(orders: Order[]) {
  const max = orders.reduce((m, o) => Math.max(m, Number(o.code.replace(/\D/g, '')) || 0), 1026);
  return `QV-${max + 1}`;
}

/** Four-digit handover code the rider must match. Derived from the order so it stays stable. */
export function handoverCode(order: Order) {
  let h = 0;
  for (const c of order.id) h = (h * 31 + c.charCodeAt(0)) % 10000;
  return String(h).padStart(4, '0');
}
