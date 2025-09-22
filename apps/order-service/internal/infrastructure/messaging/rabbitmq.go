package messaging

import (
	"context"
	"encoding/json"
	"log"
	"order-service/internal/domain"
	"time"

	"github.com/streadway/amqp"
)

type RabbitMQ struct {
	conn    *amqp.Connection
	channel *amqp.Channel
}

func NewRabbitMQ(url string) (*RabbitMQ, error) {
	var conn *amqp.Connection
	var err error

	for i := 1; i <= 10; i++ {
		conn, err = amqp.Dial(url)
		if err == nil {
			break
		}
		log.Printf("RabbitMQ connection attempt %d failed: %v", i, err)
		time.Sleep(5 * time.Second)
	}
	if err != nil {
		return nil, err
	}

	ch, err := conn.Channel()
	if err != nil {
		return nil, err
	}

	if err := ch.ExchangeDeclare("order.events", "topic", true, false, false, false, nil); err != nil {
		return nil, err
	}

	if err := ch.ExchangeDeclare("user.events", "topic", true, false, false, false, nil); err != nil {
		return nil, err
	}

	return &RabbitMQ{
		conn:    conn,
		channel: ch,
	}, nil
}

func (r *RabbitMQ) Publish(routingKey string, body []byte) error {
	return r.channel.Publish(
		"order.events",
		routingKey,
		false,
		false,
		amqp.Publishing{
			ContentType: "application/json",
			Body:        body,
		},
	)
}

func (r *RabbitMQ) ConsumeUserEvents(orderUsecase domain.OrderUsecase) {
	// Declare queue for user events
	q, err := r.channel.QueueDeclare(
		"order.user.events", // name
		true,                // durable
		false,               // delete when unused
		false,               // exclusive
		false,               // no-wait
		nil,                 // arguments
	)
	if err != nil {
		log.Fatal("Failed to declare queue:", err)
	}

	// Bind queue to user events exchange
	err = r.channel.QueueBind(
		q.Name,        // queue name
		"user.*",      // routing key
		"user.events", // exchange
		false,
		nil,
	)
	if err != nil {
		log.Fatal("Failed to bind queue:", err)
	}

	msgs, err := r.channel.Consume(
		q.Name, // queue
		"",     // consumer
		false,  // auto-ack 🔥
		false,  // exclusive
		false,  // no-local
		false,  // no-wait
		nil,    // args
	)
	if err != nil {
		log.Fatal("Failed to register a consumer:", err)
	}

	go func() {
		for d := range msgs {
			eventType := d.RoutingKey

			var event map[string]interface{}
			if err := json.Unmarshal(d.Body, &event); err != nil {
				log.Printf("Error unmarshaling event: %v", err)
				// reject and discard (false, false) or requeue (false, true)
				d.Nack(false, false)
				continue
			}

			userIDFloat, ok := event["user_id"].(float64)
			if !ok {
				log.Printf("Invalid user ID")
				d.Nack(false, false)
				continue
			}
			userID := uint(userIDFloat)

			ctx := context.Background()
			if err := orderUsecase.HandleUserEvent(ctx, eventType, userID); err != nil {
				log.Printf("Error handling user event: %v", err)
				// requeue message if processing failed
				d.Nack(false, true)
			}

			// ✅ Ack only after successful processing
			if err := d.Ack(false); err != nil {
				log.Printf("Failed to ack message: %v", err)
			}
		}
	}()

	log.Println("Order service is listening for user events...")
}

func (r *RabbitMQ) Close() {
	if r.channel != nil {
		r.channel.Close()
	}
	if r.conn != nil {
		r.conn.Close()
	}
}
