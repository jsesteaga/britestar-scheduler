package main

type Worker struct {
	ID          string `json:"id"`
	Username    string `json:"username"`
	Name        string `json:"name"`
	AvatarColor string `json:"avatarColor"`
	AvatarURL   string `json:"avatarUrl,omitempty"`
	NameClaimed bool   `json:"nameClaimed,omitempty"`
}

type Shift struct {
	ID        string   `json:"id"`
	Date      string   `json:"date"`
	Start     string   `json:"start"`
	End       string   `json:"end"`
	WorkerIDs []string `json:"workerIds"`
}
