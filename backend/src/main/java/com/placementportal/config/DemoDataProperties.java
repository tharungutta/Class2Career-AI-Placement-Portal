package com.placementportal.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "app.demo")
public class DemoDataProperties {

    private boolean enabled = false;
    private String studentEmail;
    private String studentPassword;
    private String recruiterEmail;
    private String recruiterPassword;
    private String secondRecruiterEmail;
    private String secondRecruiterPassword;
    private String adminEmail;
    private String adminPassword;

    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }
    public String getStudentEmail() { return studentEmail; }
    public void setStudentEmail(String studentEmail) { this.studentEmail = studentEmail; }
    public String getStudentPassword() { return studentPassword; }
    public void setStudentPassword(String studentPassword) { this.studentPassword = studentPassword; }
    public String getRecruiterEmail() { return recruiterEmail; }
    public void setRecruiterEmail(String recruiterEmail) { this.recruiterEmail = recruiterEmail; }
    public String getRecruiterPassword() { return recruiterPassword; }
    public void setRecruiterPassword(String recruiterPassword) { this.recruiterPassword = recruiterPassword; }
    public String getSecondRecruiterEmail() { return secondRecruiterEmail; }
    public void setSecondRecruiterEmail(String secondRecruiterEmail) { this.secondRecruiterEmail = secondRecruiterEmail; }
    public String getSecondRecruiterPassword() { return secondRecruiterPassword; }
    public void setSecondRecruiterPassword(String secondRecruiterPassword) { this.secondRecruiterPassword = secondRecruiterPassword; }
    public String getAdminEmail() { return adminEmail; }
    public void setAdminEmail(String adminEmail) { this.adminEmail = adminEmail; }
    public String getAdminPassword() { return adminPassword; }
    public void setAdminPassword(String adminPassword) { this.adminPassword = adminPassword; }
}
