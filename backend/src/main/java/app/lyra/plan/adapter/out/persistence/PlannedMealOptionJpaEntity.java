package app.lyra.plan.adapter.out.persistence;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

@Entity
@Table(name = "planned_meal_option")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class PlannedMealOptionJpaEntity {

    @Id
    private UUID id;
    private int optionOrder;
    private String name;
}
