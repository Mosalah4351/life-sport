package lifesport

import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import groovy.json.JsonSlurper
import java.net.URLEncoder
import static lifesport.KBase.*

/**
 * S3 (Lina) — Katalon WebUI cases (mirrors the 20 S3 Selenium cases).
 * S3-M1 Patient Registration & Validation: S3-KAT-01..10
 * S3-M2 Patient Search & Status Filtering: S3-KAT-11..20
 */
class S3Cases {

    static void run(String id) {
        KBase.caseRun(id) {
            switch (id) {
                case 'S3-KAT-01': kat01(); break
                case 'S3-KAT-02': kat02(); break
                case 'S3-KAT-03': kat03(); break
                case 'S3-KAT-04': kat04(); break
                case 'S3-KAT-05': kat05(); break
                case 'S3-KAT-06': kat06(); break
                case 'S3-KAT-07': kat07(); break
                case 'S3-KAT-08': kat08(); break
                case 'S3-KAT-09': kat09(); break
                case 'S3-KAT-10': kat10(); break
                case 'S3-KAT-11': kat11(); break
                case 'S3-KAT-12': kat12(); break
                case 'S3-KAT-13': kat13(); break
                case 'S3-KAT-14': kat14(); break
                case 'S3-KAT-15': kat15(); break
                case 'S3-KAT-16': kat16(); break
                case 'S3-KAT-17': kat17(); break
                case 'S3-KAT-18': kat18(); break
                case 'S3-KAT-19': kat19(); break
                case 'S3-KAT-20': kat20(); break
                default: throw new IllegalArgumentException('Unknown case id: ' + id)
            }
        }
    }

    // ------------------------------------------------------------------
    // Local helpers — registration
    // ------------------------------------------------------------------
    private static void openRegistration() {
        KBase.openWithSession('admin', '/dashboard/patients/new')
        KBase.waitVisible('#input-name')
        KBase.verifyEqual(KBase.currentPath(), '/dashboard/patients/new', 'registration route')
    }

    private static void fillRegistration(Map d) {
        if (d.containsKey('name')) KBase.setCss('#input-name', d.name as String)
        if (d.containsKey('phone')) KBase.setCss('#input-phone', d.phone as String)
        if (d.containsKey('password')) KBase.setCss('#input-password', d.password as String)
        if (d.containsKey('selfPayPrice')) KBase.setCss('#input-self-pay', d.selfPayPrice as String)
        if (d.containsKey('age')) KBase.setCss('#input-age', d.age as String)
        if (d.containsKey('job')) KBase.setCss('#input-job', d.job as String)
        if (d.containsKey('address')) KBase.setCss('#input-address', d.address as String)
        if (d.containsKey('referringDoctor')) KBase.setCss('#input-referring-doctor', d.referringDoctor as String)
        if (d.containsKey('injuryDescription')) KBase.setCss('#input-injury', d.injuryDescription as String)
        if (d.containsKey('maxSessionsPerDay')) KBase.setCss('#input-max-day', d.maxSessionsPerDay as String)
        if (d.containsKey('maxSessionsPerWeek')) KBase.setCss('#input-max-week', d.maxSessionsPerWeek as String)
        if (d.containsKey('maxSessionsPerMonth')) KBase.setCss('#input-max-month', d.maxSessionsPerMonth as String)
        if (d.days) {
            (d.days as List).each { Object day ->
                KBase.waitVisible('#day-' + day)
                KBase.jsClickCss('#day-' + day)
            }
        }
    }

    private static void submitRegistration() {
        KBase.clickCss('#btn-submit-registration')
    }

    private static void waitValidationError(String inputId, String expected) {
        KBase.waitVisible('#' + inputId + '-error')
        KBase.waitUntil({ KBase.textCss('#' + inputId + '-error') == expected }, WAIT_SEC, inputId + '-error = ' + expected)
    }

    private static void waitErrorGone(String inputId) {
        KBase.waitGoneCss('#' + inputId + '-error')
    }

    private static void waitProfile(String expectedName) {
        KBase.waitUntil({
            String path = KBase.currentPath()
            return path ==~ /^\/dashboard\/patients\/[a-f0-9]{24}$/
        }, 20, 'navigate to patient profile')
        KBase.waitUntil({ KBase.textCss('h1') == expectedName }, 20, 'profile h1 shows patient name')
    }

    private static void verifyQr300() {
        KBase.waitVisible('#patient-qr-image')
        KBase.waitUntil({
            KBase.jsGet("return (function(){var img=document.getElementById('patient-qr-image'); return !!img && img.complete && img.naturalWidth > 0;})()") == 'true'
        }, WAIT_SEC, 'QR image loaded')
        KBase.verifyEqual(KBase.jsGet("return String(document.getElementById('patient-qr-image').naturalWidth)"), '300', 'QR natural width')
        KBase.verifyEqual(KBase.jsGet("return String(document.getElementById('patient-qr-image').naturalHeight)"), '300', 'QR natural height')
        KBase.verifyEqual(KBase.jsGet("return document.getElementById('patient-qr-image').getAttribute('src').slice(0,22)"), 'data:image/png;base64,', 'QR PNG data URL')
    }

