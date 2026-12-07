package com.thworld.auth_service.security;

import com.thworld.auth_service.enumerate.DeviceType;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.test.util.ReflectionTestUtils;
import ua_parser.Parser;

import static org.junit.jupiter.api.Assertions.*;

class DeviceContextParserTest {

    private DeviceContextParser parser;

    @BeforeEach
    void setUp() {
        parser = new DeviceContextParser(new Parser());
    }

    @Test
    void parse_ChromeDesktopWithClientHints_IgnoresSpoofedForwardedForWhenUntrusted() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteAddr("192.168.1.50");
        request.addHeader("X-Device-ID", "11111111-2222-3333-4444-555555555555");
        request.addHeader("User-Agent", "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36");
        request.addHeader("Sec-CH-UA", "\"Chromium\";v=\"124\", \"Google Chrome\";v=\"124\", \"Not-A.Brand\";v=\"99\"");
        request.addHeader("Sec-CH-UA-Platform", "\"Linux\"");
        request.addHeader("Sec-CH-UA-Mobile", "?0");
        request.addHeader("X-Forwarded-For", "203.0.113.10, 10.0.0.1");

        DeviceContext context = parser.parse(request);

        assertEquals("11111111-2222-3333-4444-555555555555", context.getDeviceId());
        assertEquals("Google Chrome", context.getBrowser());
        assertEquals("Linux", context.getOs());
        assertEquals(DeviceType.DESKTOP, context.getDeviceType());
        assertEquals("Google Chrome on Linux", context.getDeviceName());
        assertEquals("192.168.1.50", context.getIpAddress());
    }

    @Test
    void parse_WhenTrustForwardedHeadersEnabled_UsesRightmostProxyAppendedIp() {
        ReflectionTestUtils.setField(parser, "trustForwardedHeaders", true);
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteAddr("172.18.0.2");
        request.addHeader("X-Forwarded-For", "1.2.3.4, 203.0.113.10");

        DeviceContext context = parser.parse(request);

        assertEquals("203.0.113.10", context.getIpAddress());
    }

    @Test
    void parse_MicrosoftEdgeClientHints_ReturnsEdgeInsteadOfChrome() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("X-Device-ID", "edge-device-uuid");
        request.addHeader("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 Edg/124.0.0.0");
        request.addHeader("Sec-CH-UA", "\"Chromium\";v=\"124\", \"Microsoft Edge\";v=\"124\", \"Not-A.Brand\";v=\"99\"");
        request.addHeader("Sec-CH-UA-Platform", "\"Windows\"");
        request.addHeader("Sec-CH-UA-Mobile", "?0");

        DeviceContext context = parser.parse(request);

        assertEquals("Microsoft Edge", context.getBrowser());
        assertEquals("Windows", context.getOs());
        assertEquals(DeviceType.DESKTOP, context.getDeviceType());
        assertEquals("Microsoft Edge on Windows", context.getDeviceName());
    }

    @Test
    void parse_FirefoxWithoutClientHints_FallsBackToUaParserAndFingerprintWhenMissingDeviceId() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("User-Agent", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:125.0) Gecko/20100101 Firefox/125.0");
        request.addHeader("Accept-Language", "vi-VN,vi;q=0.9");
        request.setRemoteAddr("192.168.1.25");

        DeviceContext context1 = parser.parse(request);

        // Đổi IP không được làm thay đổi fingerprint / fallback deviceId
        request.setRemoteAddr("10.20.30.40");
        DeviceContext context2 = parser.parse(request);

        assertEquals("Firefox", context1.getBrowser());
        assertEquals("Mac OS X", context1.getOs());
        assertEquals(DeviceType.DESKTOP, context1.getDeviceType());
        assertNotNull(context1.getDeviceId());
        assertEquals(context1.getFingerprint(), context1.getDeviceId());
        assertEquals(context1.getFingerprint(), context2.getFingerprint());
    }
}
