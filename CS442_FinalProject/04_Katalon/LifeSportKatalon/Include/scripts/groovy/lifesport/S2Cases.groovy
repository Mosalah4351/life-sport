package lifesport

import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import static lifesport.KBase.*

import groovy.json.JsonOutput
import groovy.json.JsonSlurper

/**
 * S2 (Mariam) — Katalon WebUI cases.
 * S2-M1 In-App Alerts Lifecycle: S2-KAT-01..10
 * S2-M2 Manual Check-In, Limits & Overrides: S2-KAT-11..20
 */
class S2Cases {

    static void run(String id) {
        KBase.caseRun(id) {
            switch (id) {
                case 'S2-KAT-01': kat01(); break
                case 'S2-KAT-02': kat02(); break
                case 'S2-KAT-03': kat03(); break
                case 'S2-KAT-04': kat04(); break
                case 'S2-KAT-05': kat05(); break
                case 'S2-KAT-06': kat06(); break
                case 'S2-KAT-07': kat07(); break
                case 'S2-KAT-08': kat08(); break
                case 'S2-KAT-09': kat09(); break
                case 'S2-KAT-10': kat10(); break
                case 'S2-KAT-11': kat11(); break
                case 'S2-KAT-12': kat12(); break
                case 'S2-KAT-13': kat13(); break
                case 'S2-KAT-14': kat14(); break
                case 'S2-KAT-15': kat15(); break
                case 'S2-KAT-16': kat16(); break
                case 'S2-KAT-17': kat17(); break
                case 'S2-KAT-18': kat18(); break
                case 'S2-KAT-19': kat19(); break
                case 'S2-KAT-20': kat20(); break
                default: throw new IllegalArgumentException('Unknown case id: ' + id)
            }
        }
    }

    // ------------------------------------------------------------------
    // Local helpers (alert UI, check-in UI, fixtures, cleanup)
    // ------------------------------------------------------------------
    static String xq(String s) {
        if (!s.contains("'")) return "'" + s + "'"
        return '"' + s.replace('"', '') + '"'
    }

    static boolean hasStandaloneNumber(String text, String num) {
        return java.util.regex.Pattern.compile('\\b' + num + '\\b').matcher(text ?: '').find()
    }

    static long tsMillis(Object ts) {
        try {
            return java.time.Instant.parse(ts.toString()).toEpochMilli()
        } catch (Throwable ignored) {
            return System.currentTimeMillis()
        }
    }

    static boolean bellExists() {
        return KBase.jsGet('return document.querySelector("button[aria-label=Notifications]") ? "true" : "false"') == 'true'
    }

    /** '' = no badge, '__NO_BELL__' = bell absent, otherwise badge text ('3', '9+'). */
    static String bellBadge() {
        String raw = KBase.jsGet('return (function(){var b=document.querySelector("button[aria-label=Notifications]"); if(!b) return "__NO_BELL__"; var d=b.querySelector(":scope > div"); return d ? d.textContent.trim() : "";})()')
        return raw ?: ''
    }

    static void waitBellBadge(String expected, int timeout = 15) {
        KBase.waitUntil({ bellExists() && bellBadge() == expected }, timeout, "bell badge '${expected}'")
    }

    static void openBell() {
        KBase.jsClickCss('button[aria-label="Notifications"]')
        KBase.waitVisible('div.w-80')
        KBase.waitUntil({
            KBase.jsGet('return (function(){var h=document.querySelector("div.w-80 h3"); return h ? h.innerText.trim() : "";})()') == 'Notifications'
        }, 15, 'notifications popover open')
    }

    static List<String> popoverRows() {
        String raw = KBase.jsGet('return JSON.stringify(Array.from(document.querySelectorAll("div.w-80 div.divide-y > div")).map(function(e){return (e.innerText||"").trim();}))')
        def parsed = new JsonSlurper().parseText(raw ?: '[]')
        return (parsed ?: []).collect { it.toString() }
    }

    static String popoverText() {
        return KBase.jsGet('return (function(){var p=document.querySelector("div.w-80"); return p ? (p.innerText||"").trim() : "";})()') ?: ''
    }

    static boolean popoverHasRow(String text) {
        return popoverRows().any { it.contains(text) }
    }

    static void waitPopoverRow(String text, boolean present = true, int timeout = 15) {
        KBase.waitUntil({ popoverHasRow(text) == present }, timeout, "popover row '${text}' present=${present}")
    }

    static boolean popoverRowHasAction(String rowText, String action) {
        String js = "return (function(){var rows=Array.from(document.querySelectorAll('div.w-80 div.divide-y > div')); var row=rows.find(function(d){return (d.innerText||'').includes(" + JsonOutput.toJson(rowText) + ");}); if(!row) return 'norow'; var btns=Array.from(row.querySelectorAll('button')).map(function(b){return b.textContent.trim();}); return btns.indexOf(" + JsonOutput.toJson(action) + ") >= 0 ? 'yes' : 'no';})()"
        return KBase.jsGet(js) == 'yes'
    }

    static void clickPopoverAction(String rowText, String action) {
        String js = "return (function(){var rows=Array.from(document.querySelectorAll('div.w-80 div.divide-y > div')); var row=rows.find(function(d){return (d.innerText||'').includes(" + JsonOutput.toJson(rowText) + ");}); if(!row) return 'norow'; var btn=Array.from(row.querySelectorAll('button')).find(function(b){return b.textContent.trim()===" + JsonOutput.toJson(action) + ";}); if(!btn) return 'nobtn'; btn.click(); return 'ok';})()"
        KBase.verifyEqual(KBase.jsGet(js), 'ok', 'popover action ' + action + ' clicked')
    }

    static List<String> toastTexts() {
        String raw = KBase.jsGet('return JSON.stringify(Array.from(document.querySelectorAll("div[aria-live=assertive] div.pointer-events-auto")).map(function(e){return (e.textContent||"").trim();}))')
        def parsed = new JsonSlurper().parseText(raw ?: '[]')
        return (parsed ?: []).collect { it.toString() }
    }

    static boolean toastHasText(String text) {
        return toastTexts().any { it.contains(text) }
    }

    static void waitToast(String text, boolean present = true, int timeout = 15) {
        KBase.waitUntil({ toastHasText(text) == present }, timeout, "toast '${text}' present=${present}")
    }

