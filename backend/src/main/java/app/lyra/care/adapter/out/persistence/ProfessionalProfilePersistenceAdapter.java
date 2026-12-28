package app.lyra.care.adapter.out.persistence;

import app.lyra.care.application.port.out.ProfessionalProfileRepository;
import app.lyra.care.domain.ProfessionalProfile;
import app.lyra.shared.domain.UserId;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import java.util.Optional;

@Component
@RequiredArgsConstructor
class ProfessionalProfilePersistenceAdapter implements ProfessionalProfileRepository {

    private final EntityManager entityManager;

    @Override
    @Transactional
    public void save(UserId owner, ProfessionalProfile profile) {
        entityManager.createNativeQuery("""
                        insert into professional_profile (user_id, crn, crn_region)
                        values (:user, :crn, :region)
                        on conflict (user_id) do update set crn = excluded.crn, crn_region = excluded.crn_region
                        """)
                .setParameter("user", owner.value())
                .setParameter("crn", profile.crn())
                .setParameter("region", profile.crnRegion())
                .executeUpdate();
        entityManager.clear();
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<ProfessionalProfile> find(UserId owner) {
        return Optional.ofNullable(entityManager.find(ProfessionalProfileJpaEntity.class, owner.value()))
                .map(entity -> new ProfessionalProfile(entity.getCrn(), entity.getCrnRegion()));
    }

    @Override
    @Transactional
    public void delete(UserId owner) {
        entityManager.createQuery("delete from ProfessionalProfileJpaEntity p where p.userId = :user")
                .setParameter("user", owner.value())
                .executeUpdate();
        entityManager.clear();
    }
}
