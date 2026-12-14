package controller;

import com.google.gson.Gson;
import com.google.gson.JsonObject;
import hibernate.ActivityLog;
import java.io.IOException;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;
import org.hibernate.Session;

/** Small shared helpers for the JSON endpoints. */
public final class Api {

    public static final Gson GSON = new Gson();

    /** Admin sessions expire after 2 hours of inactivity. */
    public static final int ADMIN_SESSION_SECONDS = 2 * 60 * 60;

    /** Demo sessions are short. */
    public static final int DEMO_SESSION_SECONDS = 30 * 60;

    /**
     * How many reverse proxies sit in front of the app (Render = 1).
     * The client IP is the entry this many places from the RIGHT of X-Forwarded-For,
     * because entries further left can be written by the client.
     * Set TRUSTED_PROXY_HOPS=0 when the app is reached directly (local GlassFish).
     */
    private static final int PROXY_HOPS = intEnv("TRUSTED_PROXY_HOPS", 1);

    private Api() {}

    public static boolean isAdmin(HttpServletRequest req) {
        HttpSession s = req.getSession(false);
        return s != null && s.getAttribute("user") != null;
    }

    /** True for the read-only demo account (see AdminSignIn). */
    public static boolean isDemo(HttpServletRequest req) {
        HttpSession s = req.getSession(false);
        return s != null && Boolean.TRUE.equals(s.getAttribute("demo"));
    }

    public static boolean demoEnabled() {
        return "true".equalsIgnoreCase(env("DEMO_MODE"));
    }

    /**
     * Sends 401 and returns false when nobody is signed in as admin.
     * Write requests must also carry X-Requested-With (a simple CSRF guard:
     * a cross-site form or image cannot set custom headers).
     * Demo sessions can read but never write.
     */
    public static boolean requireAdmin(HttpServletRequest req, HttpServletResponse res) throws IOException {
        if (!isAdmin(req)) {
            res.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            json(res, "{\"status\":false,\"message\":\"Not signed in\"}");
            return false;
        }
        boolean write = !"GET".equalsIgnoreCase(req.getMethod());
        if (write && !isAjax(req)) {
            res.setStatus(HttpServletResponse.SC_FORBIDDEN);
            json(res, "{\"status\":false,\"message\":\"Forbidden\"}");
            return false;
        }
        if (write && isDemo(req)) {
            res.setStatus(HttpServletResponse.SC_FORBIDDEN);
            json(res, "{\"status\":false,\"demo\":true,\"message\":\"Demo mode is read-only. Changes are not saved.\"}");
            return false;
        }
        return true;
    }

    public static boolean isAjax(HttpServletRequest req) {
        return "XMLHttpRequest".equals(req.getHeader("X-Requested-With"));
    }

    /** Client IP: the entry added by our own proxy, not one the client could have sent. */
    public static String clientIp(HttpServletRequest req) {
        String xff = req.getHeader("X-Forwarded-For");
        if (PROXY_HOPS > 0 && xff != null && !xff.trim().isEmpty()) {
            String[] parts = xff.split(",");
            int i = parts.length - PROXY_HOPS;
            String ip = parts[Math.max(0, i)].trim();
            if (!ip.isEmpty()) {
                return ip;
            }
        }
        return req.getRemoteAddr();
    }

    /** https when the request itself is secure or the proxy says it was. */
    public static boolean isHttps(HttpServletRequest req) {
        return req.isSecure() || "https".equalsIgnoreCase(req.getHeader("X-Forwarded-Proto"));
    }

    /** e.g. https://example.com (no trailing slash). SITE_URL wins when set. */
    public static String baseUrl(HttpServletRequest req) {
        String configured = env("SITE_URL");
        if (configured != null) {
            return configured.replaceAll("/+$", "");
        }
        String host = req.getHeader("X-Forwarded-Host");
        if (host == null || host.isEmpty()) {
            host = req.getHeader("Host");
        }
        if (host == null || !host.matches("^[A-Za-z0-9.:-]+$")) {
            host = req.getServerName();
        }
        return (isHttps(req) ? "https" : "http") + "://" + host + req.getContextPath();
    }

    public static void json(HttpServletResponse res, String body) throws IOException {
        res.setContentType("application/json");
        res.setCharacterEncoding("UTF-8");
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.getWriter().write(body);
    }

    public static void json(HttpServletResponse res, JsonObject o) throws IOException {
        json(res, GSON.toJson(o));
    }

    public static void tooMany(HttpServletResponse res, String message) throws IOException {
        res.setStatus(429);
        JsonObject r = new JsonObject();
        r.addProperty("status", false);
        r.addProperty("message", message);
        json(res, r);
    }

    public static JsonObject readBody(HttpServletRequest req) throws IOException {
        req.setCharacterEncoding("UTF-8");
        try {
            JsonObject o = GSON.fromJson(req.getReader(), JsonObject.class);
            return o == null ? new JsonObject() : o;
        } catch (Exception e) {
            return new JsonObject();
        }
    }

    public static String str(JsonObject o, String key, int max) {
        if (o == null || !o.has(key) || o.get(key).isJsonNull()) {
            return "";
        }
        String v;
        try {
            v = o.get(key).getAsString().trim();
        } catch (Exception e) {
            return "";
        }
        return v.length() > max ? v.substring(0, max) : v;
    }

    /** Adds an activity row using an already open session (caller manages the transaction). */
    public static void log(Session s, String type, String message) {
        s.save(new ActivityLog(type, message));
    }

    /** Environment variable, or -D JVM option (GlassFish), or null when empty. */
    public static String env(String key) {
        String v = System.getenv(key);
        if (v == null || v.isEmpty()) {
            v = System.getProperty(key);
        }
        return v == null || v.trim().isEmpty() ? null : v.trim();
    }

    private static int intEnv(String key, int def) {
        try {
            String v = env(key);
            return v == null ? def : Math.max(0, Integer.parseInt(v));
        } catch (NumberFormatException e) {
            return def;
        }
    }
}
