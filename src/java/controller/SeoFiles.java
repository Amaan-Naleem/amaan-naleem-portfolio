package controller;

import java.io.IOException;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

/** robots.txt and sitemap.xml, built with the site's absolute address. */
@WebServlet(name = "SeoFiles", urlPatterns = {"/robots.txt", "/sitemap.xml"})
public class SeoFiles extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
        String base = Api.baseUrl(req);
        String path = req.getServletPath();
        res.setCharacterEncoding("UTF-8");
        res.setHeader("Cache-Control", "public, max-age=86400");

        if ("/robots.txt".equals(path)) {
            res.setContentType("text/plain");
            res.getWriter().write("User-agent: *\n"
                    + "Allow: /\n"
                    + "Disallow: /api/\n"
                    + "Disallow: /AdminSignIn\n"          // admin pages are kept out by their noindex header, which Google must be allowed to read

                    + "Sitemap: " + base + "/sitemap.xml\n");
        } else {
            res.setContentType("application/xml");
            res.getWriter().write("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n"
                    + "<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n"
                    + "  <url><loc>" + base + "/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>\n"
                    + "</urlset>\n");
        }
    }
}