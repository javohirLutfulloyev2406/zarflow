package uz.zarflow.telegram;

import net.javacrumbs.shedlock.spring.annotation.SchedulerLock;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import uz.zarflow.shared.common.AdminAlertRequested;

@Component
class BroadcastScheduler {

    private static final Logger log = LoggerFactory.getLogger(BroadcastScheduler.class);

    private final BroadcastService broadcastService;
    private final ApplicationEventPublisher eventPublisher;

    BroadcastScheduler(BroadcastService broadcastService, ApplicationEventPublisher eventPublisher) {
        this.broadcastService = broadcastService;
        this.eventPublisher = eventPublisher;
    }

    @Scheduled(fixedDelay = 30_000, initialDelay = 5_000)
    @SchedulerLock(name = "broadcastScheduler", lockAtMostFor = "PT30M", lockAtLeastFor = "PT5S")
    void tick() {
        try {
            broadcastService.tick();
        } catch (Exception ex) {
            log.error("Broadcast job failed", ex);
            eventPublisher.publishEvent(new AdminAlertRequested("job:broadcast", ex));
        }
    }

}
