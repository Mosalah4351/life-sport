package lifesport

import com.kms.katalon.core.model.FailureHandling
import com.kms.katalon.core.testobject.ConditionType
import com.kms.katalon.core.testobject.TestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI

import groovy.json.JsonOutput
import groovy.json.JsonSlurper

import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse
import java.time.Duration

/**
 * Shared Katalon helper layer for the CS442 LifeSport project.
 * All test cases use WebUI keywords through these helpers so locators and waits stay consistent.
 */
class KBase {

    static String BASE_URL = (System.getenv('LIFESPORT_BASE_URL') ?: 'http://127.0.0.1:5173').replaceAll('/+$', '')
    static String API_URL = (System.getenv('LIFESPORT_API_URL') ?: 'http://127.0.0.1:3001/api').replaceAll('/+$', '')
    static String EVIDENCE_DIR = System.getenv('LIFESPORT_EVIDENCE_DIR') ?: 'C:/Users/mosal/AppData/Local/Temp/codo/katalon-evidence'
    static final int WAIT_SEC = 15

    // HTTP/1.1 direct to the API: Vite's dev proxy stalls on the JDK client's h2c upgrade headers.
    static HttpClient http = HttpClient.newBuilder().version(HttpClient.Version.HTTP_1_1).connectTimeout(Duration.ofSeconds(10)).build()
    static Map AUTH_CACHE = [:]
    static int phoneSeq = 0
    static int runSeq = 0

    // ---------------------------------------------------------------------
    // Locators and assertions
    // ---------------------------------------------------------------------
    static TestObject css(String selector) {
        TestObject to = new TestObject()
        to.addProperty('css', ConditionType.EQUALS, selector)
        return to
    }

    static TestObject xp(String xpath) {
        TestObject to = new TestObject()
        to.addProperty('xpath', ConditionType.EQUALS, xpath)
        return to
    }

    static void verify(boolean condition, String message) {
        if (!condition) throw new AssertionError(message)
    }

    static void verifyEqual(Object actual, Object expected, String message = '') {
        if (actual != expected) throw new AssertionError((message ? message + ' - ' : '') + "expected [${expected}] but was [${actual}]")
    }

    static void verifyContains(String actual, String expectedPart, String message = '') {
        String a = actual == null ? '' : actual
        if (!a.contains(expectedPart)) throw new AssertionError((message ? message + ' - ' : '') + "expected to contain '${expectedPart}' but was '${a}'")
    }

    static void verifyNotContains(String actual, String unexpectedPart, String message = '') {
        String a = actual == null ? '' : actual
        if (a.contains(unexpectedPart)) throw new AssertionError((message ? message + ' - ' : '') + "expected NOT to contain '${unexpectedPart}' but was '${a}'")
    }

    // ---------------------------------------------------------------------
    // Browser primitives
    // ---------------------------------------------------------------------
    static String jsGet(String script) {
        Object v = WebUI.executeJavaScript(script, null)
        return v == null ? null : v.toString()
    }

    static void js(String script) {
        WebUI.executeJavaScript(script, null)
    }

    static void jsClickCss(String selector) {
        js("(function(){var el=document.querySelector(${JsonOutput.toJson(selector)}); if(!el){throw new Error('Element not found: '+${JsonOutput.toJson(selector)});} el.scrollIntoView({block:'center'}); el.click(); return true;})()")
    }

    static void jsClickXp(String xpath) {
        js("(function(){var el=document.evaluate(${JsonOutput.toJson(xpath)},document,null,XPathResult.FIRST_ORDERED_NODE_TYPE,null).singleNodeValue; if(!el){throw new Error('XPath not found: '+${JsonOutput.toJson(xpath)});} el.scrollIntoView({block:'center'}); el.click(); return true;})()")
    }

    static void navigate(String path) {
        WebUI.navigateToUrl(BASE_URL + path)
    }

    static void waitVisible(String selector, int timeout = WAIT_SEC) {
        WebUI.waitForElementVisible(css(selector), timeout)
    }

    static void waitPresent(String selector, int timeout = WAIT_SEC) {
        WebUI.waitForElementPresent(css(selector), timeout)
    }

    static void waitClickable(String selector, int timeout = WAIT_SEC) {
        WebUI.waitForElementClickable(css(selector), timeout)
    }

