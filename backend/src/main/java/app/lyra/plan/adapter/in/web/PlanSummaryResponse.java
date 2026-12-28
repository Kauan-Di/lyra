package app.lyra.plan.adapter.in.web;

import java.util.Optional;
import app.lyra.plan.domain.DietPlan;

import java.util.UUID;

record PlanSummaryResponse(UUID id, String name, boolean active, boolean managed) {

    static PlanSummaryResponse from(DietPlan plan, Optional<UUID> activeLink) {
        return new PlanSummaryResponse(plan.getId(), plan.getName(), plan.isActive(), plan.isManagedThrough(activeLink));
    }
}