    static void clickToastAcknowledge(String text) {
        String js = "return (function(){var toasts=Array.from(document.querySelectorAll('div[aria-live=assertive] div.pointer-events-auto')); for(var i=0;i<toasts.length;i++){var t=toasts[i]; if((t.textContent||'').includes(" + JsonOutput.toJson(text) + ")){var btn=Array.from(t.querySelectorAll('button')).find(function(b){return b.textContent.trim()==='Acknowledge';}); if(btn){btn.click(); return 'ok';}}} return 'none';})()"
        KBase.verifyEqual(KBase.jsGet(js), 'ok', 'toast Acknowledge clicked for fixture')
    }

    /** Sets a React-controlled input/textarea via the native value setter and input events. */
    static void setInputJs(String selector, String value) {
        String s = JsonOutput.toJson(selector)
        String v = JsonOutput.toJson(value)
        KBase.js("(function(){var el=document.querySelector(${s}); if(!el){throw new Error('input not found: '+${s});} var proto=el.tagName==='TEXTAREA'?window.HTMLTextAreaElement.prototype:window.HTMLInputElement.prototype; var setter=Object.getOwnPropertyDescriptor(proto,'value').set; setter.call(el, ''); el.dispatchEvent(new Event('input',{bubbles:true})); setter.call(el, ${v}); el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); return true;})()")
    }

    static boolean xpExistsJs(String xpath) {
        String js = "return (function(){try{return document.evaluate(" + JsonOutput.toJson(xpath) + ", document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue ? 'true' : 'false';}catch(e){return 'false';}})()"
        return KBase.jsGet(js) == 'true'
    }

    static boolean xpDisabled(String xpath) {
        String js = "return (function(){var el=document.evaluate(" + JsonOutput.toJson(xpath) + ", document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue; if(!el) return 'missing'; return el.disabled ? 'true' : 'false';})()"
        return KBase.jsGet(js) == 'true'
    }

    static String dialogText() {
        return KBase.jsGet('return (function(){var d=document.querySelector("dialog[open]"); return d ? (d.innerText || "").trim() : "";})()') ?: ''
    }

    static String waitDialogWithText(List<String> parts, String label, int timeout = 15) {
        KBase.waitVisible('dialog[open]', timeout)
        KBase.waitUntil({
            String t = dialogText()
            return parts.every { p -> t.contains(p) }
        }, timeout, label)
        return dialogText()
    }

    static Map makeBalanceAlertFixture(int balanceBefore, String label) {
        Map p = KBase.createPatient([name: KBase.uniqueName(label)])
        KBase.resetBalance(p.id, balanceBefore)
        Map ci = KBase.checkInApi(p.id, 'manual')
        KBase.verifyEqual(ci.status, 200, 'fixture check-in HTTP status')
        KBase.verifyEqual(ci.data?.status, 'success', 'fixture check-in outcome')
        String type = (balanceBefore - 1 <= 0) ? 'zero_balance' : 'low_balance'
        Map alert = KBase.waitForAlertForPatient(p.id, type, 8)
        return [patient: p, alert: alert, type: type]
    }

    static void cleanupAlerts(List ids) {
        (ids ?: []).each { id ->
            if (id) {
                try { KBase.resolveAlertApi(id.toString(), 'dismissed') } catch (Throwable ignored) {}
            }
        }
    }

    static void resolveAlertsForPatients(List<String> patientIds) {
        if (!patientIds) return
        try {
            Map res = KBase.alertsApi('?status=active', 'admin')
            def list = res.data?.data ?: []
            list.each { a ->
                def p = a.patientId
                String pid = String.valueOf(p instanceof Map ? p._id : p)
                if (patientIds.contains(pid)) {
                    try { KBase.resolveAlertApi(a._id.toString(), 'dismissed') } catch (Throwable ignored) {}
                }
            }
        } catch (Throwable ignored) {
        }
    }

    static void withCleanup(List patientIds, List alertIds, Closure body) {
        try {
            body.call()
        } finally {
            cleanupAlerts(alertIds)
            resolveAlertsForPatients(patientIds as List<String>)
        }
    }

    static List auditLogs() {
        Map res = KBase.api('GET', '/admin/audit-logs?limit=300', KBase.tokenFor('admin').token)
        KBase.verifyEqual(res.status, 200, 'audit logs fetched')
        return res.data?.logs ?: []
    }

    // Check-in UI helpers
    static void openCheckinAs(String roleKey) {
        KBase.openWithSession(roleKey, '/dashboard/checkins')
        KBase.waitXpVisible("//button[normalize-space()='Manual Search']")
        KBase.waitXpVisible("//button[normalize-space()='QR Scanner']")
    }

    static void manualTab() {
        KBase.jsClickXp("//button[normalize-space()='Manual Search']")
        KBase.waitVisible('#search-patient')
    }

    static void qrTab() {
        KBase.jsClickXp("//button[normalize-space()='QR Scanner']")
        KBase.waitXpVisible("//input[@placeholder='Patient ID (e.g. PT-2024-0841)']")
    }

    static String resultXPath(String patientName) {
        return "//div[contains(@class,'shadow-lg') and contains(@class,'divide-y')]//button[contains(., " + xq(patientName) + ")]"
    }

    static void waitManualResult(String patientName, int timeout = 15) {
        String xpath = resultXPath(patientName)
        KBase.waitUntil({ xpExistsJs(xpath) }, timeout, 'manual search result for ' + patientName)
    }

    static void manualSelect(String query, String patientName) {
        manualTab()
        setInputJs('#search-patient', query)
        waitManualResult(patientName)
        KBase.jsClickXp(resultXPath(patientName))
    }

    static void qrCheckIn(String value) {
        qrTab()
        setInputJs('input[placeholder="Patient ID (e.g. PT-2024-0841)"]', value)
        String btnXp = "//button[normalize-space()='Check In Patient']"
        KBase.waitUntil({ !xpDisabled(btnXp) }, 5, 'Check In Patient enabled')
        KBase.jsClickXp(btnXp)
    }

    static String openConfirmation(String phone, String patientName) {
        KBase.jsClickXp(resultXPath(patientName))
        try {
            return confirmationCardText(patientName)
        } catch (AssertionError e) {
            // Alert toasts can re-render the result list between lookup and click; retry once.
            manualSelect(phone, patientName)
            return confirmationCardText(patientName)
        }
    }

