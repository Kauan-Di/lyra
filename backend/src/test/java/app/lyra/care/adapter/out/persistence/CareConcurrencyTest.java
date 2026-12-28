package app.lyra.care.adapter.out.persistence;

import java.util.UUID;
import app.lyra.care.application.port.in.EndCareLinkUseCase;
import app.lyra.care.application.port.in.CareAccessUseCase;
import app.lyra.TestUsers;
import app.lyra.TestcontainersConfiguration;
import app.lyra.care.application.port.in.AcceptInviteUseCase;
import app.lyra.care.application.port.in.CreateInviteUseCase;
import app.lyra.care.application.port.in.DeleteProfessionalProfileUseCase;
import app.lyra.care.application.port.in.SaveProfessionalProfileUseCase;
import app.lyra.shared.domain.UserId;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.support.TransactionTemplate;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
class CareConcurrencyTest {

    @Autowired
    private AcceptInviteUseCase acceptInvite;

    @Autowired
    private CreateInviteUseCase createInvite;

    @Autowired
    private SaveProfessionalProfileUseCase saveProfile;

    @Autowired
    private DeleteProfessionalProfileUseCase deleteProfile;

    @Autowired
    private TransactionTemplate transaction;

    @Autowired
    private CareAccessUseCase careAccess;

    @Autowired
    private EndCareLinkUseCase endLink;

    @Autowired
    private JdbcClient jdbc;

    @AfterEach
    void removeWhatTheTestCreated() {
        TestUsers.deleteEverything(jdbc);
    }

    @Test
    void turningTheModeOffAlsoEndsALinkBeingAcceptedAtThatMoment() throws Exception {
        UserId nutritionist = TestUsers.insert(jdbc);
        UserId client = TestUsers.insert(jdbc);
        saveProfile.saveProfile(nutritionist, "123", 3);
        String code = createInvite.createInvite(nutritionist).code();
        Thread turningOff = new Thread(() -> deleteProfile.deleteProfile(nutritionist));

        transaction.executeWithoutResult(status -> {
            acceptInvite.acceptInvite(client, code);
            turningOff.start();
            waitForALock();
        });
        turningOff.join();

        assertThat(jdbc.sql("select count(*) from care_link where ended_at is null").query(Integer.class).single()).isZero();
    }

    @Test
    void aLinkCannotEndWhileAWriteThatUsesItIsStillRunning() throws Exception {
        UserId nutritionist = TestUsers.insert(jdbc);
        UserId client = TestUsers.insert(jdbc);
        saveProfile.saveProfile(nutritionist, "123", 3);
        acceptInvite.acceptInvite(client, createInvite.createInvite(nutritionist).code());
        UUID link = careAccess.activeLinkOfClient(client).orElseThrow();
        Thread ending = new Thread(() -> endLink.endLink(client, link));

        transaction.executeWithoutResult(status -> {
            careAccess.requireLink(nutritionist, client);
            ending.start();
            waitForALock();
            assertThat(ending.isAlive()).isTrue();
        });
        ending.join();

        assertThat(careAccess.activeLinkOfClient(client)).isEmpty();
    }

    private void waitForALock() {
        Thread waiting = new Thread(() -> {
            while (!Thread.currentThread().isInterrupted() && jdbc.sql("select count(*) from pg_stat_activity where wait_event_type = 'Lock'").query(Integer.class).single() == 0) {
                Thread.onSpinWait();
            }
        });
        waiting.start();
        try {
            waiting.join(3_000);
            waiting.interrupt();
        } catch (InterruptedException exception) {
            throw new IllegalStateException(exception);
        }
    }
}