    static void waitXpVisible(String xpath, int timeout = WAIT_SEC) {
        WebUI.waitForElementVisible(xp(xpath), timeout)
    }

    static void waitGoneCss(String selector, int timeout = WAIT_SEC) {
        WebUI.waitForElementNotPresent(css(selector), timeout)
    }

    static boolean existsCss(String selector) {
        try {
            return jsGet("return !!document.querySelector(${JsonOutput.toJson(selector)})") == 'true'
        } catch (Throwable t) {
            return false
        }
    }

    static boolean existsXp(String xpath) {
        try {
            String s = JsonOutput.toJson(xpath)
            return jsGet("return !!document.evaluate(${s},document,null,XPathResult.FIRST_ORDERED_NODE_TYPE,null).singleNodeValue") == 'true'
        } catch (Throwable t) {
            return false
        }
    }

    static int countCss(String selector) {
        return WebUI.findWebElements(css(selector), 2).size()
    }

    static int countXp(String xpath) {
        return WebUI.findWebElements(xp(xpath), 2).size()
    }

    static void clickCss(String selector) {
        waitClickable(selector)
        WebUI.click(css(selector))
    }

    static void clickXp(String xpath) {
        waitXpVisible(xpath)
        WebUI.click(xp(xpath))
    }

    static void setCss(String selector, String value) {
        waitVisible(selector)
        WebUI.clearText(css(selector))
        if (value != null && value != '') WebUI.sendKeys(css(selector), value)
    }

    static void setXp(String xpath, String value) {
        waitXpVisible(xpath)
        WebUI.clearText(xp(xpath))
        if (value != null && value != '') WebUI.sendKeys(xp(xpath), value)
    }

    static void selectCss(String selector, String value) {
        waitVisible(selector)
        WebUI.selectOptionByValue(css(selector), value, false)
    }

    static String textCss(String selector) {
        waitPresent(selector)
        return (WebUI.getText(css(selector)) ?: '').trim()
    }

    static String textXp(String xpath) {
        waitXpVisible(xpath)
        return (WebUI.getText(xp(xpath)) ?: '').trim()
    }

    static String attrCss(String selector, String attribute) {
        waitPresent(selector)
        return (WebUI.getAttribute(css(selector), attribute) ?: '').trim()
    }

    static String bodyText() {
        return jsGet("return document.body ? document.body.innerText : ''") ?: ''
    }

    static String currentPath() {
        String script = "return (function(){try{return new URL(window.location.href).pathname;}catch(e){return window.location.href;}})()"
        return jsGet(script) ?: ''
    }

    static String currentUrl() {
        return jsGet('return window.location.href') ?: ''
    }

    static boolean waitUntil(Closure<Boolean> condition, int timeoutSec = WAIT_SEC, String message = 'condition not met') {
        long deadline = System.currentTimeMillis() + (timeoutSec * 1000L)
        Throwable last = null
        while (System.currentTimeMillis() < deadline) {
            try {
                if (condition.call()) return true
            } catch (Throwable t) {
                last = t
            }
            Thread.sleep(200)
        }
        throw new AssertionError("Timed out after ${timeoutSec}s waiting for: ${message}" + (last ? " (${last.message})" : ''))
    }

    static void waitPath(String expectedPath, int timeoutSec = WAIT_SEC) {
        waitUntil({ currentPath() == expectedPath }, timeoutSec, "path ${expectedPath}")
    }

    static void waitText(String text, int timeoutSec = WAIT_SEC) {
        waitUntil({ bodyText().contains(text) }, timeoutSec, "body text '${text}'")
    }

    static void waitNoText(String text, int timeoutSec = WAIT_SEC) {
        waitUntil({ !bodyText().contains(text) }, timeoutSec, "body NOT to contain '${text}'")
    }

    static void openBrowser() {
        try { WebUI.closeBrowser() } catch (Throwable ignored) {}
        WebUI.openBrowser('')
        WebUI.maximizeWindow()
    }

    static void shot(String caseId) {
        try {
            File dir = new File(EVIDENCE_DIR, caseId.substring(0, 2))
            dir.mkdirs()
            File out = new File(dir, caseId + '.png')
            WebUI.takeScreenshot(out.absolutePath)
        } catch (Throwable ignored) {
        }
    }

