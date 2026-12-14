package model;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class RateLimiterTest {

    @Test
    void allowsUpToTheLimitThenBlocks() {
        String key = "test:" + System.nanoTime();
        for (int i = 0; i < 3; i++) {
            assertTrue(RateLimiter.allow(key, 3, 60_000L), "call " + (i + 1) + " should pass");
        }
        assertFalse(RateLimiter.allow(key, 3, 60_000L));
    }

    @Test
    void resetClearsTheCount() {
        String key = "test:" + System.nanoTime();
        assertTrue(RateLimiter.allow(key, 1, 60_000L));
        assertFalse(RateLimiter.allow(key, 1, 60_000L));
        RateLimiter.reset(key);
        assertTrue(RateLimiter.allow(key, 1, 60_000L));
    }

    @Test
    void keysAreIndependent() {
        String a = "test:a:" + System.nanoTime();
        String b = "test:b:" + System.nanoTime();
        assertTrue(RateLimiter.allow(a, 1, 60_000L));
        assertFalse(RateLimiter.allow(a, 1, 60_000L));
        assertTrue(RateLimiter.allow(b, 1, 60_000L));
    }

    @Test
    void windowExpires() throws InterruptedException {
        String key = "test:" + System.nanoTime();
        assertTrue(RateLimiter.allow(key, 1, 50L));
        assertFalse(RateLimiter.allow(key, 1, 50L));
        Thread.sleep(80);
        assertTrue(RateLimiter.allow(key, 1, 50L));
    }
}
