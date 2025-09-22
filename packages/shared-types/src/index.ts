// User related types
export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateUserRequest {
  email: string;
  name: string;
}

// Order related types
export interface Order {
  id: string;
  userId: string;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrderItem {
  id?: string;
  productId: string;
  quantity: number;
  price: number;
  orderId?: string;
}

export enum OrderStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  SHIPPED = 'shipped',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled'
}

export interface CreateOrderRequest {
  userId: string;
  items: Omit<OrderItem, 'id' | 'orderId'>[];
}

// Message types for RabbitMQ
export interface UserCreatedMessage {
  type: 'user.created';
  data: {
    userId: string;
    email: string;
    name: string;
  };
}

export interface OrderCreatedMessage {
  type: 'order.created';
  data: {
    orderId: string;
    userId: string;
    total: number;
  };
}

export type MessageTypes = UserCreatedMessage | OrderCreatedMessage;