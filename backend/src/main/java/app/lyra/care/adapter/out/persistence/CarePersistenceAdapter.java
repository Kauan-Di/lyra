package app.lyra.care.adapter.out.persistence;

import app.lyra.care.application.port.out.CareRepository;
import app.lyra.care.domain.CareInvite;
import app.lyra.care.domain.CareLink;
import app.lyra.shared.domain.UserId;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
class CarePersistenceAdapter implements CareRepository {

    private final JdbcClient jdbc;

    @Override
    public void saveInvite(CareInvite invite) {
        jdbc.sql("insert into care_invite (code_hash, nutritionist_id, expires_at) values (:hash, :nutritionist, :expires)")
                .param("hash", invite.codeHash())
                .param("nutritionist", invite.nutritionistId().value())
                .param("expires", Timestamp.from(invite.expiresAt()))
                .update();
    }

    @Override
    public Optional<CareInvite> findInvite(String codeHash) {
        return jdbc.sql("select code_hash, nutritionist_id, expires_at, used_at from care_invite where code_hash = :hash")
                .param("hash", codeHash)
                .query((row, number) -> new CareInvite(row.getString("code_hash"), userOf(row, "nutritionist_id"),
                        instantOf(row, "expires_at"), instantOf(row, "used_at")))
                .optional();
    }

    @Override
    public boolean useInvite(String codeHash, Instant now) {
        return jdbc.sql("update care_invite set used_at = :now where code_hash = :hash and used_at is null and expires_at > :now")
                .param("now", Timestamp.from(now))
                .param("hash", codeHash)
                .update() == 1;
    }

    @Override
    public void deleteInvites(UserId nutritionistId) {
        jdbc.sql("delete from care_invite where nutritionist_id = :nutritionist")
                .param("nutritionist", nutritionistId.value())
                .update();
    }

    @Override
    public boolean startLink(CareLink link) {
        return jdbc.sql("""
                        insert into care_link (id, nutritionist_id, client_id, accepted_at)
                        values (:id, :nutritionist, :client, :accepted)
                        on conflict (client_id) where ended_at is null do nothing
                        """)
                .param("id", link.id())
                .param("nutritionist", link.nutritionistId().value())
                .param("client", link.clientId().value())
                .param("accepted", Timestamp.from(link.acceptedAt()))
                .update() == 1;
    }

    @Override
    public List<CareLink> findLinks(UserId user) {
        return jdbc.sql("""
                        select id, nutritionist_id, client_id, accepted_at, ended_at from care_link
                        where nutritionist_id = :user or client_id = :user
                        order by accepted_at, id
                        """)
                .param("user", user.value())
                .query((row, number) -> new CareLink(row.getObject("id", UUID.class), userOf(row, "nutritionist_id"),
                        userOf(row, "client_id"), instantOf(row, "accepted_at"), instantOf(row, "ended_at")))
                .list();
    }

    @Override
    public Optional<UUID> holdActiveLink(UserId nutritionistId, UserId clientId) {
        return jdbc.sql("""
                        select id from care_link
                        where nutritionist_id = :nutritionist and client_id = :client and ended_at is null
                        for share
                        """)
                .param("nutritionist", nutritionistId.value())
                .param("client", clientId.value())
                .query(UUID.class)
                .optional();
    }

    @Override
    public boolean endLink(UUID linkId, UserId user, Instant now) {
        return jdbc.sql("""
                        update care_link set ended_at = :now
                        where id = :id and ended_at is null and (nutritionist_id = :user or client_id = :user)
                        """)
                .param("now", Timestamp.from(now))
                .param("id", linkId)
                .param("user", user.value())
                .update() == 1;
    }

    @Override
    public void endLinksOfNutritionist(UserId nutritionistId, Instant now) {
        jdbc.sql("update care_link set ended_at = :now where nutritionist_id = :nutritionist and ended_at is null")
                .param("now", Timestamp.from(now))
                .param("nutritionist", nutritionistId.value())
                .update();
    }

    private static UserId userOf(ResultSet row, String column) throws SQLException {
        return new UserId(row.getObject(column, UUID.class));
    }

    private static Instant instantOf(ResultSet row, String column) throws SQLException {
        Timestamp value = row.getTimestamp(column);
        return value == null ? null : value.toInstant();
    }
}
