package usecase

import (
	"context"
	"encoding/json"
	"log"
	"order-service/internal/domain"
	"order-service/internal/infrastructure/messaging"
)

type orderUsecase struct {
	orderRepo domain.OrderRepository
	rabbit    *messaging.RabbitMQ
}

func NewOrderUsecase(orderRepo domain.OrderRepository, rabbit *messaging.RabbitMQ) domain.OrderUsecase {
	return &orderUsecase{
		orderRepo: orderRepo,
		rabbit:    rabbit,
	}
}

func (u *orderUsecase) Create(ctx context.Context, order *domain.Order) error {
	order.Status = domain.OrderStatusPending
	if err := u.orderRepo.Create(ctx, order); err != nil {
		return err
	}

	// Publish order created event
	event := map[string]interface{}{
		"order_id":     order.ID,
		"user_id":      order.UserID,
		"product_name": order.ProductName,
		"quantity":     order.Quantity,
		"price":        order.Price,
		"status":       order.Status,
	}

	eventData, _ := json.Marshal(event)
	u.rabbit.Publish("order.events", eventData)

	return nil
}

func (u *orderUsecase) GetByID(ctx context.Context, id uint) (*domain.Order, error) {
	return u.orderRepo.GetByID(ctx, id)
}

func (u *orderUsecase) GetAll(ctx context.Context, limit, offset int) ([]*domain.Order, error) {
	return u.orderRepo.GetAll(ctx, limit, offset)
}

func (u *orderUsecase) GetByUserID(ctx context.Context, userID uint) ([]*domain.Order, error) {
	return u.orderRepo.GetByUserID(ctx, userID)
}

func (u *orderUsecase) UpdateStatus(ctx context.Context, id uint, status domain.OrderStatus) error {
	if err := u.orderRepo.UpdateStatus(ctx, id, status); err != nil {
		return err
	}

	// Get order details for event
	order, err := u.orderRepo.GetByID(ctx, id)
	if err != nil {
		return err
	}

	// Publish order status updated event
	event := map[string]interface{}{
		"order_id": order.ID,
		"user_id":  order.UserID,
		"status":   status,
	}

	eventData, _ := json.Marshal(event)
	u.rabbit.Publish("order.events", eventData)

	return nil
}

func (u *orderUsecase) HandleUserEvent(ctx context.Context, eventType string, userID uint) error {
	switch eventType {
	case "user.created":
		log.Printf("User created: %d", userID)
		// Handle user created if needed
	case "user.updated":
		log.Printf("User updated: %d", userID)
		// Handle user updates if needed
	case "user.deleted":
		// Handle user deletion - could cancel all pending orders for this user
		log.Printf("Handling user deletion for user ID: %d", userID)
		// Additional business logic can be added here
	}
	return nil
}
