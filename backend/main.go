package main

import (
	"database/sql"
	"log"
	"net/http"

	_ "modernc.org/sqlite"
)

func main() {
	mux := http.NewServeMux()

	db, err := sql.Open("sqlite", "file:britestar.db?_pragma=foreign_keys(1)")
	if err != nil {
		log.Fatal(err)
	}

	err = db.Ping()
	if err != nil {
		log.Fatal(err)
	}

	defer db.Close()

	repo := &Repository{db: db}
	service := &Service{repository: repo}
	api := NewAPI(service)

	if err := migrate(db); err != nil {
		log.Fatal(err)
	}

	mux.HandleFunc("GET /api/health", api.Health)
	mux.HandleFunc("GET /api/workers", api.ListWorkers)
	mux.HandleFunc("POST /api/workers", api.CreateWorker)
	mux.HandleFunc("DELETE /api/workers/{id}", api.DeleteWorker)
	mux.HandleFunc("PUT /api/workers/{id}", api.UpdateWorker)
	mux.HandleFunc("POST /api/shifts", api.CreateShift)

	log.Println("listening on :8080")
	log.Fatal(http.ListenAndServe(":8080", mux))
}