    static String confirmationCardText(String patientName) {        String nameXp = "//h3[normalize-space()=" + xq(patientName) + "]"
        KBase.waitXpVisible(nameXp)
        KBase.waitText('Checked in successfully')
        KBase.waitXpVisible("//button[normalize-space()='Next Check-in']")
        String js = "return (function(){var h=Array.from(document.querySelectorAll('h3')).find(function(e){return e.textContent.trim()===" + JsonOutput.toJson(patientName) + ";}); if(!h) return ''; var card=h.closest('div.fixed') || h.parentElement; return card ? (card.innerText || '').trim() : '';})()"
        return KBase.jsGet(js) ?: ''
    }

    static void clickNextCheckin(String patientName) {
        String nameXp = "//h3[normalize-space()=" + xq(patientName) + "]"
        KBase.jsClickXp("//button[normalize-space()='Next Check-in']")
        KBase.waitUntil({ !xpExistsJs(nameXp) }, 10, 'confirmation card closed')
    }

    static Map patientData(String patientId) {
        Map res = KBase.getPatient(patientId)
        KBase.verifyEqual(res.status, 200, 'get patient HTTP status')
        return res.data
    }

    static void waitGuardExpired(long firstAttendanceMs) {
        KBase.waitUntil({ System.currentTimeMillis() - firstAttendanceMs > 5300 }, 10, 'duplicate guard to expire')
    }

    // ------------------------------------------------------------------
    // S2-M1 In-App Alerts Lifecycle (S2-KAT-01..10)
    // ------------------------------------------------------------------
    static void kat01() {
        WebUI.comment('Admin bell badge matches active alerts, popover opens with Notifications and lists a fresh alert with Dismiss; bell click clears badge.')
        List patientIds = []
        List alertIds = []
        withCleanup(patientIds, alertIds, {
            Map fx = makeBalanceAlertFixture(3, 'KAT Alert')
            patientIds.add(fx.patient.id)
            alertIds.add(fx.alert._id)
            Map activeRes = KBase.alertsApi('?status=active', 'admin')
            List active = activeRes.data?.data ?: []
            KBase.verify(active.any { it._id == fx.alert._id }, 'fresh fixture alert is active')
            String expectedBadge = active.size() > 9 ? '9+' : String.valueOf(active.size())
            KBase.openWithSession('admin', '/dashboard')
            waitBellBadge(expectedBadge)
            openBell()
            List<String> rows = popoverRows()
            KBase.verify(rows.size() > 0 && rows.size() <= 5, 'popover rows should be 1..5, was ' + rows.size())
            KBase.verify(rows.any { it.contains(fx.patient.name) }, 'fixture row is listed')
            KBase.verify(rows.any { it.contains(fx.alert.message) }, 'fixture message is shown')
            KBase.verifyEqual(popoverRowHasAction(fx.patient.name, 'Dismiss'), true, 'fresh low_balance row offers Dismiss')
            KBase.verifyEqual(popoverRowHasAction(fx.patient.name, 'Contacted'), false, 'fresh low_balance row has no Contacted action')
            KBase.waitUntil({ bellBadge() == '' }, 10, 'badge cleared after bell click')
            KBase.verifyEqual(bellExists(), true, 'bell stays visible')
        })
    }

    static void kat02() {
        WebUI.comment('Dismiss on a fresh low_balance alert removes the popover row and toast and stores resolutionAction dismissed.')
        List patientIds = []
        List alertIds = []
        withCleanup(patientIds, alertIds, {
            Map fx = makeBalanceAlertFixture(3, 'KAT Alert Dismiss')
            patientIds.add(fx.patient.id)
            alertIds.add(fx.alert._id)
            KBase.openWithSession('admin', '/dashboard')
            openBell()
            KBase.verifyEqual(popoverRowHasAction(fx.patient.name, 'Dismiss'), true, 'Dismiss button present')
            KBase.verifyEqual(popoverRowHasAction(fx.patient.name, 'Contacted'), false, 'Contacted button absent')
            clickPopoverAction(fx.patient.name, 'Dismiss')
            waitPopoverRow(fx.patient.name, false)
            waitToast(fx.patient.name, false)
            Map active = KBase.alertsApi('?status=active', 'admin')
            KBase.verify(!(active.data?.data ?: []).any { it._id == fx.alert._id }, 'dismissed alert leaves active list')
            Map resolved = KBase.alertsApi('?status=resolved', 'admin')
            def mine = (resolved.data?.data ?: []).find { it._id == fx.alert._id }
            KBase.verify(mine != null, 'dismissed alert appears in resolved list')
            KBase.verifyEqual(mine.status, 'resolved', 'resolved status')
            KBase.verifyEqual(mine.resolutionAction, 'dismissed', 'UI dismissed action stored verbatim')
        })
    }

    static void kat03() {
        WebUI.comment('Toast Acknowledge on a fresh low_balance alert removes the toast, keeps an actionless acknowledged row in the popover and marks it acknowledged.')
        List patientIds = []
        List alertIds = []
        withCleanup(patientIds, alertIds, {
            Map fx = makeBalanceAlertFixture(2, 'KAT Alert Ack')
            patientIds.add(fx.patient.id)
            alertIds.add(fx.alert._id)
            KBase.openWithSession('admin', '/dashboard')
            waitToast(fx.patient.name, true)
            KBase.verify(toastTexts().any { it.contains(fx.patient.name) && it.contains('Acknowledge') }, 'fixture toast offers Acknowledge')
            clickToastAcknowledge(fx.patient.name)
            waitToast(fx.patient.name, false)
            openBell()
            waitPopoverRow(fx.patient.name, true)
            KBase.verifyEqual(popoverRowHasAction(fx.patient.name, 'Dismiss'), false, 'acknowledged row has no Dismiss')
            KBase.verifyEqual(popoverRowHasAction(fx.patient.name, 'Contacted'), false, 'acknowledged row has no Contacted')
            Map acked = KBase.alertsApi('?status=acknowledged', 'admin')
            def mine = (acked.data?.data ?: []).find { it._id == fx.alert._id }
            KBase.verify(mine != null, 'alert appears in acknowledged list')
            KBase.verifyEqual(mine.status, 'acknowledged', 'server status acknowledged')
            Map active = KBase.alertsApi('?status=active', 'admin')
            KBase.verify(!(active.data?.data ?: []).any { it._id == fx.alert._id }, 'acknowledged alert leaves active list')
        })
    }

