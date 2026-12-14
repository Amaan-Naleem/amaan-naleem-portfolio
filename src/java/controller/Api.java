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

    private Api() {}

    public static boolean isAdmin(HttpServletRequest req) {
        HttpSession s = req.getSession(false);
        return s != null && s.getAttribute("user") != null;
    }

    /**
     * Sends 401 and returns false when nobody is signed in as admin.
     * Write requests must also carry X-Requested-With (a simple CSRF guard:
     * a cross-site form or image cannot set custom headers).
     */
    public static boolean requireAdmin(HttpServletRequest req, HttpServletResponse res) throws IOException {
        if (!isAdmin(req)) {
            res.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            json(res, "{\"status\":false,\"message\":\"Not signed in\"}");
            return false;
        }
        if (!"GET".equalsIgnoreCase(req.getMethod()) && !isAjax(req)) {
            res.setStatus(HttpServletResponse.SC_FORBIDDEN);
            json(res, "{\"status\":false,\"message\":\"Forbidden\"}");
            return false;
        }
        return true;
    }

    public static boolean isAjax(HttpServletRequest req) {
        return "XMLHttpRequest".equals(req.getHeader("X-Requested-With"));
    }

    /** Client IP, honouring the first X-Forwarded-For hop when behind a proxy (Railway). */
    public static String clientIp(HttpServletRequest req) {
        String xff = req.getHeader("X-Forwarded-For");
        if (xff != null && !xff.isEmpty()) {
            return xff.split(",")[0].trim();
        }
        return req.getRemoteAddr();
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
}