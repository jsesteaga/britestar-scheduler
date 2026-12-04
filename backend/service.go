package main

type Service struct {
	repository *Repository
}

func (s *Service) ListWorkers() ([]Worker, error) {
	return s.repository.ListWorkers()
}

func (s *Service) CreateWorker(w Worker) error {
	return s.repository.CreateWorker(w)
}
