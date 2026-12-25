package controller;

import java.io.IOException;
import javax.servlet.Filter;
import javax.servlet.FilterChain;
import javax.servlet.FilterConfig;
import javax.servlet.ServletException;
import javax.servlet.ServletRequest;
import javax.servlet.ServletResponse;
import javax.servlet.annotation.WebFilter;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

/** Adds security headers to every response. */
@WebFilter(filterName = "SecurityHeaders", urlPatterns = {"/*"})
public class SecurityHeaders implements Filter {

    /**
     * Scripts only from this site (no inline JS anywhere in the project).
     * 'unsafe-inline' for styles is needed for the style="" attributes the pages set.
     */
    private static final String CSP = String.join("; ",
            "default-src 'self'",
            "script-src 'self'",
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
            "font-src 'self' https://fonts.gstatic.com",
            "img-src 'self' data: blob: https:",
            "connect-src 'self'",
            "object-src 'none'",
            "base-uri 'self'",
            "form-action 'self'",
            "frame-ancestors 'none'");

    @Override
    public void init(FilterConfig filterConfig) {}

    @Override
    public void doFilter(ServletRequest req, ServletResponse res, FilterChain chain) throws IOException, ServletException {
        HttpServletRequest q = (HttpServletRequest) req;
        HttpServletResponse r = (HttpServletResponse) res;
        String path = q.getRequestURI().substring(q.getContextPath().length());

        r.setHeader("X-Frame-Options", "DENY");
        r.setHeader("X-Content-Type-Options", "nosniff");
        r.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
        r.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), interest-cohort=()");
        r.setHeader("Cross-Origin-Opener-Policy", "same-origin");
        if (!path.startsWith("/cv") && !path.equals("/certificate")) {              // the browser's PDF viewer does not like a strict CSP
            r.setHeader("Content-Security-Policy", CSP);
        }
        if (Api.isHttps(q)) {
            r.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
        }
        if (path.startsWith("/Admin-")) {           // admin pages: never cached, never indexed
            r.setHeader("Cache-Control", "no-store");
            r.setHeader("X-Robots-Tag", "noindex, nofollow");
        }
        chain.doFilter(req, res);
    }

    @Override
    public void destroy() {}
}
