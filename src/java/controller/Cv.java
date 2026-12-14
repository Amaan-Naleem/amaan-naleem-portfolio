package controller;

import com.google.gson.JsonObject;
import hibernate.HibernateUtil;
import hibernate.SiteData;
import java.io.IOException;
import java.util.Base64;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import org.hibernate.Session;

/** Public: downloads the CV uploaded in the admin panel (Admin → CV). */
@WebServlet(name = "Cv", urlPatterns = {"/cv"})
public class Cv extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
        String dataUrl = null, name = "Amaan-Naleem-CV.pdf";
        Session s = HibernateUtil.getSessionFactory().openSession();
        try {
            SiteData d = (SiteData) s.get(SiteData.class, 1);
            if (d != null && d.getContent() != null) {
                JsonObject all = Api.GSON.fromJson(d.getContent(), JsonObject.class);
                if (all.has("cv") && all.get("cv").isJsonObject()) {
                    JsonObject cv = all.getAsJsonObject("cv");
                    if (cv.has("data")) {
                        dataUrl = cv.get("data").getAsString();
                    }
                    if (cv.has("name")) {
                        name = cv.get("name").getAsString().replaceAll("[^A-Za-z0-9._ -]", "");
                    }
                }
            }
        } catch (Exception e) {
            log("CV load failed", e);
        } finally {
            s.close();
        }

        int comma = dataUrl == null ? -1 : dataUrl.indexOf(',');
        if (comma < 0) {
            res.sendError(HttpServletResponse.SC_NOT_FOUND, "No CV uploaded yet");
            return;
        }
        String meta = dataUrl.substring(0, comma);                 // data:application/pdf;base64
        String mime = meta.startsWith("data:") ? meta.substring(5).split(";")[0] : "application/pdf";
        byte[] bytes = Base64.getMimeDecoder().decode(dataUrl.substring(comma + 1));

        boolean pdf = "application/pdf".equals(mime);
        // only PDFs open in the browser; anything else downloads as a plain file
        res.setContentType(pdf ? "application/pdf" : "application/octet-stream");
        res.setHeader("Content-Disposition", (pdf ? "inline" : "attachment")
                + "; filename=\"" + (name.isEmpty() ? "CV.pdf" : name) + "\"");
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setContentLength(bytes.length);
        res.getOutputStream().write(bytes);
    }
}