    static void kat04() {
        WebUI.comment('Fresh zero_balance alert shows its refill message and toast, and Dismiss resolves it from the popover.')
        List patientIds = []
        List alertIds = []
        withCleanup(patientIds, alertIds, {
            Map fx = makeBalanceAlertFixture(1, 'KAT Alert Zero')
            patientIds.add(fx.patient.id)
            alertIds.add(fx.alert._id)
            KBase.verifyEqual(fx.type, 'zero_balance', 'fixture type')
            KBase.openWithSession('admin', '/dashboard')
            openBell()
            List<String> rows = popoverRows()
            def row = rows.find { it.contains(fx.patient.name) }
            KBase.verify(row != null, 'zero_balance alert row displayed')
            KBase.verifyContains(row, '0 sessions', 'zero balance message')
            KBase.verifyContains(row, 'refill', 'refill wording')
            KBase.verifyEqual(popoverRowHasAction(fx.patient.name, 'Dismiss'), true, 'zero_balance row offers Dismiss')
            KBase.verifyEqual(toastHasText(fx.patient.name), true, 'zero_balance toast mounted')
            clickPopoverAction(fx.patient.name, 'Dismiss')
            waitPopoverRow(fx.patient.name, false)
            Map resolved = KBase.alertsApi('?status=resolved', 'admin')
            def mine = (resolved.data?.data ?: []).find { it._id == fx.alert._id }
            KBase.verify(mine != null, 'zero_balance alert resolved')
            KBase.verifyEqual(mine.resolutionAction, 'dismissed', 'dismiss action stored')
        })
    }

    static void kat05() {
        WebUI.comment('Popover caps at 5 rows and bell badge caps at 9+ when more than 9 alerts are active (10 fresh low_balance fixtures).')
        List patientIds = []
        List alertIds = []
        withCleanup(patientIds, alertIds, {
            List<Map> fixtures = []
            for (int i = 0; i < 10; i++) {
                Map fx = makeBalanceAlertFixture(3, 'KAT Alert Cap')
                fixtures.add(fx)
                patientIds.add(fx.patient.id)
                alertIds.add(fx.alert._id)
            }
            Map activeRes = KBase.alertsApi('?status=active', 'admin')
            List active = activeRes.data?.data ?: []
            KBase.verify(active.size() > 9, 'fixture setup yields more than 9 active alerts, got ' + active.size())
            KBase.openWithSession('admin', '/dashboard')
            waitBellBadge('9+')
            openBell()
            List<String> rows = popoverRows()
            KBase.verifyEqual(rows.size(), 5, 'popover caps at 5 rows')
            String newestName = fixtures[9].patient.name
            String oldestName = fixtures[0].patient.name
            KBase.verify(rows.any { it.contains(newestName) }, 'newest fixture alert in top 5')
            KBase.verify(!rows.any { it.contains(oldestName) }, 'oldest fixture alert beyond top 5')
        })
    }

    static void kat06() {
        WebUI.comment('Physio notifications are scoped to clinical alerts: a fresh low_balance alert stays hidden and rows match the physio API payload.')
        List patientIds = []
        List alertIds = []
        withCleanup(patientIds, alertIds, {
            Map fx = makeBalanceAlertFixture(3, 'KAT Alert Physio')
            patientIds.add(fx.patient.id)
            alertIds.add(fx.alert._id)
            Map physioRes = KBase.alertsApi('?status=active', 'physio')
            List physioAlerts = physioRes.data?.data ?: []
            KBase.verify(physioAlerts.every { it.type == 'clinical' }, 'physio API alerts are all clinical')
            String expectedBadge = physioAlerts.size() > 9 ? '9+' : (physioAlerts.size() > 0 ? String.valueOf(physioAlerts.size()) : '')
            KBase.openWithSession('physio', '/dashboard/physio')
            waitBellBadge(expectedBadge)
            openBell()
            List<String> rows = popoverRows()
            KBase.verify(!rows.any { it.contains(fx.patient.name) }, 'fresh low_balance alert hidden from physio')
            if (physioAlerts.isEmpty()) {
                KBase.waitUntil({ popoverText().contains('No notifications right now.') }, 10, 'empty popover state')
            } else {
                KBase.verifyEqual(rows.size(), Math.min(5, physioAlerts.size()), 'physio popover row count')
                String joined = rows.join(' ')
                physioAlerts.take(5).each { a ->
                    KBase.verifyContains(joined, a.message.toString(), 'clinical alert message visible')
                }
            }
        })
    }

    static void kat07() {
        WebUI.comment('Patient portal shows the balance card and has no notification bell or popover.')
        KBase.openWithSession('ahmed', '/dashboard/portal')
        KBase.waitUntil({ KBase.bodyText().toUpperCase().contains('REMAINING SESSIONS') }, 20, 'patient balance card')
        KBase.verifyContains(KBase.bodyText(), 'Ahmed Mohamed Ali', 'patient name on portal')
        KBase.verifyEqual(bellExists(), false, 'patient has no notification bell')
        KBase.verifyEqual(KBase.countCss('button[aria-label="Notifications"]'), 0, 'no bell element in DOM')
        KBase.verifyEqual(KBase.countCss('div.w-80'), 0, 'no alert popover in DOM')
    }

    static void kat08() {
        WebUI.comment('Receptionist catches up an alert created after login only after a page reload (no live room push), then badge/popover/toast reflect it.')
        List patientIds = []
        List alertIds = []
        withCleanup(patientIds, alertIds, {
            KBase.openWithSession('receptionist', '/dashboard/checkins')
            KBase.waitUntil({ bellExists() }, 15, 'receptionist bell rendered')
            Map fx = makeBalanceAlertFixture(3, 'KAT Alert Catchup')
            patientIds.add(fx.patient.id)
            alertIds.add(fx.alert._id)
            KBase.navigate('/dashboard/checkins')
            KBase.waitXpVisible("//button[normalize-space()='Manual Search']")
            Map activeRes = KBase.alertsApi('?status=active', 'receptionist')
            List active = activeRes.data?.data ?: []
            KBase.verify(active.size() > 0, 'active alerts exist after catch-up')
            String expectedBadge = active.size() > 9 ? '9+' : String.valueOf(active.size())
            waitBellBadge(expectedBadge)
            openBell()
            waitPopoverRow(fx.patient.name, true)
            KBase.verifyEqual(toastHasText(fx.patient.name), true, 'catch-up alert also mounts as toast')
        })
    }

