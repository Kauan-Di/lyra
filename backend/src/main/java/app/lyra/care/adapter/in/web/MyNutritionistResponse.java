package app.lyra.care.adapter.in.web;

import app.lyra.care.application.port.in.FindNutritionistUseCase;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

record MyNutritionistResponse(NutritionistJson nutritionist) {

    static MyNutritionistResponse from(Optional<FindNutritionistUseCase.MyNutritionist> found) {
        return new MyNutritionistResponse(found.map(NutritionistJson::from).orElse(null));
    }

    record NutritionistJson(UUID linkId, String name, String crn, int crnRegion, Instant since) {

        static NutritionistJson from(FindNutritionistUseCase.MyNutritionist mine) {
            return new NutritionistJson(mine.linkId(), mine.name(), mine.crn(), mine.crnRegion(), mine.since());
        }
    }
}
