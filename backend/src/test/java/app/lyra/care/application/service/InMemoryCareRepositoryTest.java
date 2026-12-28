package app.lyra.care.application.service;

import app.lyra.care.application.port.out.CareRepository;
import app.lyra.care.application.port.out.CareRepositoryContract;
import app.lyra.shared.domain.UserId;

class InMemoryCareRepositoryTest implements CareRepositoryContract {

    private final InMemoryCareRepository repository = new InMemoryCareRepository();

    @Override
    public CareRepository repository() {
        return repository;
    }

    @Override
    public UserId newUser() {
        return UserId.random();
    }
}