    private static Map lookupByPhone(String phone) {
        Map res = KBase.api('GET', '/patients?search=' + URLEncoder.encode(phone, 'UTF-8'), KBase.tokenFor('admin').token)
        if (res.status != 200) throw new RuntimeException("lookupByPhone failed: ${res.status} ${res.raw}")
        return (res.data ?: []).find { it.phone == phone }
    }

    private static int countPatientsByPhone(String phone) {
        Map res = KBase.api('GET', '/patients?search=' + URLEncoder.encode(phone, 'UTF-8'), KBase.tokenFor('admin').token)
        if (res.status != 200) throw new RuntimeException("countPatientsByPhone failed: ${res.status} ${res.raw}")
        return (res.data ?: []).findAll { it.phone == phone }.size()
    }

    // ------------------------------------------------------------------
    // Local helpers — patients list / search
    // ------------------------------------------------------------------
    private static void openPatientsList() {
        KBase.openWithSession('admin', '/dashboard/patients')
        KBase.waitVisible('#input-patient-search')
        KBase.waitUntil({ KBase.textCss('h1') == 'Patients' }, 20, 'Patients heading')
        KBase.waitUntil({ rowCells().size() > 0 }, 20, 'patients table rows')
    }

    /** Desktop table rows as lists of trimmed cell texts (table only exists in the md:block layout). */
    private static List<List<String>> rowCells() {
        String json = KBase.jsGet("return JSON.stringify(Array.from(document.querySelectorAll('table tbody tr')).map(function(tr){return Array.from(tr.querySelectorAll('td')).map(function(td){return (td.innerText || '').trim();});}))")
        if (!json) return []
        List parsed = new JsonSlurper().parseText(json) as List
        return parsed.collect { Object row -> ((List) row).collect { Object cell -> cell == null ? '' : cell.toString() } }
    }

    private static int rowCount() {
        return ((KBase.jsGet("return String(document.querySelectorAll('table tbody tr').length)") ?: '0') as int)
    }

    private static List<String> ourRow(List<List<String>> cells, Map fixture) {
        String name = fixture.name as String
        return cells.find { row -> row && row[0].contains(name) }
    }

    private static void waitRows(Closure<Boolean> predicate, String message, int timeoutSec = WAIT_SEC) {
        KBase.waitUntil({ predicate.call(rowCells()) }, timeoutSec, message)
    }

    private static void typeSearch(String value) {
        KBase.setCss('#input-patient-search', value)
        KBase.waitUntil({ (KBase.jsGet("return document.getElementById('input-patient-search').value") ?: '') == value }, WAIT_SEC, 'search input holds value')
    }

    private static void clickFilter(String tab) {
        String xpath = "//button[normalize-space()='" + tab + "']"
        KBase.waitXpVisible(xpath)
        KBase.jsClickXp(xpath)
    }

    private static void waitEmptySearch() {
        KBase.waitUntil({ rowCount() == 0 && KBase.bodyText().contains('No patients match your search') }, WAIT_SEC, 'empty search state')
    }

    private static Map createSearchFixtures() {
        String tag = 'S3QK' + (System.currentTimeMillis() % 100000000L)
        Map fA = KBase.createPatient([name: tag + ' Alpha', age: 31, job: 'Accountant', address: 'Cairo', referringDoctor: 'Dr. S3 Therapist', injuryDescription: 'S3 knee injury', selfPayPrice: 200])
        Map fB = KBase.createPatient([name: tag + ' Bravo', age: 28, selfPayPrice: 150])
        Map fC = KBase.createPatient([name: tag + ' Charlie', age: 35, selfPayPrice: 175])
        Map fD = KBase.createPatient([name: tag + ' Echo', age: 40, selfPayPrice: 160])
        KBase.setPatientStatus(fB.id as String, 'on_hold')
        KBase.setPatientStatus(fC.id as String, 'discharged')
        return [tag: tag, fA: fA, fB: fB, fC: fC, fD: fD]
    }

