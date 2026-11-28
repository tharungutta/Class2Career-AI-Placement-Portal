package com.placementportal.controller;

import com.placementportal.exception.ResourceNotFoundException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.RequestMapping;

@Controller
public class SpaFallbackController {

    @RequestMapping(value = {
        "/{path:[^\\.]*}",
        "/{path:^(?!api$).*}/{subpath:[^\\.]*}",
        "/{path:^(?!api$).*}/{subpath:[^\\.]*}/{leaf:[^\\.]*}"
    })
    public String forwardSpa(HttpServletRequest request) {
        String uri = request.getRequestURI();
        if (uri != null && uri.startsWith("/api")) {
            throw new ResourceNotFoundException("API endpoint not found: " + uri);
        }
        return "forward:/index.html";
    }
}
