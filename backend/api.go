package main

import (
	"encoding/json"
	"errors"
	"log"
	"net/http"
)

type API struct {
	service *Service
}

func NewAPI(service *Service) *API {
	return &API{service: service}
}

func (api *API) Health(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (api *API) ListWorkers(w http.ResponseWriter, r *http.Request) {
	workers, err := api.service.ListWorkers()
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "Error loading workers"})
		log.Println("Error loading workers:", err)
		return
	}
	writeJSON(w, http.StatusOK, workers)
}

func (api *API) CreateWorker(w http.ResponseWriter, r *http.Request) {
	var worker Worker
	if err := json.NewDecoder(r.Body).Decode(&worker); err != nil {
		log.Println("Status Bad Request", err)
		http.Error(w, "Invalid Information Inputted to Create Worker", http.StatusBadRequest)
		return
	}
	err := api.service.CreateWorker(worker)
	if err != nil {
		log.Println("Internal Server Error", err)
		http.Error(w, "Internal Server Error", http.StatusInternalServerError)
		return
	}
	writeJSON(w, http.StatusCreated, worker)
}

func (api *API) DeleteWorker(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	err := api.service.DeleteWorker(id)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			log.Println("Worker Not Found", ErrNotFound)
			http.Error(w, "Worker not found", http.StatusNotFound)
			return
		}
		log.Println("Internal Server Error", err)
		http.Error(w, "Internal Server Error", http.StatusInternalServerError)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (api *API) UpdateWorker(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	var worker Worker
	if err := json.NewDecoder(r.Body).Decode(&worker); err != nil {
		log.Println("Status Bad Request", err)
		http.Error(w, "Invalid Information Inputted to Update Worker", http.StatusBadRequest)
		return
	}
	worker.ID = id
	err := api.service.UpdateWorker(worker)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			log.Println("Worker Not Found", ErrNotFound)
			http.Error(w, "Worker not found", http.StatusNotFound)
			return
		}
		log.Println("Internal Server Error", err)
		http.Error(w, "Internal Server Error", http.StatusInternalServerError)
		return
	}

	writeJSON(w, http.StatusOK, worker)
}

func (api *API) CreateShift(w http.ResponseWriter, r *http.Request) {
	var shift Shift
	if err := json.NewDecoder(r.Body).Decode(&shift); err != nil {
		log.Println("Status Bad Request", err)
		http.Error(w, "Invalid Information Inputted to Create Shift", http.StatusBadRequest)
		return
	}
	err := api.service.CreateShift(shift)
	if err != nil {
		log.Println("Internal Server Error", err)
		http.Error(w, "Internal Server Error", http.StatusInternalServerError)
		return
	}
	writeJSON(w, http.StatusCreated, shift)
}

func writeJSON(w http.ResponseWriter, status int, data any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(data)
}
