package uz.zarflow.telegram;

import java.time.LocalDateTime;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

@ConfigurationProperties(prefix = "broadcast")
record BroadcastProperties(
        @DefaultValue("false") boolean enabled,
        @DefaultValue("2026-11-30T07:07") LocalDateTime teaserAt,
        @DefaultValue("2026-11-30T09:09") LocalDateTime announceAt,
        /** Blank/absent disables the /broadcast_test and /broadcast_status owner commands. */
        String ownerTelegramId) {

    Long ownerTelegramIdOrNull() {
        if (ownerTelegramId == null || ownerTelegramId.isBlank()) {
            return null;
        }
        try {
            return Long.valueOf(ownerTelegramId.trim());
        } catch (NumberFormatException ex) {
            return null;
        }
    }

}
