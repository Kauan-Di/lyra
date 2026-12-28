package app.lyra.care.adapter.out.persistence;

import app.lyra.TestUsers;
import app.lyra.TestcontainersConfiguration;
import app.lyra.care.application.port.out.CareRepository;
import app.lyra.care.application.port.out.CareRepositoryContract;
import app.lyra.care.domain.CareInvite;
import app.lyra.care.domain.CareLink;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import({TestcontainersConfiguration.class, CarePersistenceAdapter.class})
class CarePersistenceAdapterTest implements CareRepositoryContract {

    @Autowired
    private CarePersistenceAdapter adapter;

    @Autowired
    private JdbcClient jdbc;

    @AfterEach
    void removeWhatTheTestCreated() {
        TestUsers.deleteEverything(jdbc);
    }

    @Override
    public CareRepository repository() {
        return adapter;
    }

    @Override
    public UserId newUser() {
        return TestUsers.insert(jdbc);
    }

    @Test
    void deletingEitherSideRemovesTheLinkAndTheInvites() {
        UserId nutritionist = newUser();
        UserId client = newUser();
        invite(nutritionist, "one");
        adapter.startLink(CareLink.start(nutritionist, client, NOW));

        jdbc.sql("delete from app_user where id = :id").param("id", client.value()).update();
        assertThat(adapter.findLinks(nutritionist)).isEmpty();

        jdbc.sql("delete from app_user where id = :id").param("id", nutritionist.value()).update();
        assertThat(adapter.findInvite(CareInvite.hashOf("one"))).isEmpty();
    }
}