    static void kat09() {
        WebUI.comment('Receptionist popover orders two fresh balance alerts newest-first and dismissing the older row leaves the newer alert active with its Dismiss action.')
        List patientIds = []
        List alertIds = []
        withCleanup(patientIds, alertIds, {
            Map lowFx = makeBalanceAlertFixture(3, 'KAT Alert Low')
            patientIds.add(lowFx.patient.id)
            alertIds.add(lowFx.alert._id)
            Map zeroFx = makeBalanceAlertFixture(1, 'KAT Alert Zero')
            patientIds.add(zeroFx.patient.id)
            alertIds.add(zeroFx.alert._id)
            KBase.openWithSession('receptionist', '/dashboard/checkins')
            openBell()
            waitPopoverRow(lowFx.patient.name, true)
            waitPopoverRow(zeroFx.patient.name, true)
            List<String> rows = popoverRows()
            int idxLow = rows.findIndexOf { it.contains(lowFx.patient.name) }
            int idxZero = rows.findIndexOf { it.contains(zeroFx.patient.name) }
            KBase.verify(idxZero >= 0 && idxLow >= 0, 'both fixture rows are listed')
            KBase.verify(idxZero < idxLow, 'newer zero_balance row appears before older low_balance row')
            KBase.verifyEqual(popoverRowHasAction(lowFx.patient.name, 'Dismiss'), true, 'low row has Dismiss')
            KBase.verifyEqual(popoverRowHasAction(lowFx.patient.name, 'Contacted'), false, 'low row has no Contacted')
            KBase.verifyEqual(popoverRowHasAction(zeroFx.patient.name, 'Dismiss'), true, 'zero row has Dismiss')
            KBase.verifyEqual(popoverRowHasAction(zeroFx.patient.name, 'Contacted'), false, 'zero row has no Contacted')
            clickPopoverAction(lowFx.patient.name, 'Dismiss')
            waitPopoverRow(lowFx.patient.name, false)
            KBase.verifyEqual(popoverHasRow(zeroFx.patient.name), true, 'zero_balance row remains after dismissing low_balance row')
            KBase.verifyEqual(popoverRowHasAction(zeroFx.patient.name, 'Dismiss'), true, 'remaining row keeps Dismiss')
            Map active = KBase.alertsApi('?status=active', 'admin')
            KBase.verify(!(active.data?.data ?: []).any { it._id == lowFx.alert._id }, 'dismissed low alert inactive')
            KBase.verify((active.data?.data ?: []).any { it._id == zeroFx.alert._id }, 'zero alert still active')
            Map resolved = KBase.alertsApi('?status=resolved', 'admin')
            def mine = (resolved.data?.data ?: []).find { it._id == lowFx.alert._id }
            KBase.verify(mine != null, 'dismissed low alert resolved')
            KBase.verifyEqual(mine.resolutionAction, 'dismissed', 'dismiss action stored')
        })
    }

    static void kat10() {
        WebUI.comment('Catch-up on login loads only active alerts: an alert resolved via API before login is excluded from popover and toasts.')
        List patientIds = []
        List alertIds = []
        withCleanup(patientIds, alertIds, {
            Map keepFx = makeBalanceAlertFixture(3, 'KAT Alert Keep')
            patientIds.add(keepFx.patient.id)
            alertIds.add(keepFx.alert._id)
            Map dropFx = makeBalanceAlertFixture(2, 'KAT Alert Drop')
            patientIds.add(dropFx.patient.id)
            alertIds.add(dropFx.alert._id)
            Map resolved = KBase.resolveAlertApi(dropFx.alert._id, 'dismissed')
            KBase.verifyEqual(resolved.status, 200, 'fixture resolve HTTP status')
            KBase.verifyEqual(resolved.data?.data?.status, 'resolved', 'fixture alert resolved via API')
            Map activeRes = KBase.alertsApi('?status=active', 'admin')
            List active = activeRes.data?.data ?: []
            String expectedBadge = active.size() > 9 ? '9+' : (active.size() > 0 ? String.valueOf(active.size()) : '')
            KBase.openWithSession('admin', '/dashboard')
            waitBellBadge(expectedBadge)
            openBell()
            waitPopoverRow(keepFx.patient.name, true)
            KBase.verifyEqual(popoverHasRow(dropFx.patient.name), false, 'resolved alert excluded from popover')
            KBase.verifyNotContains(popoverRows().join(' '), dropFx.patient.name, 'resolved alert name absent from popover')
            KBase.verifyEqual(toastHasText(keepFx.patient.name), true, 'active fixture toast present')
            KBase.verifyEqual(toastHasText(dropFx.patient.name), false, 'resolved fixture toast absent')
        })
    }

    // ------------------------------------------------------------------
    // S2-M2 Manual Check-In, Limits & Overrides (S2-KAT-11..20)
    // ------------------------------------------------------------------
    static void kat11() {
        WebUI.comment('Receptionist manual search checks in a fresh patient, confirmation card shows balance 2, and profile records manual method, price 275 and balance 2.')
        List<String> patients = []
        withCleanup(patients, [], {
            Map p = KBase.createPatient([name: KBase.uniqueName('KAT CI'), selfPayPrice: 275, maxSessionsPerDay: 2, maxSessionsPerWeek: 5, maxSessionsPerMonth: 10])
            patients.add(p.id)
            KBase.resetBalance(p.id, 3)
            openCheckinAs('receptionist')
            manualSelect(p.phone, p.name)
            String card = confirmationCardText(p.name)
            KBase.verifyContains(card, 'Checked in successfully', 'confirmation card message')
            KBase.verify(hasStandaloneNumber(card, '2'), 'confirmation card shows new balance 2: ' + card)
            clickNextCheckin(p.name)
            KBase.waitText(p.name, 10)
            Map data = patientData(p.id)
            KBase.verifyEqual(data.sessionBalance, 2, 'profile balance 2')
            KBase.verifyEqual(data.attendanceHistory.size(), 1, 'one attendance recorded')
            KBase.verifyEqual(data.attendanceHistory[0].method, 'manual', 'attendance method manual')
            KBase.verifyEqual(data.attendanceHistory[0].priceAtCheckIn, 275, 'recorded self-pay price')
        })
    }

