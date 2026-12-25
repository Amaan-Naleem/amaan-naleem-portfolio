package controller;

import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import hibernate.HibernateUtil;
import hibernate.SiteData;
import java.io.IOException;
import java.util.Arrays;
import java.util.Base64;
import java.util.List;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import org.hibernate.Session;

/** Public: one certificate file uploaded in the admin panel (Admin → Certificates), as /certificate?id=... */
@WebServlet(name = "Certificate", urlPatterns = {"/certificate"})
public class Certificate extends HttpServlet {

    private static final List<String> TYPES = Arrays.asList("image/jpeg", "image/png", "image/webp", "application/pdf");

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
        String dataUrl = find(req.getParameter("id"));
        int comma = dataUrl == null ? -1 : dataUrl.indexOf(',');
        String mime = comma > 5 ? dataUrl.substring(5, comma).split(";")[0] : "";     // data:image/jpeg;base64,...
        if (!TYPES.contains(mime)) {
            res.sendError(HttpServletResponse.SC_NOT_FOUND);
            return;
        }
        byte[] bytes = Base64.getMimeDecoder().decode(dataUrl.substring(comma + 1));
        res.setContentType(mime);
        res.setHeader("Content-Disposition", "inline");
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("X-Robots-Tag", "noindex");                 // keep the scans themselves out of image search
        res.setHeader("Cache-Control", "public, max-age=3600");
        res.setContentLength(bytes.length);
        res.getOutputStream().write(bytes);
    }

    private String find(String id) {
        if (id == null || id.isEmpty()) {
            return null;
        }
        Session s = HibernateUtil.getSessionFactory().openSession();
        try {
            SiteData d = (SiteData) s.get(SiteData.class, 1);
            if (d == null || d.getContent() == null) {
                return null;
            }
            JsonElement list = Api.GSON.fromJson(d.getContent(), JsonObject.class).get("certificates");
            if (list != null && list.isJsonArray()) {
                for (JsonElement e : list.getAsJsonArray()) {
                    JsonObject c = e.getAsJsonObject();
                    if (c.has("id") && id.equals(c.get("id").getAsString()) && c.has("data")) {
                        return c.get("data").getAsString();
                    }
                }
            }
        } catch (Exception e) {
            log("Certificate load failed", e);
        } finally {
            s.close();
        }
        return null;
    }
}