    // ------------------------------------------------------------------
    // S3-M1 — Patient Registration & Validation (S3-KAT-01..10)
    // ------------------------------------------------------------------
    static void kat01() {
        WebUI.comment('S3-M1: Registration page renders profile, billing and schedule sections with company/self-pay toggle.')
        openRegistration()
        KBase.verifyEqual(KBase.textCss('h1'), 'Register Patient', 'registration heading')
        ['input-name', 'input-phone', 'input-password', 'input-age', 'input-job', 'input-address', 'input-referring-doctor', 'input-injury', 'select-company'].each { String fieldId ->
            KBase.waitVisible('#' + fieldId)
            KBase.verify(KBase.existsCss('#' + fieldId), fieldId + ' should be visible')
        }
        KBase.verifyEqual(KBase.jsGet("return document.getElementById('select-company').value"), '', 'company defaults to No Company')
        KBase.verify(KBase.existsCss('#input-self-pay'), 'self-pay input visible by default')
        KBase.verify(!KBase.existsCss('#select-contract'), 'contract select hidden without a company')
        ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].each { String day ->
            KBase.waitVisible('#day-' + day)
            KBase.verify(KBase.existsCss('#day-' + day), 'day pill ' + day)
        }
        KBase.waitVisible('#input-max-day')
        KBase.waitVisible('#input-max-week')
        KBase.waitVisible('#input-max-month')
        KBase.waitVisible('#btn-submit-registration')

        // Company selected -> contract selector replaces self-pay; back to No Company restores self-pay
        Map companies = KBase.api('GET', '/companies', KBase.tokenFor('admin').token)
        KBase.verify(companies.status == 200 && companies.data && companies.data.size() > 0, 'seed companies available')
        String companyId = companies.data[0]._id as String
        KBase.waitUntil({ ((KBase.jsGet("return String(document.querySelectorAll('#select-company option').length)") ?: '0') as int) > 1 }, WAIT_SEC, 'company options loaded')
        KBase.selectCss('#select-company', companyId)
        KBase.waitVisible('#select-contract')
        KBase.waitGoneCss('#input-self-pay')