    static void kat12() {
        WebUI.comment('Unknown manual search query shows no-results text; a zero-balance patient is blocked with Check-in Blocked / Insufficient balance and no attendance is created.')
        List<String> patients = []
        withCleanup(patients, [], {
            Map p = KBase.createPatient([name: KBase.uniqueName('KAT CI Zero'), maxSessionsPerDay: 2])
            patients.add(p.id)
            openCheckinAs('receptionist')
            manualTab()
            setInputJs('#search-patient', 'zzz-no-patient-' + KBase.uniqueName('x'))
            KBase.waitUntil({
                String t = KBase.bodyText()
                return t.contains('No results found') || t.contains('common.no_results')
            }, 10, 'no-results message for unmatched search')
            setInputJs('#search-patient', p.phone)
            waitManualResult(p.name)
            KBase.jsClickXp(resultXPath(p.name))
            String text = waitDialogWithText(['Check-in Blocked', 'Insufficient balance', 'Please top up sessions to continue.'], 'blocked dialog')
            KBase.verifyContains(text, 'Check-in Blocked', 'blocked dialog title')
            KBase.jsClickXp("//dialog[@open]//button[normalize-space()='Close']")
            KBase.waitGoneCss('dialog[open]')
            KBase.verifyEqual(KBase.countXp("//h3[normalize-space()=" + xq(p.name) + "]"), 0, 'no confirmation card for blocked check-in')
            Map data = patientData(p.id)
            KBase.verifyEqual(data.sessionBalance, 0, 'balance stays 0')
            KBase.verifyEqual(data.attendanceHistory.size(), 0, 'no attendance recorded')
        })
    }

    static void kat13() {
        WebUI.comment('Tabs toggle between QR Scanner and Manual Search; entering a patient ID in the QR tab records a qr check-in with self-pay price 240.')
        List<String> patients = []
        withCleanup(patients, [], {
            Map p = KBase.createPatient([name: KBase.uniqueName('KAT CI QR'), selfPayPrice: 240, maxSessionsPerDay: 2, maxSessionsPerWeek: 5, maxSessionsPerMonth: 10])
            patients.add(p.id)
            KBase.resetBalance(p.id, 3)
            openCheckinAs('receptionist')
            KBase.waitXpVisible("//input[@placeholder='Patient ID (e.g. PT-2024-0841)']")
            manualTab()
            KBase.waitVisible('#search-patient')
            KBase.verifyEqual(KBase.countXp("//input[@placeholder='Patient ID (e.g. PT-2024-0841)']"), 0, 'QR ID input hidden on manual tab')
            qrCheckIn(p.id)
            String card = confirmationCardText(p.name)
            KBase.verifyContains(card, 'Checked in successfully', 'QR confirmation message')
            clickNextCheckin(p.name)
            Map data = patientData(p.id)
            KBase.verifyEqual(data.sessionBalance, 2, 'balance decremented to 2')
            KBase.verifyEqual(data.attendanceHistory.size(), 1, 'one attendance recorded')
            KBase.verifyEqual(data.attendanceHistory[0].method, 'qr', 'attendance method qr')
            KBase.verifyEqual(data.attendanceHistory[0].priceAtCheckIn, 240, 'recorded price 240')
        })
    }

    static void kat14() {
        WebUI.comment('On-hold warning dialog requires a reason: Cancel leaves balance intact; re-selecting and confirming with a reason succeeds and audits with on_hold condition.')
        List<String> patients = []
        withCleanup(patients, [], {
            Map p = KBase.createPatient([name: KBase.uniqueName('KAT CI Hold'), maxSessionsPerDay: 2, maxSessionsPerWeek: 5, maxSessionsPerMonth: 10])
            patients.add(p.id)
            KBase.resetBalance(p.id, 3)
            KBase.setPatientStatus(p.id, 'on_hold')
            openCheckinAs('receptionist')
            manualSelect(p.phone, p.name)
            String text = waitDialogWithText(['Override Required', 'Warnings Detected', 'Patient is On Hold', 'This action will be logged for audit.'], 'override dialog')
            KBase.verifyContains(text, 'Patient is On Hold', 'on-hold badge')
            String confirmXp = "//dialog[@open]//button[normalize-space()='Confirm Check-in']"
            KBase.verifyEqual(xpDisabled(confirmXp), true, 'Confirm disabled without a reason')
            KBase.jsClickXp("//dialog[@open]//button[normalize-space()='Cancel']")
            KBase.waitGoneCss('dialog[open]')
            Map afterCancel = patientData(p.id)
            KBase.verifyEqual(afterCancel.sessionBalance, 3, 'cancel keeps balance 3')
            KBase.verifyEqual(afterCancel.attendanceHistory.size(), 0, 'cancel adds no attendance')
            KBase.navigate('/dashboard/checkins')
            KBase.waitXpVisible("//button[normalize-space()='Manual Search']")
            manualSelect(p.phone, p.name)
            text = waitDialogWithText(['Override Required', 'Patient is On Hold'], 'override dialog reopened')
            KBase.verifyEqual(xpDisabled(confirmXp), true, 'Confirm still disabled before typing reason')
            String reason = 'S2 KAT-14 on-hold override ' + KBase.uniqueName('r')
            setInputJs('dialog[open] textarea', reason)
            KBase.waitUntil({ !xpDisabled(confirmXp) }, 5, 'Confirm enabled after typing reason')
            KBase.jsClickXp(confirmXp)
            String card = confirmationCardText(p.name)
            KBase.verifyContains(card, 'Checked in successfully', 'override confirmation')
            clickNextCheckin(p.name)
            Map data = patientData(p.id)
            KBase.verifyEqual(data.sessionBalance, 2, 'override decrements balance to 2')
            KBase.verifyEqual(data.attendanceHistory.size(), 1, 'override writes one attendance')
            KBase.verifyEqual(data.attendanceHistory[0].overrideReason, reason, 'attendance overrideReason')
            KBase.verifyEqual(data.attendanceHistory[0].method, 'manual', 'override keeps manual method')
            List logs = auditLogs()
            def mine = logs.findAll { it.reason == ('Override: ' + reason) }
            KBase.verifyEqual(mine.size(), 1, 'one override audit log')
            KBase.verifyEqual(mine[0].actionType, 'MANUAL_CHECKIN', 'audit actionType')
            KBase.verifyEqual(mine[0].outcome, 'SUCCESS', 'audit outcome')
            KBase.verifyEqual(mine[0].metadata.conditions, ['on_hold'], 'audit conditions')
            KBase.verifyEqual(mine[0].metadata.attendanceId, data.attendanceHistory[0]._id, 'audit attendanceId')
        })
    }