    /** Standard wrapper: fresh browser, screenshot even on failure, always closes the browser. */
    static void caseRun(String caseId, Closure body) {
        Throwable failure = null
        try {
            openBrowser()
            body.call()
        } catch (Throwable t) {
            failure = t
        } finally {
            try { shot(caseId) } catch (Throwable ignored) {}
            try { WebUI.closeBrowser() } catch (Throwable ignored) {}
        }
        if (failure != null) throw failure
    }

    // ---------------------------------------------------------------------
    // Auth UI flows
    // ---------------------------------------------------------------------
    static void openLogin(String locale = 'en') {
        WebUI.navigateToUrl(BASE_URL + '/login')
        js("localStorage.setItem('i18nextLng', ${JsonOutput.toJson(locale)}); localStorage.removeItem('accessToken'); localStorage.removeItem('user'); return true;")
        WebUI.navigateToUrl(BASE_URL + '/login')
        waitVisible('#login-phone')
        waitUntil({ jsGet('return document.documentElement.dir') == (locale == 'ar' ? 'rtl' : 'ltr') }, WAIT_SEC, 'locale direction')
    }

    /**
     * Fill and submit the login form. Returns [path, alert].
     * If a previous alert is still visible, waits for it to unmount before reading the new one.
     */
    static Map submitLogin(String phone, String password) {
        setCss('#login-phone', phone)
        setCss('#login-password', password)
        waitClickable('#login-submit')
        // Fast 500 responses can flip loading on and off between polls; the observer records it.
        js("(function(){var b=document.querySelector('#login-submit'); window.__katSubmit={disabled:false}; if(!b) return true; var o=new MutationObserver(function(){ if(b.disabled) window.__katSubmit.disabled=true; }); o.observe(b,{attributes:true, attributeFilter:['disabled']}); return true;})()")
        clickCss('#login-submit')
        waitUntil({
            if (currentPath() != '/login') return true
            String seen = jsGet("return window.__katSubmit && window.__katSubmit.disabled ? '1' : '0'") ?: '0'
            String btnDisabled = jsGet("return (function(){var b=document.querySelector('#login-submit'); return !b ? 'gone' : (b.disabled ? '1' : '0');})()") ?: '0'
            String alertText = jsGet("return (function(){var e=document.querySelector('[role=\\\"alert\\\"]'); return e ? e.innerText.trim() : '';})()") ?: ''
            return seen == '1' && btnDisabled != '1' && alertText != ''
        }, WAIT_SEC, 'login response')
        String pathNow = currentPath()
        String alertNow = jsGet("return (function(){var e=document.querySelector('[role=\\\"alert\\\"]'); return e ? e.innerText.trim() : '';})()") ?: ''
        return [path: pathNow, alert: alertNow]
    }

    static Map loginUi(String phone, String password, String locale = 'en') {
        openLogin(locale)
        return submitLogin(phone, password)
    }

    static Map submitLoginAgain(String phone, String password) {
        return submitLogin(phone, password)
    }

    static void waitLoggedInPage(String path) {
        waitPath(path, 20)
        WebUI.waitForElementPresent(css('header'), 20)
    }

    static void logoutViaMenu() {
        jsClickCss('button[aria-label="User menu"]')
        waitXpVisible("//button[normalize-space()='Logout']")
        jsClickXp("//button[normalize-space()='Logout']")
        waitPath('/login')
    }

    static Map loginApi(String phone, String password) {
        Map res = api('POST', '/auth/login', null, [phone: phone, password: password])
        if (res.status != 200) throw new RuntimeException("API login failed for ${phone}: ${res.status} ${res.raw}")
        return [token: res.data.accessToken, user: res.data.user, cookie: res.cookie]
    }

    static Map tokenFor(String roleKey) {
        if (AUTH_CACHE.containsKey(roleKey)) return AUTH_CACHE[roleKey]
        Map accounts = [
            admin: ['01000000001', 'Admin@12345'],
            physio: ['01000000002', 'Physio@12345'],
            receptionist: ['01000000003', 'Recept@12345'],
            ahmed: ['01112345678', 'Patient@123'],
            fatma: ['01223456789', 'Patient@123'],
        ]
        List creds = accounts[roleKey]
        if (creds == null) throw new IllegalArgumentException('Unknown role key: ' + roleKey)
        Map auth = loginApi(creds[0], creds[1])
        AUTH_CACHE[roleKey] = auth
        return auth
    }

