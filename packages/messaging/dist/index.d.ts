import { MessageTypes } from '@monorepo/shared-types';
export declare class MessageBroker {
    private connection;
    private channel;
    connect(url?: string): Promise<void>;
    publishMessage(exchange: string, routingKey: string, message: MessageTypes): Promise<void>;
    consumeMessages(exchange: string, routingKey: string, queueName: string, callback: (message: MessageTypes) => Promise<void>): Promise<void>;
    close(): Promise<void>;
}
export declare const messageBroker: MessageBroker;
