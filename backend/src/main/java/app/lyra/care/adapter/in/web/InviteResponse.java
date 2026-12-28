package app.lyra.care.adapter.in.web;

import app.lyra.care.application.port.in.CreateInviteUseCase;
import java.time.Instant;

record InviteResponse(String code, Instant expiresAt) {

    static InviteResponse from(CreateInviteUseCase.NewInvite invite) {
        return new InviteResponse(invite.code(), invite.expiresAt());
    }
}
