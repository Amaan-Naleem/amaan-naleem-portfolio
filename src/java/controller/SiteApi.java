package controller;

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
 */
@WebServlet(name = "SiteApi", urlPatterns = {"/api/site"})
public class SiteApi extends HttpServlet {

    private static final String[] PUBLIC_KEYS = {"settings", "projects", "skills", "social", "education", "experience"};

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
        JsonObject out = new JsonObject();
        String etag = "\"empty\"";
        Session s = HibernateUtil.getSessionFactory().openSession();
        try {
            SiteData d = (SiteData) s.get(SiteData.class, 1);
            if (d != null && d.getContent() != null) {
                long ts = d.getUpdatedAt() == null ? 0 : d.getUpdatedAt().getTime();
                etag = "\"" + ts + "-" + d.getContent().length() + "\"";
                if (etag.equals(req.getHeader("If-None-Match"))) {
                    res.setStatus(HttpServletResponse.SC_NOT_MODIFIED);
                    res.setHeader("ETag", etag);
                    return;
                }
                JsonObject all = Api.GSON.fromJson(d.getContent(), JsonObject.class);
                for (String k : PUBLIC_KEYS) {
                    JsonElement e = all.get(k);
                    if (e != null) {
                        out.add(k, e);
                    }
                }
                // only say whether a CV exists; the file itself is served by /cv
                JsonElement cv = all.get("cv");
                out.addProperty("hasCv", cv != null && cv.isJsonObject() && cv.getAsJsonObject().has("data"));
            }
        } catch (Exception e) {
            log("Site load failed", e);
        } finally {
            s.close();
        }
        res.setContentType("application/json");
        res.setCharacterEncoding("UTF-8");
        res.setHeader("Cache-Control", "no-cache");     // cache, but revalidate with the ETag
        res.setHeader("ETag", etag);
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.getWriter().write(Api.GSON.toJson(out));
    }
}