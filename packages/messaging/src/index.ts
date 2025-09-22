import amqp from 'amqplib';
import type { ChannelModel, Channel } from 'amqplib';
import { MessageTypes } from '@monorepo/shared-types';

export class MessageBroker {
  private connection: ChannelModel | null = null;
  private channel: Channel | null = null;
  
  async connect(url: string = 'amqp://localhost'): Promise<void> {
    const MAX_RETRIES = 5;

    for (let i = 0; i < MAX_RETRIES; i++) {
      try {
        this.connection = await amqp.connect(url);
        this.channel = await this.connection.createChannel();
        
        console.log('✅ Connected to RabbitMQ');
        break;
      } catch (error) {
        console.log(`⏳ RabbitMQ attempt ${i + 1}/${MAX_RETRIES} failed:`, error);
        if (i === MAX_RETRIES - 1) throw error;
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }
  }

  async publishMessage(exchange: string, routingKey: string, message: MessageTypes): Promise<void> {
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

  async consumeMessages(
    exchange: string,
    routingKey: string,
    queueName: string,
    callback: (message: MessageTypes) => Promise<void>
  ): Promise<void> {
    if (!this.channel) {
      throw new Error('Channel not initialized');
    }

    await this.channel.assertExchange(exchange, 'topic', { durable: true });
    const queue = await this.channel.assertQueue(queueName, { durable: true });
    
    await this.channel.bindQueue(queue.queue, exchange, routingKey);
    
    this.channel.consume(queue.queue, async (msg) => {
      if (msg) {
        try {
          const message = JSON.parse(msg.content.toString()) as MessageTypes;
          await callback(message);
          this.channel!.ack(msg);
        } catch (error) {
          console.error('Error processing message:', error);
          this.channel!.nack(msg, false, false);
        }
      }
    });

    console.log(`Consuming messages from ${queueName}`);
  }

  async close(): Promise<void> {
    await this.channel?.close();
    await this.connection?.close();
  }
}

export const messageBroker = new MessageBroker();