        KBase.selectCss('#select-company', '')
        KBase.waitVisible('#input-self-pay')
        KBase.waitGoneCss('#select-contract')
    }

    static void kat02() {
        WebUI.comment('S3-M1: Empty submit shows Required/Invalid phone/Min 8 characters/Required errors and stays on page.')
        openRegistration()
        submitRegistration()
        waitValidationError('input-name', 'Required')
        waitValidationError('input-phone', 'Invalid phone')
        waitValidationError('input-password', 'Min 8 characters')
        waitValidationError('input-self-pay', 'Required')
        KBase.verifyEqual(KBase.attrCss('#input-name', 'aria-invalid'), 'true', 'name aria-invalid')
        KBase.verifyEqual(KBase.attrCss('#input-phone', 'aria-invalid'), 'true', 'phone aria-invalid')
        KBase.verifyEqual(KBase.attrCss('#input-password', 'aria-invalid'), 'true', 'password aria-invalid')
        KBase.verifyEqual(KBase.currentPath(), '/dashboard/patients/new', 'stays on registration page')
    }

    static void kat03() {
        WebUI.comment('S3-M1: UI phone regex rejects short, wrong-prefix, +20 international and spaced formats.')
        openRegistration()
        fillRegistration([name: 'S3 UI Phone Check', password: 'Patient@123', selfPayPrice: '100'])
        KBase.setCss('#input-phone', '0101234567')
        submitRegistration()
        waitValidationError('input-phone', 'Invalid phone')

        ['01612345678', '+201012345678', '010 1234 5678'].each { String bad ->
            KBase.setCss('#input-phone', KBase.uniquePhone('010'))
            waitErrorGone('input-phone')
            KBase.setCss('#input-phone', bad)
            submitRegistration()
            waitValidationError('input-phone', 'Invalid phone')
            KBase.verifyEqual(KBase.currentPath(), '/dashboard/patients/new', 'invalid phone ' + bad + ' stays on page')
        }
        // Positive control: a valid local phone clears the error without submitting
        KBase.setCss('#input-phone', KBase.uniquePhone('011'))
        waitErrorGone('input-phone')
        KBase.verifyEqual(KBase.currentPath(), '/dashboard/patients/new', 'valid phone clears error, still on form')
    }

    static void kat04() {
        WebUI.comment('S3-M1: Password BVA - 7 characters rejected with Min 8 characters, 8 characters accepted and logs in.')
        String name = KBase.uniqueName('S3 UI Pw BVA')
        String phone = KBase.uniquePhone('012')
        openRegistration()
        fillRegistration([name: name, phone: phone, password: '1234567', selfPayPrice: '120'])
        submitRegistration()
        waitValidationError('input-password', 'Min 8 characters')
        KBase.verifyEqual(KBase.currentPath(), '/dashboard/patients/new', '7-char password stays on form')
        KBase.verify(lookupByPhone(phone) == null, 'patient must not be created with 7-char password')

        KBase.setCss('#input-password', '12345678')
        waitErrorGone('input-password')
        submitRegistration()
        waitProfile(name)

        Map saved = lookupByPhone(phone)
        KBase.verify(saved != null, 'patient persisted after 8-char password submit')
        KBase.verifyEqual(saved.status, 'active', 'new patient active')
        Map login = KBase.api('POST', '/auth/login', null, [phone: phone, password: '12345678'])
        KBase.verifyEqual(login.status, 200, '8-character password authenticates')
        KBase.verifyEqual(login.data.user.role, 'patient', 'logged-in role patient')
    }

    static void kat05() {
        WebUI.comment('S3-M1: Full registration navigates to profile with 300px QR, default active status and persisted fields.')
        String name = KBase.uniqueName('S3 UI Full')
        String phone = KBase.uniquePhone('010')
        openRegistration()
        fillRegistration([
            name: name, phone: phone, password: 'Patient@123',
            age: '34', job: 'Engineer', address: 'Giza', referringDoctor: 'Dr. S3', injuryDescription: 'Lower back pain',
            selfPayPrice: '250', days: ['Saturday', 'Monday', 'Wednesday'],
            maxSessionsPerDay: '2', maxSessionsPerWeek: '6', maxSessionsPerMonth: '20'
        ])
        submitRegistration()
        waitProfile(name)
        verifyQr300()
        KBase.waitVisible('#select-status')
        KBase.verifyEqual(KBase.jsGet("return document.getElementById('select-status').value"), 'active', 'new patient status defaults to active')

        Map saved = lookupByPhone(phone)
        KBase.verify(saved != null, 'registered patient exists via API')
        KBase.verifyEqual(saved.name, name, 'saved name')
        KBase.verifyEqual(saved.age, 34, 'saved age')
        KBase.verifyEqual(saved.job, 'Engineer', 'saved job')
        KBase.verifyEqual(saved.address, 'Giza', 'saved address')
        KBase.verifyEqual(saved.referringDoctor, 'Dr. S3', 'saved referringDoctor')
        KBase.verifyEqual(saved.injuryDescription, 'Lower back pain', 'saved injuryDescription')
        KBase.verifyEqual(saved.selfPayPrice, 250, 'saved selfPayPrice')
        KBase.verifyEqual(saved.weeklySchedule, ['Saturday', 'Monday', 'Wednesday'], 'saved weeklySchedule')
        KBase.verifyEqual(saved.maxSessionsPerDay, 2, 'saved max/day')
        KBase.verifyEqual(saved.maxSessionsPerWeek, 6, 'saved max/week')
        KBase.verifyEqual(saved.maxSessionsPerMonth, 20, 'saved max/month')
        KBase.verifyEqual(saved.status, 'active', 'saved status active')
        KBase.verifyEqual(saved.sessionBalance, 0, 'saved sessionBalance')
        KBase.verifyEqual(saved.balanceAlert, 'critical', 'saved balanceAlert critical')
    }

    static void kat06() {
        WebUI.comment('S3-M1: Minimal required-only registration succeeds with server defaults.')
        String name = KBase.uniqueName('S3 UI Minimal')
        String phone = KBase.uniquePhone('015')
        openRegistration()
        fillRegistration([name: name, phone: phone, password: 'Patient@123', selfPayPrice: '150'])
        submitRegistration()
        waitProfile(name)
        KBase.waitVisible('#select-status')
        KBase.verifyEqual(KBase.jsGet("return document.getElementById('select-status').value"), 'active', 'default active status')
        verifyQr300()

        Map saved = lookupByPhone(phone)
        KBase.verify(saved != null, 'minimal patient exists via API')
        KBase.verify(saved.age == null, 'age default null')
        KBase.verify(saved.job == null, 'job default null')
        KBase.verify(saved.address == null, 'address default null')
        KBase.verify(saved.referringDoctor == null, 'referringDoctor default null')
        KBase.verify(saved.injuryDescription == null, 'injuryDescription default null')
        KBase.verifyEqual(saved.selfPayPrice, 150, 'self pay saved')
        KBase.verify(saved.weeklySchedule == [], 'weeklySchedule default empty')
        KBase.verify(saved.maxSessionsPerDay == null, 'max/day default null')
        KBase.verify(saved.maxSessionsPerWeek == null, 'max/week default null')
        KBase.verify(saved.maxSessionsPerMonth == null, 'max/month default null')
        KBase.verifyEqual(saved.sessionBalance, 0, 'sessionBalance 0')
        KBase.verifyEqual(saved.status, 'active', 'status active')
    }

    static void kat07() {
        WebUI.comment('S3-M1: Day pills toggle correctly and minimum session limits 1/1/1 are accepted.')
        String name = KBase.uniqueName('S3 UI Schedule')
        String phone = KBase.uniquePhone('011')
        openRegistration()
        fillRegistration([name: name, phone: phone, password: 'Patient@123', selfPayPrice: '100'])
        KBase.waitVisible('#day-Saturday')
        KBase.jsClickCss('#day-Saturday')
        KBase.waitUntil({ (KBase.attrCss('#day-Saturday', 'class') ?: '').contains('bg-primary-100') }, WAIT_SEC, 'Saturday selected')
        KBase.jsClickCss('#day-Monday')
        KBase.waitUntil({ (KBase.attrCss('#day-Monday', 'class') ?: '').contains('bg-primary-100') }, WAIT_SEC, 'Monday selected')
        KBase.jsClickCss('#day-Monday')
        KBase.waitUntil({ !(KBase.attrCss('#day-Monday', 'class') ?: '').contains('bg-primary-100') }, WAIT_SEC, 'Monday toggled off')
        KBase.jsClickCss('#day-Tuesday')
        KBase.jsClickCss('#day-Wednesday')
        KBase.waitUntil({
            String sat = KBase.attrCss('#day-Saturday', 'class') ?: ''
            String mon = KBase.attrCss('#day-Monday', 'class') ?: ''
            String tue = KBase.attrCss('#day-Tuesday', 'class') ?: ''
            String wed = KBase.attrCss('#day-Wednesday', 'class') ?: ''
            return sat.contains('bg-primary-100') && !mon.contains('bg-primary-100') && tue.contains('bg-primary-100') && wed.contains('bg-primary-100')
        }, WAIT_SEC, 'day pill selected styling reflects toggles')

        KBase.setCss('#input-max-day', '1')
        KBase.setCss('#input-max-week', '1')
        KBase.setCss('#input-max-month', '1')
        submitRegistration()
        waitProfile(name)

        Map saved = lookupByPhone(phone)
        KBase.verify(saved != null, 'scheduled patient exists via API')
        KBase.verifyEqual(saved.weeklySchedule, ['Saturday', 'Tuesday', 'Wednesday'], 'toggled schedule persisted')
        KBase.verifyEqual(saved.maxSessionsPerDay, 1, 'max/day min boundary 1')
        KBase.verifyEqual(saved.maxSessionsPerWeek, 1, 'max/week min boundary 1')
        KBase.verifyEqual(saved.maxSessionsPerMonth, 1, 'max/month min boundary 1')
    }

    static void kat08() {
        WebUI.comment('S3-M1: Native HTML5 min validation blocks negative self-pay and zero/negative limits before any API call.')
        String name = KBase.uniqueName('S3 UI NativeMin')
        String phone = KBase.uniquePhone('010')
        openRegistration()
        fillRegistration([name: name, phone: phone, password: 'Patient@123', selfPayPrice: '-1', maxSessionsPerDay: '0', maxSessionsPerWeek: '-1', maxSessionsPerMonth: '0'])

        String stateJson = KBase.jsGet("return JSON.stringify((function(){var sp=document.getElementById('input-self-pay');var d=document.getElementById('input-max-day');var w=document.getElementById('input-max-week');var m=document.getElementById('input-max-month');return {formValid: document.querySelector('form').checkValidity(), selfPayUnderflow: sp.validity.rangeUnderflow, dayUnderflow: d.validity.rangeUnderflow, weekUnderflow: w.validity.rangeUnderflow, monthUnderflow: m.validity.rangeUnderflow};})())")
        Map st = new JsonSlurper().parseText(stateJson)
        KBase.verify(st.formValid == false, 'form should be natively invalid')
        KBase.verify(st.selfPayUnderflow == true, 'self-pay -1 triggers rangeUnderflow')
        KBase.verify(st.dayUnderflow == true, 'max/day 0 triggers rangeUnderflow (min=1)')
        KBase.verify(st.weekUnderflow == true, 'max/week -1 triggers rangeUnderflow')
        KBase.verify(st.monthUnderflow == true, 'max/month 0 triggers rangeUnderflow')

        // Native constraint validation prevents the submit event, so no React error and no request
        KBase.js("window.__s3SubmitFired = 0; document.querySelector('form').addEventListener('submit', function(){ window.__s3SubmitFired += 1; }); return true;")
        submitRegistration()
        KBase.verifyEqual(KBase.jsGet('return String(window.__s3SubmitFired)'), '0', 'native validation suppresses submit event')
        KBase.verifyEqual(KBase.currentPath(), '/dashboard/patients/new', 'stays on registration form')
        KBase.verify(!KBase.existsCss('#input-self-pay-error'), 'no React error rendered for native validation')
        Map check = KBase.api('GET', '/patients/check-phone?phone=' + phone, KBase.tokenFor('admin').token)
        KBase.verifyEqual(check.status, 200, 'check-phone status')
        KBase.verifyEqual(check.data.duplicate, false, 'blocked submit must not create patient')
        KBase.verify(lookupByPhone(phone) == null, 'no patient row for blocked submit')

        // Valid boundaries: self-pay 0 is valid per min=0; limits 1/1/1 submit successfully
        KBase.setCss('#input-self-pay', '0')
        String zeroJson = KBase.jsGet("return JSON.stringify((function(){var el=document.getElementById('input-self-pay');return {underflow: el.validity.rangeUnderflow, valid: el.checkValidity()};})())")
        Map zero = new JsonSlurper().parseText(zeroJson)
        KBase.verify(zero.underflow == false, 'self-pay 0 is the valid minimum boundary')
        KBase.verify(zero.valid == true, 'self-pay 0 passes native validity')
        KBase.setCss('#input-self-pay', '100')
        KBase.setCss('#input-max-day', '1')
        KBase.setCss('#input-max-week', '1')
        KBase.setCss('#input-max-month', '1')
        submitRegistration()
        waitProfile(name)
        Map saved = lookupByPhone(phone)
        KBase.verify(saved != null, 'valid boundary submit creates patient')
        KBase.verifyEqual(saved.selfPayPrice, 100, 'self pay saved')
        KBase.verifyEqual(saved.maxSessionsPerDay, 1, 'max/day saved 1')
    }

    static void kat09() {
        WebUI.comment('S3-M1: Duplicate phone shows amber warning and Cancel dismisses it without creating a patient.')
        String existingPhone = '01112345678'
        openRegistration()
        fillRegistration([name: 'S3 UI Duplicate Cancel', phone: existingPhone, password: 'Patient@123', selfPayPrice: '100'])
        submitRegistration()
        KBase.waitText('Phone number already exists. Continue anyway?')
        KBase.waitVisible('#btn-confirm-duplicate')
        KBase.verifyEqual(KBase.textCss('#btn-confirm-duplicate'), 'Continue', 'warning Continue button label')
        String cancelXp = "//div[contains(@class,'bg-amber-50')]//button[normalize-space()='Cancel']"
        KBase.waitXpVisible(cancelXp)
        KBase.jsClickXp(cancelXp)
        KBase.waitNoText('Phone number already exists. Continue anyway?')
        KBase.verifyEqual(KBase.currentPath(), '/dashboard/patients/new', 'stays on registration page')
        KBase.verifyNotContains(KBase.bodyText(), 'E11000', 'cancel must not call the force endpoint')
        KBase.verifyEqual(countPatientsByPhone(existingPhone), 1, 'seed patient count unchanged')
    }

    static void kat10() {
        WebUI.comment('S3-M1: Confirmed duplicate Continue currently fails with E11000 duplicate key error (documented defect).')
        // DEFECT: POST /api/patients/force skips the app-level duplicate check but the
        // Patient/User unique phone index still rejects the insert, so the UI shows the raw Mongo error.
        String existingPhone = '01112345678'
        KBase.verifyEqual(countPatientsByPhone(existingPhone), 1, 'seed patient exists once before test')
        openRegistration()
        fillRegistration([name: 'S3 UI Duplicate Continue', phone: existingPhone, password: 'Patient@123', selfPayPrice: '100'])
        submitRegistration()
        KBase.waitText('Phone number already exists. Continue anyway?')
        KBase.waitVisible('#btn-confirm-duplicate')
        KBase.jsClickCss('#btn-confirm-duplicate')
        KBase.waitText('E11000 duplicate key error collection')
        String text = KBase.bodyText()
        KBase.verifyContains(text, 'E11000 duplicate key error collection', 'raw duplicate key error displayed')
        KBase.verify(text.contains('users') && text.contains('phone_1'), 'error references users.phone unique index')
        KBase.verifyEqual(KBase.currentPath(), '/dashboard/patients/new', 'stays on registration page')
        KBase.verifyEqual(countPatientsByPhone(existingPhone), 1, 'no duplicate patient created')
    }

    // ------------------------------------------------------------------
    // S3-M2 — Patient Search & Status Filtering (S3-KAT-11..20)
    // ------------------------------------------------------------------
    static void kat11() {
        WebUI.comment('S3-M2: Patients list renders controls/stats and our fixture row with all table columns.')
        Map fx = createSearchFixtures()
        openPatientsList()
        KBase.verifyEqual(KBase.textCss('h1'), 'Patients', 'Patients heading')
        KBase.verifyEqual(KBase.jsGet("return document.getElementById('input-patient-search').placeholder"), 'Search by name or phone…', 'search placeholder')
        ['All', 'Active', 'Inactive', 'Suspended'].each { String tab ->
            String xpath = "//button[normalize-space()='" + tab + "']"
            KBase.waitXpVisible(xpath)
            KBase.verify(KBase.existsXp(xpath), 'filter tab ' + tab)
        }
        String body = KBase.bodyText()
        KBase.verifyContains(body, 'Total Patients', 'Total Patients stat')
        KBase.verifyContains(body, 'Avg Sessions', 'Avg Sessions stat')
        KBase.waitVisible('#btn-register-patient')

        typeSearch(fx.tag as String)
        waitRows({ List<List<String>> cells -> cells.size() == 4 && ourRow(cells, fx.fA) != null }, 'four fixture rows rendered')
        List<List<String>> cells = rowCells()
        List<String> row = ourRow(cells, fx.fA)
        KBase.verify(row != null, 'Alpha fixture row missing')
        KBase.verifyEqual(row.size(), 8, 'desktop table has 8 columns')
        KBase.verifyContains(row[0], fx.fA.name as String, 'patient cell includes name')
        KBase.verifyContains(row[0], fx.fA.phone as String, 'patient cell includes phone')
        KBase.verify(row[1] ==~ /^PT-\d{4}-\d{4}$/, 'patient ID format PT-YYYY-NNNN')
        KBase.verifyEqual(row[2], '31', 'age column')
        KBase.verifyEqual(row[3], 'S3 knee injury', 'diagnosis column')
        KBase.verifyEqual(row[4], 'Dr. S3 Therapist', 'therapist column')
        KBase.verifyEqual(row[5], '0', 'sessions column')
        KBase.verifyEqual(row[6], 'Standard', 'plan column')
        KBase.verifyEqual(row[7], 'Active', 'status column')
        KBase.verifyEqual(ourRow(cells, fx.fB)[7], 'Suspended', 'Bravo suspended label')
        KBase.verifyEqual(ourRow(cells, fx.fC)[7], 'Inactive', 'Charlie inactive label')
        KBase.verifyEqual(ourRow(cells, fx.fD)[7], 'Active', 'Echo active label')
    }

    static void kat12() {
        WebUI.comment('S3-M2: Name search is case-insensitive substring.')
        Map fx = createSearchFixtures()
        String tag = fx.tag as String
        openPatientsList()
        typeSearch(tag.toLowerCase() + ' ALPHA')
        waitRows({ List<List<String>> cells -> cells.size() == 1 && ourRow(cells, fx.fA) != null }, 'single Alpha fixture returned')
        List<List<String>> only = rowCells()
        KBase.verifyEqual(only.size(), 1, 'one row for mixed-case substring search')
        KBase.verifyContains(only[0][0], fx.fA.name as String, 'row is Alpha')
        KBase.verify(ourRow(only, fx.fB) == null && ourRow(only, fx.fC) == null && ourRow(only, fx.fD) == null, 'other fixtures excluded')

        typeSearch(tag)
        waitRows({ List<List<String>> cells ->
            cells.size() == 4 && [fx.fA, fx.fB, fx.fC, fx.fD].every { Map f -> ourRow(cells, f) != null }
        }, 'tag search returns all four fixtures')
        List<List<String>> all = rowCells()
        KBase.verifyEqual(all.size(), 4, 'four fixture rows')
        KBase.verify(all.every { List<String> r -> r[0].contains(tag) }, 'every result contains the tag')
    }

    static void kat13() {
        WebUI.comment('S3-M2: Phone search matches full number and partial digits.')
        Map fx = createSearchFixtures()
        openPatientsList()
        typeSearch(fx.fB.phone as String)
        waitRows({ List<List<String>> cells -> cells.size() == 1 && ourRow(cells, fx.fB) != null }, 'full phone search returns Bravo only')
        List<List<String>> full = rowCells()
        KBase.verifyEqual(full.size(), 1, 'one row for full phone search')
        KBase.verifyContains(full[0][0], fx.fB.name as String, 'Bravo name present')
        KBase.verifyContains(full[0][0], fx.fB.phone as String, 'Bravo phone present')

        String partial = (fx.fC.phone as String).substring(1)
        typeSearch(partial)
        waitRows({ List<List<String>> cells -> cells.size() == 1 && ourRow(cells, fx.fC) != null }, 'partial phone search returns Charlie only')
        List<List<String>> part = rowCells()
        KBase.verifyEqual(part.size(), 1, 'one row for partial phone search')
        KBase.verifyContains(part[0][0], fx.fC.name as String, 'Charlie matched by phone fragment')
        KBase.verify(!part[0][0].contains(fx.fA.name as String), 'Charlie row is not Alpha')
    }

    static void kat14() {
        WebUI.comment('S3-M2: Regex metacharacters in search are treated literally.')
        Map fx = createSearchFixtures()
        String tag = fx.tag as String
        openPatientsList()
        typeSearch(tag)
        waitRows({ List<List<String>> cells -> cells.size() == 4 }, 'baseline tag search returns 4 fixtures')

        typeSearch('^' + tag)
        waitEmptySearch()
        KBase.verifyEqual(rowCount(), 0, 'anchored pattern yields no rows')

        typeSearch(tag)
        waitRows({ List<List<String>> cells -> cells.size() == 4 }, 'tag search restored four fixtures')

        typeSearch(tag + '.*')
        waitEmptySearch()
        KBase.verifyEqual(rowCount(), 0, 'wildcard pattern yields no rows')
    }

    static void kat15() {
        WebUI.comment('S3-M2: Search is not trimmed for whitespace and does not match non-name/phone fields.')
        Map fx = createSearchFixtures()
        String tag = fx.tag as String
        openPatientsList()
        typeSearch(' ' + tag)
        waitEmptySearch()

        typeSearch(tag + ' ')
        waitRows({ List<List<String>> cells ->
            cells.size() == 4 && [fx.fA, fx.fB, fx.fC, fx.fD].every { Map f -> ourRow(cells, f) != null }
        }, 'trailing-space search returns four fixtures')

        typeSearch('S3 knee injury')
        waitEmptySearch()
        typeSearch('Dr. S3 Therapist')
        waitEmptySearch()
        typeSearch('Accountant')
        waitEmptySearch()
    }

    static void kat16() {
        WebUI.comment('S3-M2: Active tab shows only active patients and includes our active fixtures.')
        Map fx = createSearchFixtures()
        openPatientsList()
        clickFilter('Active')
        waitRows({ List<List<String>> cells ->
            cells.size() > 0 &&
            cells.every { List<String> r -> r.size() >= 8 && r[7] == 'Active' } &&
            ourRow(cells, fx.fA) != null && ourRow(cells, fx.fD) != null &&
            ourRow(cells, fx.fB) == null && ourRow(cells, fx.fC) == null
        }, 'Active tab results correct')
    }

    static void kat17() {
        WebUI.comment('S3-M2: Suspended tab maps to on_hold and shows only suspended patients.')
        Map fx = createSearchFixtures()
        openPatientsList()
        clickFilter('Suspended')
        waitRows({ List<List<String>> cells ->
            cells.size() > 0 &&
            cells.every { List<String> r -> r.size() >= 8 && r[7] == 'Suspended' } &&
            ourRow(cells, fx.fB) != null &&
            ourRow(cells, fx.fA) == null && ourRow(cells, fx.fC) == null && ourRow(cells, fx.fD) == null
        }, 'Suspended tab results correct')
    }

    static void kat18() {
        WebUI.comment('S3-M2: Inactive tab maps to discharged and shows only inactive patients.')
        Map fx = createSearchFixtures()
        openPatientsList()
        clickFilter('Inactive')
        waitRows({ List<List<String>> cells ->
            cells.size() > 0 &&
            cells.every { List<String> r -> r.size() >= 8 && r[7] == 'Inactive' } &&
            ourRow(cells, fx.fC) != null &&
            ourRow(cells, fx.fA) == null && ourRow(cells, fx.fB) == null && ourRow(cells, fx.fD) == null
        }, 'Inactive tab results correct')
    }

    static void kat19() {
        WebUI.comment('S3-M2: Search text and status tab combine with AND semantics.')
        Map fx = createSearchFixtures()
        String tag = fx.tag as String
        openPatientsList()
        typeSearch(tag)
        waitRows({ List<List<String>> cells -> cells.size() == 4 }, 'tag search returns four fixtures')

        clickFilter('Active')
        waitRows({ List<List<String>> cells ->
            cells.size() == 2 &&
            cells.every { List<String> r -> r.size() >= 8 && r[7] == 'Active' } &&
            ourRow(cells, fx.fA) != null && ourRow(cells, fx.fD) != null
        }, 'tag + Active returns Alpha and Echo only')

        clickFilter('Suspended')
        waitRows({ List<List<String>> cells ->
            cells.size() == 1 && ourRow(cells, fx.fB) != null && cells[0][7] == 'Suspended'
        }, 'tag + Suspended returns Bravo only')

        clickFilter('Inactive')
        waitRows({ List<List<String>> cells ->
            cells.size() == 1 && ourRow(cells, fx.fC) != null && cells[0][7] == 'Inactive'
        }, 'tag + Inactive returns Charlie only')

        clickFilter('All')
        waitRows({ List<List<String>> cells -> cells.size() == 4 }, 'tag + All restores four fixtures')
    }

    static void kat20() {
        WebUI.comment('S3-M2: Unknown search shows empty state and the clear button resets the search.')
        Map fx = createSearchFixtures()
        String tag = fx.tag as String
        openPatientsList()
        typeSearch('zzz' + tag + 'zzz')
        waitEmptySearch()
        KBase.verifyEqual(rowCount(), 0, 'no rows for unknown search')
        KBase.verifyContains(KBase.bodyText(), 'No patients match your search', 'empty state message')

        KBase.waitVisible('div.relative.flex-1 > button')
        // Global toast alerts can overlay the top-right clear button; dispatch the click on the element itself.
        KBase.jsClickCss('div.relative.flex-1 > button')
        KBase.waitUntil({ (KBase.jsGet("return document.getElementById('input-patient-search').value") ?: '') == '' }, WAIT_SEC, 'clear button empties search input')
        waitRows({ List<List<String>> cells ->
            cells.size() > 0 && [fx.fA, fx.fB, fx.fC, fx.fD].every { Map f -> ourRow(cells, f) != null }
        }, 'clearing search restores fixture rows')
        KBase.waitNoText('No patients match your search')
    }
}