    /** Inject an API-issued session into localStorage, then open a protected route. */
    static void openWithAuth(Map auth, String targetPath, String locale = 'en') {
        WebUI.navigateToUrl(BASE_URL + '/login')
        js("localStorage.clear(); localStorage.setItem('i18nextLng', ${JsonOutput.toJson(locale)}); localStorage.setItem('accessToken', ${JsonOutput.toJson(auth.token)}); localStorage.setItem('user', ${JsonOutput.toJson(JsonOutput.toJson(auth.user))}); return true;")
        navigate(targetPath)
        waitUntil({ currentPath().startsWith(targetPath) && jsGet("return !!localStorage.getItem('accessToken')") == 'true' }, 20, 'session page ' + targetPath)
        WebUI.waitForElementPresent(css('header'), 20)
    }

    static void openWithSession(String roleKey, String targetPath, String locale = 'en') {
        openWithAuth(tokenFor(roleKey), targetPath, locale)
    }

    // ---------------------------------------------------------------------
    // API layer (fixtures + state checks)
    // ---------------------------------------------------------------------
    static String randomXff() {
        Random r = new Random()
        return String.format('10.%d.%d.%d', 20 + r.nextInt(200), 20 + r.nextInt(200), 1 + r.nextInt(250))
    }

    static String uniquePhone(String prefix = '010') {
        phoneSeq += 1
        long tail = (System.currentTimeMillis() % 100000L) * 1000L + (phoneSeq % 1000)
        String digits = String.format('%08d', tail % 100000000L)
        return prefix + digits
    }

    static String uniqueName(String label) {
        runSeq += 1
        return label + ' ' + (System.currentTimeMillis() % 100000L) + '-' + runSeq
    }

    /** HTTP request against the LifeSport API. Returns [status, data, raw, cookie]. */
    static Map api(String method, String path, String token = null, Object body = null, String xff = null) {
        HttpRequest.Builder b = HttpRequest.newBuilder(URI.create(API_URL + path)).timeout(Duration.ofSeconds(25))
        if (token) b.header('Authorization', 'Bearer ' + token)
        b.header('X-Forwarded-For', xff ?: randomXff())
        String payload = body == null ? null : JsonOutput.toJson(body)
        if (payload != null) b.header('Content-Type', 'application/json')
        switch (method.toUpperCase()) {
            case 'GET': b.GET(); break
            case 'DELETE':
                b.method('DELETE', payload == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(payload)); break
            default:
                b.method(method.toUpperCase(), payload == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(payload))
        }
        HttpResponse<String> resp = http.send(b.build(), HttpResponse.BodyHandlers.ofString())
        String raw = resp.body()
        Object parsed = null
        try { if (raw) parsed = new JsonSlurper().parseText(raw) } catch (Throwable ignored) { parsed = raw }
        List<String> setCookies = resp.headers().allValues('set-cookie')
        String refresh = setCookies.find { it.startsWith('refreshToken=') }
        return [status: resp.statusCode(), data: parsed, raw: raw, cookie: refresh ? refresh.split(';')[0] : null, setCookies: setCookies]
    }

    static Map createStaff(String role = 'receptionist', String password = 'Staff@1234', boolean active = true) {
        String adminToken = tokenFor('admin').token
        String phone = uniquePhone('010')
        Map res = api('POST', '/admin/staff', adminToken, [phone: phone, password: password, role: role, active: active])
        if (!(res.status in [200, 201])) throw new RuntimeException("createStaff failed: ${res.status} ${res.raw}")
        return [id: res.data.id, phone: phone, password: password, role: role]
    }

    static void setStaffActive(String staffId, boolean active) {
        Map res = api('PATCH', '/admin/staff/' + staffId, tokenFor('admin').token, [active: active])
        if (res.status != 200) throw new RuntimeException("setStaffActive failed: ${res.status} ${res.raw}")
    }

    static Map createPatient(Map overrides = [:]) {
        String adminToken = tokenFor('admin').token
        String phone = overrides.phone ?: uniquePhone('015')
        Map body = [
            name: overrides.name ?: uniqueName('KAT Patient'),
            phone: phone,
            password: overrides.password ?: 'Patient@123',
            selfPayPrice: 250,
            weeklySchedule: ['Monday', 'Wednesday'],
        ]
        overrides.each { k, v -> if (k != 'phone') body[k] = v }
        Map res = api('POST', '/patients', adminToken, body)
        if (!(res.status in [200, 201])) throw new RuntimeException("createPatient failed: ${res.status} ${res.raw}")
        return [id: res.data._id, phone: phone, password: body.password, name: body.name, data: res.data]
    }

