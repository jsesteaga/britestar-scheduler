package main

import (
	"database/sql"
)

func migrate(db *sql.DB) error {
	_, err := db.Exec("CREATE TABLE IF NOT EXISTS workers (id TEXT PRIMARY KEY, username TEXT not null unique, name TEXT not null, avatar_color TEXT not null)")
	return err
}
