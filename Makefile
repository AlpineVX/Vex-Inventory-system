.PHONY: install dev test lint build start check docker-build docker-up docker-down qr

install:
	bun install

dev:
	bun run dev

lint:
	bun run lint

test:
	bun run test

build:
	bun run build

start:
	NODE_ENV=production bun run start

check: lint test build

docker-build:
	docker build -t vex-654-inventory .

docker-up:
	docker compose up -d --build

docker-down:
	docker compose down

qr:
	bun run create:qr-badges
