package app.lyra.care.application.service;

import app.lyra.care.application.port.out.ProfessionalProfileRepository;
import app.lyra.care.domain.ProfessionalProfile;
import app.lyra.shared.domain.UserId;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

class InMemoryProfessionalProfileRepository implements ProfessionalProfileRepository {

    private final Map<UserId, ProfessionalProfile> profiles = new HashMap<>();

    @Override
    public void save(UserId owner, ProfessionalProfile profile) {
        profiles.put(owner, profile);
    }

    @Override
    public Optional<ProfessionalProfile> find(UserId owner) {
        return Optional.ofNullable(profiles.get(owner));
    }

    @Override
    public void delete(UserId owner) {
        profiles.remove(owner);
    }
}
