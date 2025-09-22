package main

import (
	"context"
	"fmt"
	"log"
	"net/http"
	"order-service/internal/config"
	httpdelivery "order-service/internal/delivery/http"
	"order-service/internal/infrastructure/database"
	"order-service/internal/infrastructure/messaging"
	"order-service/internal/repository"
	"order-service/internal/usecase"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/gin-gonic/gin"
)

func main() {
	// Load configuration
	cfg := config.Load()

	// Initialize database
	db, err := database.NewPostgresDB(cfg.Database.URL)
	if err != nil {
		log.Fatal("Failed to connect to database:", err)
	}

	// Run migrations
	if err := database.Migrate(db); err != nil {
		log.Fatal("Failed to run migrations:", err)
	}

	// Initialize RabbitMQ
	rabbit, err := messaging.NewRabbitMQ(cfg.RabbitMQ.URL)
	if err != nil {
		log.Fatal("Failed to connect to RabbitMQ:", err)
	}
	defer rabbit.Close()

	// Initialize repository
	orderRepo := repository.NewOrderRepository(db)

	// Initialize use case
	orderUsecase := usecase.NewOrderUsecase(orderRepo, rabbit)

	// Start consuming user events
	go rabbit.ConsumeUserEvents(orderUsecase)

	// Initialize HTTP handler
	orderHandler := httpdelivery.NewOrderHandler(orderUsecase)

	// Setup router
	router := gin.Default()
	api := router.Group("/api")
	{
		orders := api.Group("/orders")
		{
			orders.POST("", orderHandler.CreateOrder)
			orders.GET("/:id", orderHandler.GetOrder)
			orders.GET("", orderHandler.GetOrders)
			orders.PUT("/:id/status", orderHandler.UpdateOrderStatus)
			orders.GET("/user/:user_id", orderHandler.GetOrdersByUser)
		}
	}

	router.GET("/health", func(c *gin.Context) {
		sqlDB, err := db.DB()
		if err != nil {
			c.JSON(503, gin.H{
				"status":   "error",
				"service":  "order-service",
				"database": "disconnected",
				"error":    err.Error(),
			})
			return
		}

		if err := sqlDB.Ping(); err != nil {
			c.JSON(503, gin.H{
				"status":   "error",
				"service":  "order-service",
				"database": "disconnected",
				"error":    err.Error(),
			})
			return
		}

		c.JSON(200, gin.H{"status": "ok", "service": "order-service", "database": "connected"})
	})

	// Start server
	port := fmt.Sprintf(":%s", cfg.Port)
	srv := &http.Server{
		Addr:    port,
		Handler: router,
	}

	go func() {
		log.Printf("Order Service starting on :%s", port)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatal("Failed to start server:", err)
		}
	}()

	// Graceful shutdown
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit
	log.Println("Shutting down server...")

	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	if err := srv.Shutdown(ctx); err != nil {
		log.Fatal("Server forced to shutdown:", err)
	}
	log.Println("Server exited")
}
