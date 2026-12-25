package controller;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import hibernate.HibernateUtil;
import hibernate.SiteData;
import java.io.IOException;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import org.hibernate.Session;

/**
 * Public: the parts of the admin content the portfolio page is allowed to show.
 * Sends an ETag so browsers re-download only when the content changed (304 otherwise).
 * HomePage also writes the same JSON into index.html, so the first view needs no extra request.
 */
@WebServlet(name = "SiteApi", urlPatterns = {"/api/site"})
public class SiteApi extends HttpServlet {

    private static final String[] PUBLIC_KEYS = {"settings", "projects", "skills", "social", "education", "experience"};

    /** The public JSON and its ETag. json is "{}" when there is no content or the database is unreachable. */
    public static final class Snapshot {
        public final String json;
        public final String etag;

        Snapshot(String json, String etag) {
            this.json = json;
            this.etag = etag;
        }
    }

    /**
     * Reads the public content. When ifNoneMatch equals the current ETag, json is null
     * (nothing to send) so the caller can answer 304 without building the body.
     */
    public static Snapshot load(String ifNoneMatch) {
        JsonObject out = new JsonObject();
        String etag = "\"empty\"";
        Session s = HibernateUtil.getSessionFactory().openSession();
        try {
            SiteData d = (SiteData) s.get(SiteData.class, 1);
            if (d != null && d.getContent() != null) {
                long ts = d.getUpdatedAt() == null ? 0 : d.getUpdatedAt().getTime();
                etag = "\"" + ts + "-" + d.getContent().length() + "\"";
                if (etag.equals(ifNoneMatch)) {
                    return new Snapshot(null, etag);
                }
                JsonObject all = Api.GSON.fromJson(d.getContent(), JsonObject.class);
                for (String k : PUBLIC_KEYS) {
                    JsonElement e = all.get(k);
                    if (e != null) {
                        out.add(k, e);
                    }
                }
                out.add("certificates", certificates(all.get("certificates")));
                // only say whether a CV exists; the file itself is served by /cv
                JsonElement cv = all.get("cv");
                out.addProperty("hasCv", cv != null && cv.isJsonObject() && cv.getAsJsonObject().has("data"));
            }
        } finally {
            s.close();
        }
        return new Snapshot(Api.GSON.toJson(out), etag);
    }

    /** Certificates without the files: those are large, so /certificate?id=... serves them one at a time. */
    private static JsonArray certificates(JsonElement saved) {
        JsonArray list = new JsonArray();
        if (saved == null || !saved.isJsonArray()) {
            return list;
        }
        for (JsonElement e : saved.getAsJsonArray()) {
            if (!e.isJsonObject()) {
                continue;
            }
            JsonObject c = new JsonObject();
            for (String k : new String[]{"id", "title", "issuer", "date", "url"}) {
                if (e.getAsJsonObject().has(k)) {
                    c.add(k, e.getAsJsonObject().get(k));
                }
            }
            JsonElement data = e.getAsJsonObject().get("data");
            String d = data != null && data.isJsonPrimitive() ? data.getAsString() : "";
            c.addProperty("file", d.startsWith("data:application/pdf") ? "pdf" : d.startsWith("data:image/") ? "image" : "");
            c.addProperty("v", Integer.toHexString(d.hashCode()));      // changes with the file, so browsers can cache it
            list.add(c);
        }
        return list;
    }

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
        Snapshot snap;
        try {
            snap = load(req.getHeader("If-None-Match"));
        } catch (Exception e) {
            log("Site load failed", e);
            snap = new Snapshot("{}", "\"empty\"");
        }
        res.setHeader("ETag", snap.etag);
        if (snap.json == null) {
            res.setStatus(HttpServletResponse.SC_NOT_MODIFIED);
            return;
        }
        res.setContentType("application/json");
        res.setCharacterEncoding("UTF-8");
        res.setHeader("Cache-Control", "no-cache");     // cache, but revalidate with the ETag
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.getWriter().write(snap.json);
    }
}
