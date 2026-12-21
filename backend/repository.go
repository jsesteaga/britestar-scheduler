package main

import (
	"database/sql"
	"errors"
)

type Repository struct {
	db *sql.DB
}

var ErrNotFound = errors.New("not found")

func (r *Repository) ListWorkers() ([]Worker, error) {
	rows, err := r.db.Query("SELECT id, username, name, avatar_color FROM workers")
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	workers := []Worker{}
	for rows.Next() {
		var w Worker
		if err := rows.Scan(&w.ID, &w.Username, &w.Name, &w.AvatarColor); err != nil {
			return nil, err
		}
		workers = append(workers, w)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return workers, nil
}

func (r *Repository) DeleteWorker(id string) error {
	tableRes, err := r.db.Exec("DELETE FROM workers WHERE id = ?", id)
	if err != nil {
		return err
	}
	rowsChanged, err := tableRes.RowsAffected()
	if err != nil {
		return err
	}
	if rowsChanged == 0 {
		return ErrNotFound
	}
	return nil
}

func (r *Repository) UpdateWorker(w Worker) error {
	tableResult, err := r.db.Exec("UPDATE workers SET username = ?, name = ?, avatar_color = ? WHERE id = ?", w.Username, w.Name, w.AvatarColor, w.ID)
	if err != nil {
		return err
	}
	rowCount, err := tableResult.RowsAffected()
	if err != nil {
		return err
	}
	if rowCount == 0 {
		return ErrNotFound
	}
	return nil

}

func (r *Repository) CreateWorker(w Worker) error {
	_, err := r.db.Exec("INSERT INTO workers (id, username, name, avatar_color) VALUES (?, ?, ?, ?)", w.ID, w.Username, w.Name, w.AvatarColor)
	return err
}

func (r *Repository) CreateShift(s Shift) error {
	tx, err := r.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	_, err = tx.Exec("INSERT INTO shifts(id, date, start_time, end_time) VALUES (?, ?, ?, ?)", s.ID, s.Date, s.Start, s.End)
	if err != nil {
		return err
	}

	for _, workerID := range s.WorkerIDs {
		_, err = tx.Exec("INSERT INTO shift_workers(shift_id, worker_id) VALUES (?, ?)", s.ID, workerID)
		if err != nil {
			return err
		}
	}

	return tx.Commit()
}
