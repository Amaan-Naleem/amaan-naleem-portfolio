package controller;

import com.google.gson.JsonObject;
import java.io.IOException;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import javax.servlet.http.HttpSession;

/** Ends the admin session. */
@WebServlet(name = "AdminLogout", urlPatterns = {"/api/admin/logout"})
public class AdminLogout extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse res) throws ServletException, IOException {
        HttpSession s = req.getSession(false);
        if (s != null) {
            s.invalidate();
        }
        JsonObject r = new JsonObject();
        r.addProperty("status", true);
        Api.json(res, r);
    }
}