    static void resetBalance(String patientId, Object amount) {
        Map res = api('PATCH', "/patients/${patientId}/balance", tokenFor('admin').token, [amount: amount, mode: 'reset'])
        if (res.status != 200) throw new RuntimeException("resetBalance failed: ${res.status} ${res.raw}")
    }

    static void addBalance(String patientId, Object amount) {
        Map res = api('PATCH', "/patients/${patientId}/balance", tokenFor('admin').token, [amount: amount, mode: 'add'])
        if (res.status != 200) throw new RuntimeException("addBalance failed: ${res.status} ${res.raw}")
    }

    static void setPatientStatus(String patientId, String status) {
        Map res = api('PATCH', "/patients/${patientId}/status", tokenFor('admin').token, [status: status])
        if (res.status != 200) throw new RuntimeException("setPatientStatus failed: ${res.status} ${res.raw}")
    }

    static void updatePatient(String patientId, Map body) {
        Map res = api('PATCH', "/patients/${patientId}", tokenFor('admin').token, body)
        if (res.status != 200) throw new RuntimeException("updatePatient failed: ${res.status} ${res.raw}")
    }

    static Map getPatient(String patientId) {
        return api('GET', "/patients/${patientId}", tokenFor('admin').token)
    }

    static Map addClinicalNote(String patientId, String body, String severity = 'info') {
        Map res = api('POST', "/clinical/${patientId}/notes", tokenFor('admin').token, [body: body, severity: severity])
        if (res.status != 201) throw new RuntimeException("addClinicalNote failed: ${res.status} ${res.raw}")
        return res
    }

    static Map deactivateClinicalNote(String patientId, String noteId) {
        return api('DELETE', "/clinical/${patientId}/notes/${noteId}", tokenFor('admin').token)
    }

    static Map getClinicalSession(String patientId) {
        return api('GET', "/clinical/${patientId}/session", tokenFor('admin').token)
    }

    static Map addDoctorVisit(String patientId, String body, String doctorType, String instructions = null, String visitDate = null) {
        Map payload = [body: body, doctorType: doctorType]
        if (instructions != null) payload.instructions = instructions
        if (visitDate != null) payload.visitDate = visitDate
        Map res = api('POST', "/clinical/${patientId}/doctor-visits", tokenFor('admin').token, payload)
        if (res.status != 201) throw new RuntimeException("addDoctorVisit failed: ${res.status} ${res.raw}")
        return res
    }

    static String doctorNoteId(String patientId, String body) {
        Map res = getPatient(patientId)
        def notes = res.data.doctorVisitNotes ?: []
        def match = notes.find { it.body == body }
        return match ? match._id : null
    }

    static Map ackDoctorNote(String patientId, String noteId, Map extra = [:]) {
        return api('POST', "/clinical/${patientId}/doctor-notes/${noteId}/ack", tokenFor('admin').token, extra)
    }

    static Map checkInApi(String patientId, String method = 'manual', Map extra = [:]) {
        Map body = [patientId: patientId, method: method]
        extra.each { k, v -> body[k] = v }
        return api('POST', '/checkins', tokenFor('admin').token, body)
    }

    static Map alertsApi(String query = '', String roleKey = 'admin') {
        return api('GET', '/alerts' + query, tokenFor(roleKey).token)
    }

    static Map resolveAlertApi(String alertId, String action) {
        return api('PUT', "/alerts/${alertId}/resolve", tokenFor('admin').token, [action: action])
    }

    static Map waitForAlertForPatient(String patientId, String type, int timeoutSec = 8) {
        long deadline = System.currentTimeMillis() + timeoutSec * 1000L
        while (System.currentTimeMillis() < deadline) {
            Map res = alertsApi('?status=active&type=' + type, 'admin')
            def list = res.data?.data ?: []
            def found = list.find { it.patientId?._id == patientId || it.patientId == patientId }
            if (found) return found
            Thread.sleep(250)
        }
        throw new AssertionError("No active ${type} alert appeared for patient ${patientId}")
    }
}
