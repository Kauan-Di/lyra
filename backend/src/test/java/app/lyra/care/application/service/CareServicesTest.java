package app.lyra.care.application.service;

import app.lyra.care.domain.CareLink;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Optional;
import app.lyra.care.domain.CareInvite;
import app.lyra.care.domain.ClientNotFoundException;
import app.lyra.care.application.port.in.FindNutritionistUseCase;
import app.lyra.care.application.port.in.ListClientsUseCase;
import app.lyra.care.application.port.in.ViewInviteUseCase;
import app.lyra.care.domain.CareInviteNotFoundException;
import app.lyra.care.domain.CareLinkNotFoundException;
import app.lyra.care.domain.ProfessionalProfile;
import app.lyra.identity.application.port.in.GetCurrentUserUseCase;
import app.lyra.identity.domain.AuthProvider;
import app.lyra.identity.domain.User;
import app.lyra.shared.domain.InvalidInputException;
import app.lyra.shared.domain.UserId;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CareServicesTest {

    private final InMemoryCareRepository care = new InMemoryCareRepository();
    private final InMemoryProfessionalProfileRepository profiles = new InMemoryProfessionalProfileRepository();
    private final Map<UserId, User> people = new HashMap<>();
    private final GetCurrentUserUseCase users = people::get;

    private final CreateInviteService createInvite = new CreateInviteService(care, profiles);
    private final OpenInviteFinder openInvites = new OpenInviteFinder(care, profiles);
    private final ViewInviteService viewInvite = new ViewInviteService(openInvites, users);
    private final AcceptInviteService acceptInvite = new AcceptInviteService(care, openInvites);
    private final ListClientsService listClients = new ListClientsService(care, users);
    private final FindNutritionistService findNutritionist = new FindNutritionistService(care, profiles, users);
    private final EndCareLinkService endLink = new EndCareLinkService(care);

    private final UserId nutritionist = person("Paula");
    private final UserId client = person("Marina");

    private UserId person(String name) {
        User user = User.create(AuthProvider.GOOGLE, "sub-" + name, name + "@example.com", name);
        people.put(user.getId(), user);
        return user.getId();
    }

    private String invite() {
        profiles.save(nutritionist, new ProfessionalProfile("123", 3));
        return createInvite.createInvite(nutritionist).code();
    }

    @Test
    void onlyAProfessionalInvites() {
        assertThatThrownBy(() -> createInvite.createInvite(client)).isInstanceOf(InvalidInputException.class);
    }

    @Test
    void theClientSeesWhoInvitesAndBecomesAClientOnAccepting() {
        String code = invite();
        assertThat(viewInvite.viewInvite(client, code))
                .isEqualTo(new ViewInviteUseCase.Nutritionist("Paula", "123", 3));
        assertThat(listClients.listClients(nutritionist)).isEmpty();

        acceptInvite.acceptInvite(client, code);

        assertThat(listClients.listClients(nutritionist)).extracting(ListClientsUseCase.Client::name).containsExactly("Marina");
        assertThat(findNutritionist.findNutritionist(client)).map(FindNutritionistUseCase.MyNutritionist::name).contains("Paula");
        assertThat(new ListCareLinksService(care).listLinks(client)).hasSize(1);
        assertThat(listClients.listClients(client)).isEmpty();
        assertThat(findNutritionist.findNutritionist(nutritionist)).isEmpty();
    }

    @Test
    void anInviteWorksOnceAndNotForWhoMadeIt() {
        String code = invite();
        assertThatThrownBy(() -> viewInvite.viewInvite(nutritionist, code)).isInstanceOf(CareInviteNotFoundException.class);
        assertThatThrownBy(() -> acceptInvite.acceptInvite(nutritionist, code)).isInstanceOf(CareInviteNotFoundException.class);

        acceptInvite.acceptInvite(client, code);

        UserId other = person("Rui");
        assertThatThrownBy(() -> viewInvite.viewInvite(other, code)).isInstanceOf(CareInviteNotFoundException.class);
        assertThatThrownBy(() -> acceptInvite.acceptInvite(other, code)).isInstanceOf(CareInviteNotFoundException.class);
    }

    @Test
    void anUnknownInviteIsNotFound() {
        assertThatThrownBy(() -> viewInvite.viewInvite(client, "nothing")).isInstanceOf(CareInviteNotFoundException.class);
        assertThatThrownBy(() -> acceptInvite.acceptInvite(client, "nothing")).isInstanceOf(CareInviteNotFoundException.class);
    }

    @Test
    void anInviteOfSomeoneWhoIsNoLongerAProfessionalCannotBeAccepted() {
        String code = invite();
        profiles.delete(nutritionist);

        assertThatThrownBy(() -> acceptInvite.acceptInvite(client, code)).isInstanceOf(CareInviteNotFoundException.class);
    }

    @Test
    void onlyTheNutritionistOfAnActiveLinkHasAccessToAClient() {
        CareAccessService access = new CareAccessService(care);
        assertThat(access.activeLinkOfClient(client)).isEmpty();
        acceptInvite.acceptInvite(client, invite());
        UUID link = findNutritionist.findNutritionist(client).orElseThrow().linkId();

        assertThat(access.activeLinkOfClient(client)).contains(link);
        assertThat(access.activeLinkOfClient(nutritionist)).isEmpty();
        assertThat(access.requireLink(nutritionist, client)).isEqualTo(link);
        assertThatThrownBy(() -> access.requireLink(client, nutritionist)).isInstanceOf(ClientNotFoundException.class);
        assertThatThrownBy(() -> access.requireLink(person("Rui"), client)).isInstanceOf(ClientNotFoundException.class);

        endLink.endLink(client, link);

        assertThat(access.activeLinkOfClient(client)).isEmpty();
        assertThatThrownBy(() -> access.requireLink(nutritionist, client)).isInstanceOf(ClientNotFoundException.class);
    }

    @Test
    void theNutritionistFollowsAClientFromTheDayOfTheAcceptance() {
        CareAccessService access = new CareAccessService(care);
        care.startLink(CareLink.start(nutritionist, client, Instant.parse("2026-12-10T02:00:00Z")));

        assertThat(access.followingSince(nutritionist, client)).isEqualTo(LocalDate.of(2026, 12, 9));
        assertThatThrownBy(() -> access.followingSince(client, nutritionist)).isInstanceOf(ClientNotFoundException.class);
        assertThatThrownBy(() -> access.followingSince(person("Rui"), client)).isInstanceOf(ClientNotFoundException.class);
    }

    @Test
    void anInviteTakenByAnotherAcceptanceInTheMeantimeIsNotFound() {
        String code = invite();
        CareInvite used = care.findInvite(CareInvite.hashOf(code)).orElseThrow();
        InMemoryCareRepository slower = new InMemoryCareRepository() {
            @Override
            public Optional<CareInvite> findInvite(String codeHash) {
                return Optional.of(used);
            }
        };

        assertThatThrownBy(() -> new AcceptInviteService(slower, new OpenInviteFinder(slower, profiles)).acceptInvite(client, code))
                .isInstanceOf(CareInviteNotFoundException.class);
    }

    @Test
    void aClientHasOneNutritionistAtATime() {
        acceptInvite.acceptInvite(client, invite());

        assertThatThrownBy(() -> acceptInvite.acceptInvite(client, invite())).isInstanceOf(InvalidInputException.class);
    }

    @Test
    void eitherSideEndsTheLinkAndAStrangerCannot() {
        acceptInvite.acceptInvite(client, invite());
        UUID link = findNutritionist.findNutritionist(client).orElseThrow().linkId();
        UserId stranger = person("Rui");

        assertThatThrownBy(() -> endLink.endLink(stranger, link)).isInstanceOf(CareLinkNotFoundException.class);
        endLink.endLink(client, link);

        assertThat(listClients.listClients(nutritionist)).isEmpty();
    }

    @Test
    void turningTheModeOffEndsTheLinksAndTheInvites() {
        acceptInvite.acceptInvite(client, invite());
        String pending = invite();

        new DeleteProfessionalProfileService(profiles, care).deleteProfile(nutritionist);

        assertThat(findNutritionist.findNutritionist(client)).isEmpty();
        assertThatThrownBy(() -> viewInvite.viewInvite(person("Rui"), pending)).isInstanceOf(CareInviteNotFoundException.class);
    }
}