    static void kat15() {
        WebUI.comment('After a seeded attendance and the 5s guard, daily/weekly/monthly limit warnings all render; override succeeds and audit records all three conditions.')
        List<String> patients = []
        withCleanup(patients, [], {
            Map p = KBase.createPatient([name: KBase.uniqueName('KAT CI Limits'), maxSessionsPerDay: 1, maxSessionsPerWeek: 1, maxSessionsPerMonth: 1])
            patients.add(p.id)
            KBase.resetBalance(p.id, 4)
            Map seeded = KBase.checkInApi(p.id, 'manual')
            KBase.verifyEqual(seeded.status, 200, 'seeded check-in HTTP status')
            KBase.verifyEqual(seeded.data?.status, 'success', 'seeded check-in success')
            Map seededAtt = seeded.data.attendance
            openCheckinAs('receptionist')
            waitGuardExpired(tsMillis(seededAtt.timestamp))
            manualSelect(p.phone, p.name)
            String text = waitDialogWithText(['Override Required', 'Daily limit reached', 'Weekly limit reached', 'Monthly limit reached'], 'combined limit warnings')
            KBase.verifyContains(text, 'Daily limit reached', 'daily warning badge')
            String reason = 'S2 KAT-15 limits override ' + KBase.uniqueName('r')
            String confirmXp = "//dialog[@open]//button[normalize-space()='Confirm Check-in']"
            setInputJs('dialog[open] textarea', reason)
            KBase.waitUntil({ !xpDisabled(confirmXp) }, 5, 'Confirm enabled')
            KBase.jsClickXp(confirmXp)
            String card = confirmationCardText(p.name)
            KBase.verifyContains(card, 'Checked in successfully', 'override confirmation')
            clickNextCheckin(p.name)
            Map data = patientData(p.id)
            KBase.verifyEqual(data.sessionBalance, 2, '4 -> 3 seeded -> 2 after override')
            KBase.verifyEqual(data.attendanceHistory.size(), 2, 'two attendance records')
            def latest = data.attendanceHistory.find { it._id != seededAtt._id }
            KBase.verify(latest != null, 'override attendance exists')
            KBase.verifyEqual(latest.overrideReason, reason, 'override reason recorded')
            List logs = auditLogs()
            def mine = logs.findAll { it.reason == ('Override: ' + reason) }
            KBase.verifyEqual(mine.size(), 1, 'one override audit log')
            List conditions = mine[0].metadata.conditions.collect { it.toString() }.sort()
            KBase.verifyEqual(conditions, ['daily_limit', 'monthly_limit', 'weekly_limit'], 'all three limit conditions audited')
            KBase.verifyEqual(mine[0].metadata.attendanceId, latest._id, 'audit attendanceId matches override')
        })
    }

    static void kat16() {
        WebUI.comment('UI check-in inside the 5s window of a fresh attendance returns duplicate success without decrement; after 5.3s the next UI check-in creates a new attendance and decrements.')
        List<String> patients = []
        withCleanup(patients, [], {
            Map p = KBase.createPatient([name: KBase.uniqueName('KAT CI Dup'), maxSessionsPerDay: 2, maxSessionsPerWeek: 5, maxSessionsPerMonth: 10])
            patients.add(p.id)
            KBase.resetBalance(p.id, 3)
            openCheckinAs('receptionist')
            manualTab()
            setInputJs('#search-patient', p.phone)
            waitManualResult(p.name)
            Map first = KBase.checkInApi(p.id, 'manual')
            KBase.verifyEqual(first.status, 200, 'first check-in HTTP status')
            KBase.verifyEqual(first.data?.status, 'success', 'first check-in success')
            KBase.verifyEqual(first.data?.patient?.sessionBalance, 2, 'first check-in balance 2')
            Map firstAtt = first.data.attendance
            String card = openConfirmation(p.phone, p.name)
            KBase.verifyContains(card, 'Checked in successfully', 'duplicate confirmation message')
            KBase.verify(hasStandaloneNumber(card, '2'), 'duplicate confirmation shows unchanged balance 2: ' + card)
            clickNextCheckin(p.name)
            Map during = patientData(p.id)
            KBase.verifyEqual(during.sessionBalance, 2, 'duplicate did not decrement balance')
            KBase.verifyEqual(during.attendanceHistory.size(), 1, 'duplicate added no attendance')
            KBase.verifyEqual(during.attendanceHistory[0]._id, firstAtt._id, 'duplicate returns first attendance')
            waitGuardExpired(tsMillis(firstAtt.timestamp))
            card = openConfirmation(p.phone, p.name)
            KBase.verifyContains(card, 'Checked in successfully', 'post-guard confirmation message')
            KBase.verify(hasStandaloneNumber(card, '1'), 'post-guard confirmation shows balance 1: ' + card)
            clickNextCheckin(p.name)
            Map after = patientData(p.id)
            KBase.verifyEqual(after.sessionBalance, 1, 'post-guard balance 1')
            KBase.verifyEqual(after.attendanceHistory.size(), 2, 'post-guard second attendance')
            KBase.verify(after.attendanceHistory[0]._id != firstAtt._id, 'new attendance id differs from first')
            KBase.verify(after.attendanceHistory.any { it._id == firstAtt._id }, 'first attendance remains in history')
        })
    }

    static void kat17() {
        WebUI.comment('Admin check-in for a patient with a clinical note opens the Clinical Requirements modal; Proceed closes it and the confirmation card shows.')
        List<String> patients = []
        withCleanup(patients, [], {
            Map p = KBase.createPatient([name: KBase.uniqueName('KAT CI Clinical'), maxSessionsPerDay: 2, maxSessionsPerWeek: 5, maxSessionsPerMonth: 10])
            patients.add(p.id)
            KBase.resetBalance(p.id, 2)
            String noteBody = 'S2 KAT-17 clinical note ' + KBase.uniqueName('n')
            KBase.addClinicalNote(p.id, noteBody, 'warning')
            openCheckinAs('admin')
            manualSelect(p.phone, p.name)
            String text = waitDialogWithText(['Clinical Requirements', 'Clinical Notes', noteBody, 'Ready to proceed to session'], 'clinical modal')
            KBase.verifyContains(text, 'Clinical Notes', 'clinical notes section')
            String proceedXp = "//dialog[@open]//button[normalize-space()='Proceed to Session']"
            KBase.verifyEqual(xpDisabled(proceedXp), false, 'Proceed enabled without unread doctor notes')
            KBase.jsClickXp(proceedXp)
            KBase.waitGoneCss('dialog[open]')
            String card = confirmationCardText(p.name)
            KBase.verifyContains(card, 'Checked in successfully', 'confirmation after clinical modal')
            clickNextCheckin(p.name)
            Map data = patientData(p.id)
            KBase.verifyEqual(data.sessionBalance, 1, 'balance decremented to 1')
            KBase.verifyEqual(data.attendanceHistory.size(), 1, 'one attendance recorded')
        })
    }

