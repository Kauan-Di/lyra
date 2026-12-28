package app.lyra.care.application.service;

import app.lyra.care.domain.ProfessionalProfile;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.assertThat;

class ProfessionalProfileServicesTest {

    private final InMemoryProfessionalProfileRepository repository = new InMemoryProfessionalProfileRepository();
    private final UserId user = UserId.random();

    @Test
    void savesFindsAndDeletesTheProfile() {
        new SaveProfessionalProfileService(repository).saveProfile(user, "123", 3);

        assertThat(new FindProfessionalProfileService(repository).findProfile(user)).contains(new ProfessionalProfile("123", 3));
        new DeleteProfessionalProfileService(repository, new InMemoryCareRepository()).deleteProfile(user);
        assertThat(repository.find(user)).isEmpty();
    }
}
