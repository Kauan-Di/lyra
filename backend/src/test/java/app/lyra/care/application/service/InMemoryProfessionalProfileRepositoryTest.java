package app.lyra.care.application.service;

import app.lyra.care.application.port.out.ProfessionalProfileRepository;
import app.lyra.care.application.port.out.ProfessionalProfileRepositoryContract;
import app.lyra.shared.domain.UserId;

class InMemoryProfessionalProfileRepositoryTest implements ProfessionalProfileRepositoryContract {

    private final InMemoryProfessionalProfileRepository repository = new InMemoryProfessionalProfileRepository();
    private final UserId owner = UserId.random();
    private final UserId otherOwner = UserId.random();

    @Override
    public ProfessionalProfileRepository repository() {
        return repository;
    }

    @Override
    public UserId owner() {
        return owner;
    }

    @Override
    public UserId otherOwner() {
        return otherOwner;
    }
}
