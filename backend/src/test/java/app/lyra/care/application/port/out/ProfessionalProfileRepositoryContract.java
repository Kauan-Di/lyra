package app.lyra.care.application.port.out;

import app.lyra.care.domain.ProfessionalProfile;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.assertThat;

public interface ProfessionalProfileRepositoryContract {

    ProfessionalProfileRepository repository();

    UserId owner();

    UserId otherOwner();

    @Test
    default void savesAProfileAndFindsIt() {
        repository().save(owner(), new ProfessionalProfile("123", 3));

        assertThat(repository().find(owner())).contains(new ProfessionalProfile("123", 3));
    }

    @Test
    default void replacesTheProfileOfAUserThatAlreadyHasOne() {
        repository().save(owner(), new ProfessionalProfile("123", 3));
        assertThat(repository().find(owner())).isPresent();

        repository().save(owner(), new ProfessionalProfile("456", 4));

        assertThat(repository().find(owner())).contains(new ProfessionalProfile("456", 4));
    }

    @Test
    default void keepsTheProfileOfEachUserApart() {
        repository().save(owner(), new ProfessionalProfile("123", 3));

        repository().delete(otherOwner());

        assertThat(repository().find(otherOwner())).isEmpty();
        assertThat(repository().find(owner())).isPresent();
    }

    @Test
    default void deletesAProfile() {
        repository().save(owner(), new ProfessionalProfile("123", 3));

        repository().delete(owner());

        assertThat(repository().find(owner())).isEmpty();
    }
}
