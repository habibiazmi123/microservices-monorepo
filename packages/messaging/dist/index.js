"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.messageBroker = exports.MessageBroker = void 0;
const amqplib_1 = __importDefault(require("amqplib"));
class MessageBroker {
    constructor() {
        this.connection = null;
        this.channel = null;
    }
    async connect(url = 'amqp://localhost') {
        try {
            this.connection = await amqplib_1.default.connect(url);
            this.channel = await this.connection.createChannel();
            console.log('Connected to RabbitMQ');
        }
        catch (error) {
            console.error('Failed to connect to RabbitMQ:', error);
            throw error;
        }
    }
    async publishMessage(exchange, routingKey, message) {
        if (!this.channel) {
            throw new Error('Channel not initialized');
        }
        await this.channel.assertExchange(exchange, 'topic', { durable: true });
        const messageBuffer = Buffer.from(JSON.stringify(message));
        this.channel.publish(exchange, routingKey, messageBuffer, {
            persistent: true,
            timestamp: Date.now(),
        });
        console.log(`Message published: ${routingKey}`, message);
    }
    async consumeMessages(exchange, routingKey, queueName, callback) {
        if (!this.channel) {
            throw new Error('Channel not initialized');
        }
        await this.channel.assertExchange(exchange, 'topic', { durable: true });
        const queue = await this.channel.assertQueue(queueName, { durable: true });
        await this.channel.bindQueue(queue.queue, exchange, routingKey);
        this.channel.consume(queue.queue, async (msg) => {
            if (msg) {
                try {
                    const message = JSON.parse(msg.content.toString());
                    await callback(message);
                    this.channel.ack(msg);
                }
                catch (error) {
                    console.error('Error processing message:', error);
                    this.channel.nack(msg, false, false);
                }
            }
        });
        console.log(`Consuming messages from ${queueName}`);
    }
    async close() {
        await this.channel?.close();
        await this.connection?.close();
    }
}
exports.MessageBroker = MessageBroker;
exports.messageBroker = new MessageBroker();
