package app.lyra.care.adapter.in.web;

import app.lyra.care.application.port.in.ViewInviteUseCase;

record InviteNutritionistResponse(String name, String crn, int crnRegion) {

    static InviteNutritionistResponse from(ViewInviteUseCase.Nutritionist nutritionist) {
        return new InviteNutritionistResponse(nutritionist.name(), nutritionist.crn(), nutritionist.crnRegion());
    }
}
