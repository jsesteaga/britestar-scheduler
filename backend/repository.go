package main

import "database/sql"

type Repository struct {
	db *sql.DB
}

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
	_, err := r.db.Exec("DELETE FROM workers WHERE id = ?", id)
	return err
}

func (r *Repository) UpdateWorker(w Worker) error {
	_, err := r.db.Exec("UPDATE workers SET id = ?, username = ?, name = ?, avatar_color = ? WHERE id = ?", w.ID, w.Username, w.Name, w.AvatarColor, w.ID)
	return err
}

func (r *Repository) CreateWorker(w Worker) error {
	_, err := r.db.Exec("INSERT INTO workers (id, username, name, avatar_color) VALUES (?, ?, ?, ?)", w.ID, w.Username, w.Name, w.AvatarColor)
	return err
}
