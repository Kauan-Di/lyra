package app.lyra.care.adapter.out.persistence;

import app.lyra.TestUsers;
import app.lyra.TestcontainersConfiguration;
import app.lyra.care.application.port.out.ProfessionalProfileRepository;
import app.lyra.care.application.port.out.ProfessionalProfileRepositoryContract;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import({TestcontainersConfiguration.class, ProfessionalProfilePersistenceAdapter.class})
class ProfessionalProfilePersistenceAdapterTest implements ProfessionalProfileRepositoryContract {

    @Autowired
    private ProfessionalProfilePersistenceAdapter adapter;

    @Autowired
    private JdbcClient jdbc;

    private UserId owner;
    private UserId otherOwner;

    @BeforeEach
    void createTheUsers() {
        owner = TestUsers.insert(jdbc);
        otherOwner = TestUsers.insert(jdbc);
    }

    @AfterEach
    void removeWhatTheTestCreated() {
        TestUsers.deleteEverything(jdbc);
    }

    @Override
    public ProfessionalProfileRepository repository() {
        return adapter;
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
