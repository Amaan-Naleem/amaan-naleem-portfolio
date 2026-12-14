package model;

import java.util.Iterator;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Simple in-memory fixed-window rate limiter, keyed by e.g. "contact:" + ip. */
public final class RateLimiter {

    private static final Map<String, long[]> HITS = new ConcurrentHashMap<>();   // key -> {windowStart, count}
    private static volatile long lastSweep = System.currentTimeMillis();

    private RateLimiter() {}

    /** @return true if the call is allowed; false when the key has used up its limit for this window. */
    public static boolean allow(String key, int limit, long windowMs) {
        long now = System.currentTimeMillis();
        sweep(now);
        long[] slot = HITS.compute(key, (k, v) -> {
            if (v == null || now - v[0] > windowMs) {
                return new long[]{now, 1};
            }
            v[1]++;
            return v;
        });
        return slot[1] <= limit;
    }

    public static void reset(String key) {
        HITS.remove(key);
    }

    /** Drop old entries every few minutes so the map cannot grow forever. */
    private static void sweep(long now) {
        if (now - lastSweep < 300_000L) {
            return;
        }
        lastSweep = now;
        Iterator<Map.Entry<String, long[]>> it = HITS.entrySet().iterator();
        while (it.hasNext()) {
            if (now - it.next().getValue()[0] > 3_600_000L) {
                it.remove();
            }
        }
    }
}