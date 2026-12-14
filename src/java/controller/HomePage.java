package controller;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

/**
 * Serves index.html with:
 *  - %BASE_URL% replaced by the site's absolute address, so og:image / og:url / canonical are absolute
 *    (LinkedIn and WhatsApp previews ignore relative URLs). Set SITE_URL to pin the address, e.g. https://amaan.dev
 *  - %SITE_DATA% replaced by the current public content (same JSON as /api/site), so the projects, bio
 *    and skills render immediately for visitors and search engines instead of waiting for a second request.
 */
@WebServlet(name = "HomePage", urlPatterns = {"", "/index.html"})
public class HomePage extends HttpServlet {

    private volatile String template;

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
        String html = load();
        if (html == null) {
            res.sendError(HttpServletResponse.SC_NOT_FOUND);
            return;
        }
        byte[] out = html
                .replace("%BASE_URL%", Api.baseUrl(req))
                .replace("%SITE_DATA%", siteData())
                .getBytes(StandardCharsets.UTF_8);
        res.setContentType("text/html");
        res.setCharacterEncoding("UTF-8");
        res.setHeader("Cache-Control", "no-cache");
        res.setContentLength(out.length);
        res.getOutputStream().write(out);
    }

    /** Public content as JSON that is safe inside a script element; "{}" if the database is unavailable. */
    private String siteData() {
        String json;
        try {
            json = SiteApi.load(null).json;
        } catch (Exception e) {
            log("Inline site data failed; the page will fetch /api/site instead", e);
            json = "{}";
        }
        if (json == null) {
            json = "{}";
        }
        // never let the content close the script element or break the parser
        return json.replace("<", "\\u003c")
                .replace(">", "\\u003e")
                .replace("&", "\\u0026")
                .replace(" ", "\\u2028")
                .replace(" ", "\\u2029");
    }

    private String load() throws IOException {
        String t = template;
        if (t != null) {
            return t;
        }
        try (InputStream in = getServletContext().getResourceAsStream("/index.html")) {
            if (in == null) {
                return null;
            }
            ByteArrayOutputStream buf = new ByteArrayOutputStream();
            byte[] b = new byte[8192];
            int n;
            while ((n = in.read(b)) > 0) {
                buf.write(b, 0, n);
            }
            t = new String(buf.toByteArray(), StandardCharsets.UTF_8);
        }
        template = t;
        return t;
    }
}
