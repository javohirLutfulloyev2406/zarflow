package uz.zarflow.telegram;

/** Unlike the other TelegramGateway methods, broadcast sending needs to tell BLOCKED (403),
 * RATE_LIMITED (429, with the server-given retry_after), and other FAILED errors apart --
 * {@link TelegramGatewayException} deliberately collapses all of those into one type. */
record BroadcastSendResult(Outcome outcome, int retryAfterSeconds) {

    enum Outcome {
        SENT, BLOCKED, RATE_LIMITED, FAILED
    }

    static BroadcastSendResult sent() {
        return new BroadcastSendResult(Outcome.SENT, 0);
    }

    static BroadcastSendResult blocked() {
        return new BroadcastSendResult(Outcome.BLOCKED, 0);
    }

    static BroadcastSendResult rateLimited(int retryAfterSeconds) {
        return new BroadcastSendResult(Outcome.RATE_LIMITED, retryAfterSeconds);
    }

    static BroadcastSendResult failed() {
        return new BroadcastSendResult(Outcome.FAILED, 0);
    }

}
