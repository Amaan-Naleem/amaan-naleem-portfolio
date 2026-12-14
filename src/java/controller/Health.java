package controller;

import com.google.gson.JsonObject;
import hibernate.HibernateUtil;
import java.io.IOException;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import org.hibernate.Session;

/** Public uptime check. Details of any failure go to the server log only. */
@WebServlet(name = "Health", urlPatterns = {"/api/health"})
public class Health extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
        JsonObject r = new JsonObject();
        try {
            Session s = HibernateUtil.getSessionFactory().openSession();
            try {
                s.createSQLQuery("select 1").uniqueResult();
                r.addProperty("status", true);
                r.addProperty("message", "OK");
            } finally {
                s.close();
            }
        } catch (Throwable t) {
            log("Health check failed", t);
            res.setStatus(HttpServletResponse.SC_SERVICE_UNAVAILABLE);
            r.addProperty("status", false);
            r.addProperty("message", "Database unavailable");
        }
        Api.json(res, r);
    }
}