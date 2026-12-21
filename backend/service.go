package main

type Service struct {
	repository *Repository
}

func (s *Service) ListWorkers() ([]Worker, error) {
	return s.repository.ListWorkers()
}

func (s *Service) DeleteWorker(id string) error {
	return s.repository.DeleteWorker(id)
}

func (s *Service) CreateWorker(w Worker) error {
	return s.repository.CreateWorker(w)
}

func (s *Service) UpdateWorker(w Worker) error {
	return s.repository.UpdateWorker(w)
}

func (s *Service) CreateShift(shift Shift) error {
	return s.repository.CreateShift(shift)
}
