export interface User {
    id: string;
    email: string;
    name: string;
    createdAt: Date;
}
export interface CreateUserRequest {
    email: string;
    name: string;
}
export interface Order {
    id: string;
    userId: string;
    items: OrderItem[];
    total: number;
    status: OrderStatus;
    createdAt: Date;
}
export interface OrderItem {
    productId: string;
    quantity: number;
    price: number;
}
export declare enum OrderStatus {
    PENDING = "pending",
    CONFIRMED = "confirmed",
    SHIPPED = "shipped",
    DELIVERED = "delivered",
    CANCELLED = "cancelled"
}
export interface CreateOrderRequest {
    userId: string;
    items: OrderItem[];
}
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