    static void kat18() {
        WebUI.comment('Unread doctor note blocks admin check-in and disables Proceed; Acknowledge enables Proceed, and re-selecting the patient then checks in successfully without reopening the modal before Next Check-in.')
        List<String> patients = []
        withCleanup(patients, [], {
            Map p = KBase.createPatient([name: KBase.uniqueName('KAT CI Note'), maxSessionsPerDay: 2, maxSessionsPerWeek: 5, maxSessionsPerMonth: 10])
            patients.add(p.id)
            KBase.resetBalance(p.id, 2)
            String noteBody = 'S2 KAT-18 doctor note ' + KBase.uniqueName('n')
            KBase.addDoctorVisit(p.id, noteBody, 'Orthopedist')
            openCheckinAs('admin')
            manualSelect(p.phone, p.name)
            String text = waitDialogWithText(['Clinical Requirements', noteBody, 'Action Required', 'Acknowledge all required notes to proceed'], 'clinical block modal')
            String proceedXp = "//dialog[@open]//button[normalize-space()='Proceed to Session']"
            KBase.verifyEqual(xpDisabled(proceedXp), true, 'Proceed disabled while doctor note unread')
            Map blocked = patientData(p.id)
            KBase.verifyEqual(blocked.sessionBalance, 2, 'blocked check-in keeps balance 2')
            KBase.verifyEqual(blocked.attendanceHistory.size(), 0, 'blocked check-in adds no attendance')
            KBase.jsClickXp("//dialog[@open]//button[normalize-space()='Acknowledge']")
            KBase.waitUntil({
                String t = dialogText()
                return t.contains('Acknowledged') && t.contains('Ready to proceed to session')
            }, 10, 'doctor note acknowledged in modal')
            KBase.verifyEqual(xpDisabled(proceedXp), false, 'Proceed enabled after acknowledgment')
            KBase.jsClickXp(proceedXp)
            KBase.waitGoneCss('dialog[open]')
            manualSelect(p.phone, p.name)
            String card = confirmationCardText(p.name)
            KBase.verifyContains(card, 'Checked in successfully', 'confirmation after acknowledgment')
            KBase.verifyEqual(KBase.countCss('dialog[open]'), 0, 'clinical modal stays closed until Next Check-in resets session flag')
            clickNextCheckin(p.name)
            Map data = patientData(p.id)
            KBase.verifyEqual(data.sessionBalance, 1, 'check-in after acknowledgment decrements to 1')
            KBase.verifyEqual(data.attendanceHistory.size(), 1, 'one attendance recorded')
            def note = (data.doctorVisitNotes ?: []).find { it.body == noteBody }
            KBase.verify(note != null, 'doctor note exists on profile')
            KBase.verifyEqual(note.acknowledged, true, 'doctor note acknowledged on server')
        })
    }

    static void kat19() {
        WebUI.comment('Malformed and unknown patient IDs entered in the QR ID field show the Error modal; Retry closes it and resets the page to idle.')
        List<String> patients = []
        withCleanup(patients, [], {
            openCheckinAs('receptionist')
            qrCheckIn('not-an-objectid')
            String text = waitDialogWithText(['Error', 'Cast to ObjectId failed'], 'malformed patient id error modal')
            KBase.verifyContains(text, 'Error', 'error modal title')
            KBase.jsClickXp("//dialog[@open]//button[normalize-space()='Retry']")
            KBase.waitGoneCss('dialog[open]')
            qrCheckIn('000000000000000000000000')
            text = waitDialogWithText(['Error', 'Patient not found'], 'unknown patient error modal')
            KBase.verifyContains(text, 'Patient not found', 'unknown patient message')
            KBase.jsClickXp("//dialog[@open]//button[normalize-space()='Retry']")
            KBase.waitGoneCss('dialog[open]')
            KBase.waitXpVisible("//input[@placeholder='Patient ID (e.g. PT-2024-0841)']")
        })
    }

    static void kat20() {
        WebUI.comment('Below the daily limit after the 5s guard window, a UI check-in succeeds directly with no warning dialog and decrements balance 2 -> 1.')
        List<String> patients = []
        withCleanup(patients, [], {
            Map p = KBase.createPatient([name: KBase.uniqueName('KAT CI Below'), maxSessionsPerDay: 2, maxSessionsPerWeek: 5, maxSessionsPerMonth: 10])
            patients.add(p.id)
            KBase.resetBalance(p.id, 3)
            Map seeded = KBase.checkInApi(p.id, 'manual')
            KBase.verifyEqual(seeded.status, 200, 'seeded check-in HTTP status')
            KBase.verifyEqual(seeded.data?.status, 'success', 'seeded check-in success')
            KBase.verifyEqual(seeded.data?.patient?.sessionBalance, 2, 'seeded check-in balance 2')
            openCheckinAs('receptionist')
            waitGuardExpired(tsMillis(seeded.data.attendance.timestamp))
            manualSelect(p.phone, p.name)
            String card = confirmationCardText(p.name)
            KBase.verifyContains(card, 'Checked in successfully', 'below-limit confirmation message')
            KBase.verify(hasStandaloneNumber(card, '1'), 'below-limit card shows balance 1: ' + card)
            KBase.verifyEqual(KBase.countCss('dialog[open]'), 0, 'no warning or block dialog below limit')
            clickNextCheckin(p.name)
            Map data = patientData(p.id)
            KBase.verifyEqual(data.sessionBalance, 1, 'balance 1 after second session')
            KBase.verifyEqual(data.attendanceHistory.size(), 2, 'two attendance records')
            KBase.verify(data.attendanceHistory[0].overrideReason == null, 'no override reason for below-limit check-in')
            KBase.verifyEqual(data.attendanceHistory[0].method, 'manual', 'manual method recorded')
        })
    }
}
