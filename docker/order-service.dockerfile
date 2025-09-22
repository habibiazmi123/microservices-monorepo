FROM golang:1.25-alpine AS builder

WORKDIR /app

RUN apk add --no-cache git \
 && go install github.com/air-verse/air@latest

COPY apps/order-service/go.mod apps/order-service/go.sum ./
RUN go mod download

COPY apps/order-service/ ./

EXPOSE 3002

CMD ["air"]
