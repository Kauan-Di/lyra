package app.lyra.care.adapter.out.persistence;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.util.UUID;

@Entity
@Table(name = "professional_profile")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class ProfessionalProfileJpaEntity {

    @Id
    private UUID userId;
    private String crn;
    @JdbcTypeCode(SqlTypes.SMALLINT)
    private int crnRegion;
}
