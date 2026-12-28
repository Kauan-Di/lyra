package app.lyra.care.application.port.out;

import app.lyra.care.domain.CareInvite;
import app.lyra.care.domain.CareLink;
import app.lyra.shared.domain.UserId;
import java.time.Instant;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

public interface CareRepositoryContract {

    Instant NOW = Instant.parse("2026-12-28T12:00:00Z");

    CareRepository repository();

    UserId newUser();

    default CareInvite invite(UserId nutritionist, String code) {
        CareInvite invite = CareInvite.create(code, nutritionist, NOW);
        repository().saveInvite(invite);
        return invite;
    }

    @Test
    default void findsASavedInviteByItsHash() {
        CareInvite invite = invite(newUser(), "one");

        assertThat(repository().findInvite(invite.codeHash())).contains(invite);
        assertThat(repository().findInvite(CareInvite.hashOf("other"))).isEmpty();
    }

    @Test
    default void usesAnInviteOnlyOnce() {
        CareInvite invite = invite(newUser(), "one");

        assertThat(repository().useInvite(invite.codeHash(), NOW)).isTrue();
        assertThat(repository().useInvite(invite.codeHash(), NOW)).isFalse();
    }

    @Test
    default void doesNotUseAnExpiredInvite() {
        CareInvite invite = invite(newUser(), "one");

        assertThat(repository().useInvite(invite.codeHash(), invite.expiresAt())).isFalse();
    }

    @Test
    default void deletesTheInvitesOfOneNutritionistOnly() {
        UserId first = newUser();
        CareInvite gone = invite(first, "one");
        CareInvite kept = invite(newUser(), "two");

        repository().deleteInvites(first);

        assertThat(repository().findInvite(gone.codeHash())).isEmpty();
        assertThat(repository().findInvite(kept.codeHash())).isPresent();
    }

    @Test
    default void showsALinkToBothSidesAndToNobodyElse() {
        UserId nutritionist = newUser();
        UserId client = newUser();
        CareLink link = CareLink.start(nutritionist, client, NOW);

        assertThat(repository().startLink(link)).isTrue();

        assertThat(repository().findLinks(nutritionist)).containsExactly(link);
        assertThat(repository().findLinks(client)).containsExactly(link);
        assertThat(repository().findLinks(newUser())).isEmpty();
    }

    @Test
    default void refusesASecondActiveLinkOfAClient() {
        UserId client = newUser();
        repository().startLink(CareLink.start(newUser(), client, NOW));

        assertThat(repository().startLink(CareLink.start(newUser(), client, NOW))).isFalse();
        assertThat(repository().findLinks(client)).hasSize(1);
    }

    @Test
    default void letsOnlyTheTwoSidesEndALinkAndOnlyOnce() {
        UserId client = newUser();
        CareLink link = CareLink.start(newUser(), client, NOW);
        repository().startLink(link);

        assertThat(repository().endLink(link.id(), newUser(), NOW)).isFalse();
        assertThat(repository().endLink(link.id(), client, NOW)).isTrue();
        assertThat(repository().endLink(link.id(), client, NOW)).isFalse();

        assertThat(repository().findLinks(client)).singleElement().satisfies(found -> assertThat(found.isActive()).isFalse());
        assertThat(repository().startLink(CareLink.start(newUser(), client, NOW))).isTrue();
    }

    @Test
    default void holdsOnlyTheActiveLinkOfThatNutritionistAndClient() {
        UserId nutritionist = newUser();
        UserId client = newUser();
        CareLink link = CareLink.start(nutritionist, client, NOW);
        repository().startLink(link);

        assertThat(repository().holdActiveLink(nutritionist, client)).contains(link.id());
        assertThat(repository().holdActiveLink(client, nutritionist)).isEmpty();
        assertThat(repository().holdActiveLink(newUser(), client)).isEmpty();
        repository().endLink(link.id(), client, NOW);
        assertThat(repository().holdActiveLink(nutritionist, client)).isEmpty();
    }

    @Test
    default void endsEveryActiveLinkOfANutritionist() {
        UserId nutritionist = newUser();
        UserId client = newUser();
        repository().startLink(CareLink.start(nutritionist, client, NOW));
        repository().startLink(CareLink.start(nutritionist, newUser(), NOW));

        repository().endLinksOfNutritionist(nutritionist, NOW);

        assertThat(repository().findLinks(nutritionist)).hasSize(2).noneMatch(CareLink::isActive);
    }
}
