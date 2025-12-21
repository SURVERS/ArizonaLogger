package database

import (
	"context"
	"database/sql"
	"fmt"
	"log"
	"sync"

	"github.com/golang-migrate/migrate/v4"
	"github.com/golang-migrate/migrate/v4/database/postgres"
	_ "github.com/golang-migrate/migrate/v4/source/file"
	"github.com/jackc/pgx/v5/pgxpool"
	_ "github.com/lib/pq"
)

var (
	Pool *pgxpool.Pool // Изменил тип на pgxpool.Pool
	once sync.Once
)

func Connect(connect string) (*pgxpool.Pool, error) {
	var err error
	var pool *pgxpool.Pool

	once.Do(func() {
		// Подключаемся через pgxpool
		config, configErr := pgxpool.ParseConfig(connect)
		if configErr != nil {
			err = configErr
			return
		}

		pool, err = pgxpool.NewWithConfig(context.Background(), config)
		if err != nil {
			return
		}

		// Проверяем подключение
		if pingErr := pool.Ping(context.Background()); pingErr != nil {
			err = pingErr
			pool.Close()
			return
		}

		Pool = pool

		// Запускаем миграции через стандартный database/sql
		if migrateErr := RunMigration(connect); migrateErr != nil {
			err = migrateErr
			pool.Close()
		}
	})

	if err != nil {
		log.Fatal("Ошибка подключения:", err)
		return nil, err
	}

	return Pool, nil
}

func Close() {
	if Pool != nil {
		Pool.Close()
	}
}

func RunMigration(dbURL string) error {
	// Для миграций используем стандартный database/sql с драйвером pq
	db, err := sql.Open("postgres", dbURL)
	if err != nil {
		return fmt.Errorf("не удалось открыть БД для миграций: %w", err)
	}
	defer db.Close()

	// Проверяем подключение
	if err := db.Ping(); err != nil {
		return fmt.Errorf("не удалось подключиться к БД: %w", err)
	}

	// Создаем драйвер для миграций
	driver, err := postgres.WithInstance(db, &postgres.Config{})
	if err != nil {
		return fmt.Errorf("не удалось создать драйвер миграций: %w", err)
	}

	// Создаем объект миграции
	m, err := migrate.NewWithDatabaseInstance(
		"file://migrations", // Проверьте, что папка migrations существует
		"postgres",
		driver,
	)
	if err != nil {
		return fmt.Errorf("не удалось создать мигратор: %w", err)
	}

	// Применяем миграции
	if err := m.Up(); err != nil && err != migrate.ErrNoChange {
		return fmt.Errorf("ошибка применения миграций: %w", err)
	}

	fmt.Println("Миграции успешно выполнены!")
	return nil
}
