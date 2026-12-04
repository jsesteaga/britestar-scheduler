package main

type Service struct {
	repository *Repository
}

func (s *Service) ListWorkers() ([]Worker, error) {
	return s.repository.ListWorkers()
}
