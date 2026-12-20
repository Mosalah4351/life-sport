package lifesport

import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import groovy.json.JsonOutput
import org.openqa.selenium.Keys
import static lifesport.KBase.*

/**
 * S4 (Badr) — Katalon WebUI cases.
 * S4-M1 Clinical Notes Management: S4-KAT-01..10
 * S4-M2 Doctor Visit Notes & Acknowledgment Gate: S4-KAT-11..20
 *
 * Mirrors the 20 Selenium cases (tests/S4). Known product quirks/defects are asserted as current
 * actual behaviour and called out in the per-case comments:
 *  - whitespace-only clinical notes are accepted; Cancel retains note drafts
 *  - invalid treatment modality / zero duration fail silently (PUT 400, form stays open)
 *  - doctor visit card uppercases doctorType via CSS; untouched UI instructions submit ''
 *  - Proceed to Session only closes the clinical modal; the patient must be selected again to check in
 *  - receptionist check-in with unread doctor notes is silently blocked (no dialog/card/message)
 *  - manual search no-match renders the raw missing locale key common.no_results
 */
class S4Cases {

    private static final String CARD_NOTES = "//h2[normalize-space()='Clinical Notes']/ancestor::div[contains(@class,'bg-white')][1]"
    private static final String CARD_DOCTOR = "//h2[normalize-space()='Doctor Visit Notes']/ancestor::div[contains(@class,'bg-white')][1]"
    private static final String CARD_TREAT = "//h2[normalize-space()='Treatment Program']/ancestor::div[contains(@class,'bg-white')][1]"
    private static final String CONFIRM_CARD = "//div[contains(@class,'fixed') and contains(@class,'top-24')]"
    private static final String MANUAL_INPUT = '#search-patient'

    static void run(String id) {
        KBase.caseRun(id) {
            switch (id) {
                case 'S4-KAT-01': kat01(); break
                case 'S4-KAT-02': kat02(); break
                case 'S4-KAT-03': kat03(); break
                case 'S4-KAT-04': kat04(); break
                case 'S4-KAT-05': kat05(); break
                case 'S4-KAT-06': kat06(); break
                case 'S4-KAT-07': kat07(); break
                case 'S4-KAT-08': kat08(); break
                case 'S4-KAT-09': kat09(); break
                case 'S4-KAT-10': kat10(); break
                case 'S4-KAT-11': kat11(); break
                case 'S4-KAT-12': kat12(); break
                case 'S4-KAT-13': kat13(); break
                case 'S4-KAT-14': kat14(); break
                case 'S4-KAT-15': kat15(); break
                case 'S4-KAT-16': kat16(); break
                case 'S4-KAT-17': kat17(); break
                case 'S4-KAT-18': kat18(); break
                case 'S4-KAT-19': kat19(); break
                case 'S4-KAT-20': kat20(); break
                default: throw new IllegalArgumentException('Unknown case id: ' + id)
            }
        }
    }

    // ------------------------------------------------------------------
    // Local locator helpers (scoped to clinical cards / dialogs)
    // ------------------------------------------------------------------
    private static String notesToggle(String label) { CARD_NOTES + "//button[normalize-space()='" + label + "']" }
    private static String notesForm() { CARD_NOTES + "//form" }
    private static String notesSelect() { CARD_NOTES + "//form//select" }
    private static String notesTextarea() { CARD_NOTES + "//form//textarea" }
    private static String notesSave() { CARD_NOTES + "//form//button[@type='submit']" }
    private static String noteCards() { CARD_NOTES + "//div[contains(@class,'space-y-3')]/div" }
    private static String noteCard(int i) { "(" + CARD_NOTES + "//div[contains(@class,'space-y-3')]/div)[" + i + "]" }
    private static String noteBody(int i) { noteCard(i) + "//p" }
    private static String noteBadge(int i) { noteCard(i) + "//span[contains(@class,'rounded-full')]" }

    private static String doctorToggle(String label) { CARD_DOCTOR + "//button[normalize-space()='" + label + "']" }
    private static String doctorForm() { CARD_DOCTOR + "//form" }
    private static String doctorTypeInput() { "(" + CARD_DOCTOR + "//form//input[not(@disabled) and (not(@type) or @type='text')])[1]" }
    private static String doctorInstructionsInput() { "(" + CARD_DOCTOR + "//form//input[not(@disabled) and (not(@type) or @type='text')])[2]" }
    private static String doctorDateInput() { CARD_DOCTOR + "//form//input[@disabled]" }
    private static String doctorTextarea() { CARD_DOCTOR + "//form//textarea" }
    private static String doctorSave() { CARD_DOCTOR + "//form//button[@type='submit']" }
    private static String doctorCards() { CARD_DOCTOR + "//div[contains(@class,'space-y-4')]/div" }
    private static String doctorCard(int i) { "(" + CARD_DOCTOR + "//div[contains(@class,'space-y-4')]/div)[" + i + "]" }
    private static String doctorBadge(int i) { doctorCard(i) + "//span[contains(@class,'rounded-full')]" }

    private static String treatmentToggle(String label) { CARD_TREAT + "//button[normalize-space()='" + label + "']" }
    private static String treatmentAddRow() { CARD_TREAT + "//button[normalize-space()='+ Add Modality']" }
    private static String treatmentModalityInput(int i) { "(" + CARD_TREAT + "//input[@type='text'])[" + i + "]" }
    private static String treatmentDurationInput(int i) { "(" + CARD_TREAT + "//input[@type='number'])[" + i + "]" }
    private static String treatmentRemoveButton(int i) { "(" + CARD_TREAT + "//button[normalize-space()='✕'])[" + i + "]" }
    private static String treatmentRows() { CARD_TREAT + "//table//tbody/tr" }
    private static String treatmentRow(int i) { "(" + CARD_TREAT + "//table//tbody/tr)[" + i + "]" }

    private static String dialogButton(String label) { "//dialog[@open]//button[normalize-space()='" + label + "']" }

    // ------------------------------------------------------------------
    // Local interaction / wait helpers
    // ------------------------------------------------------------------
    private static Object xpEval(String xpath, String expr) {
        String q = JsonOutput.toJson(xpath)
        return WebUI.executeJavaScript("return (function(){var el=document.evaluate(" + q + ",document,null,XPathResult.FIRST_ORDERED_NODE_TYPE,null).singleNodeValue; if(!el) return null; return (" + expr + ");})()", null)
    }

    private static String xpValue(String xpath) {
        KBase.waitXpVisible(xpath)
        Object v = xpEval(xpath, "el.value == null ? '' : String(el.value)")
        return v == null ? '' : v.toString()
    }

    private static boolean xpEnabled(String xpath) {
        Object v = xpEval(xpath, "!el.disabled")
        return v != null && String.valueOf(v) == 'true'
    }

    private static void selectXp(String xpath, String value) {
        KBase.waitXpVisible(xpath)
        WebUI.selectOptionByValue(KBase.xp(xpath), value, false)
    }

    private static void clearAndTypeXp(String xpath, String value) {
        KBase.waitXpVisible(xpath)
        KBase.jsClickXp(xpath)
        WebUI.sendKeys(KBase.xp(xpath), Keys.chord(Keys.CONTROL, 'a'))
        WebUI.sendKeys(KBase.xp(xpath), Keys.BACK_SPACE.toString())
        if (value != null && value != '') WebUI.sendKeys(KBase.xp(xpath), value)
    }

    private static void clearAndTypeCss(String selector, String value) {
        KBase.waitVisible(selector)
        KBase.jsClickCss(selector)
        WebUI.sendKeys(KBase.css(selector), Keys.chord(Keys.CONTROL, 'a'))
        WebUI.sendKeys(KBase.css(selector), Keys.BACK_SPACE.toString())
        if (value != null && value != '') WebUI.sendKeys(KBase.css(selector), value)
    }

    private static void waitXpGone(String xpath, int timeout = 15) {
        boolean gone = WebUI.waitForElementNotPresent(KBase.xp(xpath), timeout)
        KBase.verify(gone, 'expected element to disappear: ' + xpath)
    }

    private static void waitXpCount(String xpath, int expected, String message) {
        KBase.waitUntil({ KBase.countXp(xpath) == expected }, 15, message)
        KBase.verifyEqual(KBase.countXp(xpath), expected, message)
    }

    private static int resourceCount(String predicateJs) {
        String js = "return performance.getEntriesByType('resource').filter(function(e){try{var p=new URL(e.name).pathname; return (" + predicateJs + ");}catch(err){return false;}}).length;"
        String v = KBase.jsGet(js)
        return v == null ? 0 : Integer.parseInt(v)
    }

    private static int lastResourceStatus(String predicateJs) {
        String js = "var list=performance.getEntriesByType('resource').filter(function(e){try{var p=new URL(e.name).pathname; return (" + predicateJs + ");}catch(err){return false;}}); if(!list.length) return 0; var st=list[list.length-1].responseStatus; return (st === undefined || st === null) ? -1 : st;"
        String v = KBase.jsGet(js)
        return v == null ? 0 : Integer.parseInt(v)
    }

    private static int checkinPostCount() { resourceCount("p === '/api/checkins'") }
    private static int sessionGetCount() { resourceCount("p.endsWith('/session')") }
    private static int notesPostCount() { resourceCount("p.endsWith('/notes')") }
    private static int doctorPostCount() { resourceCount("p.endsWith('/doctor-visits')") }
    private static int treatmentPutCount() { resourceCount("p.endsWith('/treatment')") }

    private static void waitResourceIncrease(Closure<Integer> counter, int previous, String label) {
        KBase.waitUntil({ ((Integer) counter.call()) > previous }, 15, label)
    }

    private static Map makePatient(String label, Object balance = 0) {
        Map p = KBase.createPatient([name: KBase.uniqueName(label)])
        if (balance != 0) KBase.resetBalance(p.id, balance)
        return p
    }

    private static void openPatientClinical(String patientId, String role = 'admin') {
        KBase.openWithSession(role, '/dashboard/patients/' + patientId)
        KBase.waitPath('/dashboard/patients/' + patientId)
        KBase.waitXpVisible(CARD_NOTES)
        KBase.waitXpVisible(CARD_DOCTOR)
        KBase.waitXpVisible(CARD_TREAT)
    }

    private static void openCheckinPage(String role = 'admin') {
        KBase.openWithSession(role, '/dashboard/checkins')
        KBase.waitPath('/dashboard/checkins')
        // Shared DB can hold active low-balance alert toasts from other runs; hide the unrelated fixed
        // toast container at runtime so its stack cannot intercept checkpoint clicks.
        KBase.js("document.querySelectorAll('[aria-live=\"assertive\"]').forEach(function(el){ el.style.display='none'; });")
        String manualTab = "//button[normalize-space()='Manual Search']"
        KBase.waitXpVisible(manualTab)
        KBase.jsClickXp(manualTab)
        KBase.waitVisible(MANUAL_INPUT)
    }

    private static void selectManualPatient(String phone) {
        KBase.waitVisible(MANUAL_INPUT)
        clearAndTypeCss(MANUAL_INPUT, '')
        KBase.waitUntil({ KBase.countCss('div.divide-y > button') == 0 }, 8, 'old manual search results cleared')
        clearAndTypeCss(MANUAL_INPUT, phone)
        String resultXp = "//div[contains(@class,'divide-y')]/button[.//p[contains(normalize-space(),'" + phone + "')]]"
        KBase.waitXpVisible(resultXp)
        KBase.jsClickXp(resultXp)
    }

    private static String waitDialogWithText(String text) {
        KBase.waitUntil({ KBase.existsCss('dialog[open]') && KBase.textCss('dialog[open]').contains(text) }, 15, "open dialog containing '" + text + "'")
        return KBase.textCss('dialog[open]')
    }

    private static void waitNoOpenDialog() {
        KBase.waitUntil({ KBase.countCss('dialog[open]') == 0 }, 10, 'no open dialog')
    }

    private static void waitConfirmationCard(String patientName) {
        KBase.waitUntil({
            KBase.existsXp(CONFIRM_CARD) &&
                KBase.textXp(CONFIRM_CARD).contains(patientName) &&
                KBase.textXp(CONFIRM_CARD).contains('Checked in successfully')
        }, 20, "confirmation card for ${patientName}")
    }

    private static String confirmationBalance() {
        return KBase.textXp(CONFIRM_CARD + "//span[contains(@class,'rounded-full')]")
    }

    // ------------------------------------------------------------------
    // S4-M1 Clinical Notes Management (S4-KAT-01..10)
    // ------------------------------------------------------------------

    /**
     * S4-KAT-01 Admin patient profile shows Clinical Notes empty state and Add/Cancel form toggle.
     */
    static void kat01() {
        WebUI.comment('Admin opens a fresh patient profile; Clinical Notes empty state and Add/Cancel toggle are verified.')
        Map p = makePatient('KAT S4 Notes Empty', 0)
        openPatientClinical(p.id, 'admin')

        KBase.verifyEqual(KBase.textXp(CARD_NOTES + "//h2"), 'Clinical Notes', 'Clinical Notes card heading')
        KBase.verifyEqual(KBase.countXp(noteCards()), 0, 'no note cards initially')
        KBase.verifyContains(KBase.textXp(CARD_NOTES), 'No notes for this session', 'empty notes message')
        // No deactivate control exists in the UI (deactivation is API-only).
        KBase.verifyEqual(KBase.countXp(CARD_NOTES + "//button[contains(normalize-space(),'Deactivate')]"), 0, 'no UI deactivate button')

        KBase.jsClickXp(notesToggle('Add Clinical Note'))
        KBase.waitXpVisible(notesForm())
        KBase.verifyEqual(KBase.textXp(notesToggle('Cancel')), 'Cancel', 'toggle label changes to Cancel')
        KBase.verifyEqual(xpValue(notesTextarea()), '', 'new note textarea is empty')
        KBase.verifyEqual(xpValue(notesSelect()), 'info', 'default severity is info')

        KBase.jsClickXp(notesToggle('Cancel'))
        waitXpGone(notesForm())
        KBase.waitXpVisible(notesToggle('Add Clinical Note'))
        KBase.verifyEqual(KBase.countXp(noteCards()), 0, 'no note cards after cancel')
    }

    /**
     * S4-KAT-02 Physio adds a default-severity clinical note; Information badge and body render, API stores info.
     */
    static void kat02() {
        WebUI.comment('Physiotherapist adds a clinical note with default severity; Information badge and API persistence are verified.')
        Map p = makePatient('KAT S4 Notes Info', 0)
        openPatientClinical(p.id, 'physio')
        String body = 'Patient reports mild lower back stiffness'

        KBase.jsClickXp(notesToggle('Add Clinical Note'))
        KBase.waitXpVisible(notesForm())
        KBase.verifyEqual(xpValue(notesSelect()), 'info', 'default severity is info')
        clearAndTypeXp(notesTextarea(), body)
        KBase.jsClickXp(notesSave())

        waitXpGone(notesForm())
        waitXpCount(noteCards(), 1, 'note card did not appear')
        KBase.verifyEqual(KBase.textXp(noteBadge(1)), 'Information', 'Information badge')
        KBase.verifyEqual(KBase.textXp(noteBody(1)), body, 'note body text')

        Map sess = KBase.getClinicalSession(p.id)
        KBase.verifyEqual(sess.status, 200, 'session API status')
        KBase.verifyEqual(sess.data.clinicalNotes.size(), 1, 'one note persisted')
        KBase.verifyEqual(sess.data.clinicalNotes[0].body, body, 'persisted body')
        KBase.verifyEqual(sess.data.clinicalNotes[0].severity, 'info', 'persisted severity info')
        KBase.verifyEqual(sess.data.clinicalNotes[0].isActive, true, 'note is active')
    }

    /**
     * S4-KAT-03 Admin adds warning and critical notes; both render with badges and API sorts critical first.
     */
    static void kat03() {
        WebUI.comment('Admin adds warning then critical clinical notes; badges, bodies and API severity sorting are verified.')
        Map p = makePatient('KAT S4 Notes Severity', 0)
        openPatientClinical(p.id, 'admin')

        KBase.jsClickXp(notesToggle('Add Clinical Note'))
        KBase.waitXpVisible(notesForm())
        selectXp(notesSelect(), 'warning')
        clearAndTypeXp(notesTextarea(), 'Avoid heavy lifting this week')
        KBase.jsClickXp(notesSave())
        waitXpGone(notesForm())
        waitXpCount(noteCards(), 1, 'warning note card did not appear')

        KBase.jsClickXp(notesToggle('Add Clinical Note'))
        KBase.waitXpVisible(notesForm())
        selectXp(notesSelect(), 'critical')
        clearAndTypeXp(notesTextarea(), 'Stop immediately if dizziness occurs')
        KBase.jsClickXp(notesSave())
        waitXpGone(notesForm())
        waitXpCount(noteCards(), 2, 'critical note card did not appear')

        KBase.verifyEqual(KBase.textXp(noteBadge(1)), 'Warning', 'first badge Warning')
        KBase.verifyContains(KBase.textXp(noteCard(1)), 'Avoid heavy lifting this week', 'warning body')
        KBase.verifyEqual(KBase.textXp(noteBadge(2)), 'Critical', 'second badge Critical')
        KBase.verifyContains(KBase.textXp(noteCard(2)), 'Stop immediately if dizziness occurs', 'critical body')

        Map sess = KBase.getClinicalSession(p.id)
        KBase.verifyEqual(sess.data.clinicalNotes.size(), 2, 'two notes persisted')
        KBase.verifyEqual(sess.data.clinicalNotes[0].severity, 'critical', 'session first note critical')
        KBase.verifyEqual(sess.data.clinicalNotes[0].body, 'Stop immediately if dizziness occurs', 'critical body stored')
        KBase.verifyEqual(sess.data.clinicalNotes[1].severity, 'warning', 'session second note warning')
        KBase.verifyEqual(sess.data.clinicalNotes[1].body, 'Avoid heavy lifting this week', 'warning body stored')
    }

    /**
     * S4-KAT-04 Empty clinical note body is blocked silently client-side: no request, no error, form stays open.
     */
    static void kat04() {
        WebUI.comment('Submitting an empty clinical note is blocked silently client-side with the form left open.')
        Map p = makePatient('KAT S4 Notes EmptyBlock', 0)
        openPatientClinical(p.id, 'admin')

        KBase.jsClickXp(notesToggle('Add Clinical Note'))
        KBase.waitXpVisible(notesForm())
        int before = notesPostCount()
        KBase.jsClickXp(notesSave())

        KBase.verifyEqual(KBase.countXp(noteCards()), 0, 'no note card added')
        KBase.waitXpVisible(notesForm())
        KBase.verifyEqual(notesPostCount(), before, 'no notes POST request sent')
        KBase.verifyContains(KBase.textXp(CARD_NOTES), 'No notes for this session', 'empty state preserved')
        KBase.verifyEqual(KBase.countXp(CARD_NOTES + "//*[@role='alert']"), 0, 'no error alert shown')

        Map sess = KBase.getClinicalSession(p.id)
        KBase.verifyEqual(sess.data.clinicalNotes.size(), 0, 'API still has zero notes')
    }

    /**
     * S4-KAT-05 Quirk: whitespace-only clinical note body is accepted and saved literally as spaces.
     */
    static void kat05() {
        WebUI.comment('Quirk: whitespace-only clinical note body passes the truthy client check and is saved as spaces.')
        Map p = makePatient('KAT S4 Notes Whitespace', 0)
        openPatientClinical(p.id, 'admin')

        KBase.jsClickXp(notesToggle('Add Clinical Note'))
        KBase.waitXpVisible(notesForm())
        int before = notesPostCount()
        clearAndTypeXp(notesTextarea(), '   ')
        KBase.jsClickXp(notesSave())
        waitResourceIncrease({ notesPostCount() }, before, 'POST whitespace clinical note')
        KBase.verifyEqual(lastResourceStatus("p.endsWith('/notes')"), 201, 'POST whitespace note returns 201')

        waitXpGone(notesForm())
        waitXpCount(noteCards(), 1, 'whitespace note card did not appear')
        KBase.verifyEqual(KBase.textXp(noteBadge(1)), 'Information', 'Info badge on whitespace note')

        Map sess = KBase.getClinicalSession(p.id)
        KBase.verifyEqual(sess.data.clinicalNotes.size(), 1, 'one note persisted')
        KBase.verifyEqual(sess.data.clinicalNotes[0].body, '   ', 'body saved as three spaces')
        KBase.verifyEqual(sess.data.clinicalNotes[0].severity, 'info', 'severity default info')
    }

    /**
     * S4-KAT-06 Quirk: Cancel retains the clinical note draft body and severity when the form is reopened.
     */
    static void kat06() {
        WebUI.comment('Quirk: Cancel hides the note form but reopening it retains the draft body and severity.')
        Map p = makePatient('KAT S4 Notes Draft', 0)
        openPatientClinical(p.id, 'admin')

        KBase.jsClickXp(notesToggle('Add Clinical Note'))
        KBase.waitXpVisible(notesForm())
        selectXp(notesSelect(), 'critical')
        clearAndTypeXp(notesTextarea(), 'Draft that should persist')
        KBase.jsClickXp(notesToggle('Cancel'))
        waitXpGone(notesForm())

        KBase.jsClickXp(notesToggle('Add Clinical Note'))
        KBase.waitXpVisible(notesForm())
        KBase.verifyEqual(xpValue(notesTextarea()), 'Draft that should persist', 'draft body retained after cancel')
        KBase.verifyEqual(xpValue(notesSelect()), 'critical', 'critical severity retained after cancel')

        Map sess = KBase.getClinicalSession(p.id)
        KBase.verifyEqual(sess.data.clinicalNotes.size(), 0, 'cancel did not save a note')
    }

    /**
     * S4-KAT-07 Deactivated clinical notes are hidden in the UI while active notes remain visible.
     */
    static void kat07() {
        WebUI.comment('A note deactivated via API is hidden from the Clinical Notes card while the active note stays visible.')
        Map p = makePatient('KAT S4 Notes Inactive', 0)
        Map hidden = KBase.addClinicalNote(p.id, 'Deactivated note hidden from UI', 'info')
        String hiddenId = hidden.data.clinicalNotes[-1]._id
        KBase.addClinicalNote(p.id, 'Active warning note stays visible', 'warning')
        Map del = KBase.deactivateClinicalNote(p.id, hiddenId)
        KBase.verifyEqual(del.status, 200, 'API deactivate returns 200')

        openPatientClinical(p.id, 'admin')
        waitXpCount(noteCards(), 1, 'only the active note should render')
        String cardText = KBase.textXp(noteCard(1))
        KBase.verifyContains(cardText, 'Active warning note stays visible', 'active note visible')
        KBase.verifyNotContains(cardText, 'Deactivated note hidden from UI', 'deactivated note hidden')
        KBase.verifyEqual(KBase.textXp(noteBadge(1)), 'Warning', 'active note badge Warning')

        Map sess = KBase.getClinicalSession(p.id)
        KBase.verifyEqual(sess.data.clinicalNotes.size(), 1, 'session returns only active notes')
        KBase.verifyEqual(sess.data.clinicalNotes[0].body, 'Active warning note stays visible', 'session active body')
    }

    /**
     * S4-KAT-08 Receptionist patient profile hides Clinical Notes, Doctor Visit Notes and Treatment Program cards.
     */
    static void kat08() {
        WebUI.comment('Receptionist opens a patient profile and sees no clinical management cards or add buttons.')
        Map p = makePatient('KAT S4 Receptionist View', 2)
        KBase.openWithSession('receptionist', '/dashboard/patients/' + p.id)
        KBase.waitPath('/dashboard/patients/' + p.id)
        KBase.waitVisible('h1')
        KBase.waitUntil({ KBase.textCss('h1') == p.name }, 15, 'patient header loaded')

        KBase.verify(!KBase.existsXp(CARD_NOTES), 'Clinical Notes card is hidden for receptionist')
        KBase.verify(!KBase.existsXp(CARD_DOCTOR), 'Doctor Visit Notes card is hidden for receptionist')
        KBase.verify(!KBase.existsXp(CARD_TREAT), 'Treatment Program card is hidden for receptionist')
        KBase.verify(!KBase.existsXp("//button[normalize-space()='Add Clinical Note']"), 'no Add Clinical Note button')
        KBase.verify(!KBase.existsXp("//button[normalize-space()='Add Doctor Visit']"), 'no Add Doctor Visit button')
    }

    /**
     * S4-KAT-09 Admin adds two treatment modalities via UI and view mode lists them with durations.
     */
    static void kat09() {
        WebUI.comment('Admin adds MAGN 20 min and TENS 15 min treatment rows in edit mode; view mode and API persist both.')
        Map p = makePatient('KAT S4 Treatment Add', 0)
        openPatientClinical(p.id, 'admin')

        KBase.verifyContains(KBase.textXp(CARD_TREAT), 'No active treatment program', 'empty treatment state')
        KBase.jsClickXp(treatmentToggle('Edit'))
        KBase.waitXpVisible(treatmentAddRow())

        KBase.jsClickXp(treatmentAddRow())
        KBase.waitXpVisible(treatmentModalityInput(1))
        clearAndTypeXp(treatmentModalityInput(1), 'MAGN')
        clearAndTypeXp(treatmentDurationInput(1), '20')

        KBase.jsClickXp(treatmentAddRow())
        KBase.waitXpVisible(treatmentModalityInput(2))
        clearAndTypeXp(treatmentModalityInput(2), 'TENS')
        KBase.verifyEqual(xpValue(treatmentDurationInput(2)), '15', 'new row default duration 15')

        int before = treatmentPutCount()
        KBase.jsClickXp(treatmentToggle('Save'))
        waitResourceIncrease({ treatmentPutCount() }, before, 'PUT treatment program')
        KBase.verifyEqual(lastResourceStatus("p.endsWith('/treatment')"), 200, 'PUT treatment returns 200')

        KBase.waitXpVisible(treatmentToggle('Edit'))
        waitXpGone(treatmentAddRow())
        KBase.waitUntil({ KBase.countXp(treatmentRows()) == 2 }, 10, 'two treatment rows in view mode')
        String row1 = KBase.textXp(treatmentRow(1))
        String row2 = KBase.textXp(treatmentRow(2))
        KBase.verifyContains(row1, 'MAGN', 'view row 1 modality')
        KBase.verifyContains(row1, '20 min', 'view row 1 duration')
        KBase.verifyContains(row2, 'TENS', 'view row 2 modality')
        KBase.verifyContains(row2, '15 min', 'view row 2 duration')

        Map sess = KBase.getClinicalSession(p.id)
        KBase.verifyEqual(sess.data.treatmentProgram.size(), 2, 'two treatment rows persisted')
        KBase.verifyEqual(sess.data.treatmentProgram[0].modality, 'MAGN', 'persisted modality 1')
        KBase.verifyEqual(sess.data.treatmentProgram[0].durationMinutes, 20, 'persisted duration 1')
        KBase.verifyEqual(sess.data.treatmentProgram[0].isActive, true, 'row 1 active')
        KBase.verifyEqual(sess.data.treatmentProgram[1].modality, 'TENS', 'persisted modality 2')
        KBase.verifyEqual(sess.data.treatmentProgram[1].durationMinutes, 15, 'persisted duration 2')
        KBase.verifyEqual(sess.data.treatmentProgram[1].isActive, true, 'row 2 active')
    }

    /**
     * S4-KAT-10 Invalid treatment modality or zero duration is rejected silently; a valid edit then saves.
     */
    static void kat10() {
        WebUI.comment('Invalid modality Infrared and duration 0 each fail with silent PUT 400 while the edit form stays open; corrected duration saves.')
        Map p = makePatient('KAT S4 Treatment Invalid', 0)
        Map tr = KBase.api('PUT', "/clinical/${p.id}/treatment", KBase.tokenFor('admin').token, [[modality: 'MAGN', durationMinutes: 20, isActive: true]])
        KBase.verifyEqual(tr.status, 200, 'fixture treatment saved')

        openPatientClinical(p.id, 'admin')
        KBase.waitUntil({ KBase.textXp(CARD_TREAT).contains('20 min') }, 15, 'fixture treatment row rendered')
        KBase.jsClickXp(treatmentToggle('Edit'))
        KBase.waitXpVisible(treatmentModalityInput(1))
        KBase.verifyEqual(xpValue(treatmentModalityInput(1)), 'MAGN', 'initial edit modality MAGN')

        // Invalid modality -> silent 400, form stays open, server unchanged.
        clearAndTypeXp(treatmentModalityInput(1), 'Infrared')
        int before = treatmentPutCount()
        KBase.jsClickXp(treatmentToggle('Save'))
        waitResourceIncrease({ treatmentPutCount() }, before, 'PUT invalid modality')
        KBase.verifyEqual(lastResourceStatus("p.endsWith('/treatment')"), 400, 'invalid modality PUT returns 400')
        KBase.waitUntil({ xpEnabled(treatmentToggle('Save')) }, 8, 'Save re-enabled after invalid modality')
        KBase.verifyEqual(xpValue(treatmentModalityInput(1)), 'Infrared', 'edit form remains open with Infrared draft')
        Map sess = KBase.getClinicalSession(p.id)
        KBase.verifyEqual(sess.data.treatmentProgram.size(), 1, 'server still has one row')
        KBase.verifyEqual(sess.data.treatmentProgram[0].modality, 'MAGN', 'server modality unchanged after invalid modal')
        KBase.verifyEqual(sess.data.treatmentProgram[0].durationMinutes, 20, 'server duration unchanged after invalid modal')

        // Zero duration with valid modality -> silent 400, form stays open, server unchanged.
        clearAndTypeXp(treatmentModalityInput(1), 'TENS')
        clearAndTypeXp(treatmentDurationInput(1), '0')
        before = treatmentPutCount()
        KBase.jsClickXp(treatmentToggle('Save'))
        waitResourceIncrease({ treatmentPutCount() }, before, 'PUT zero duration')
        KBase.verifyEqual(lastResourceStatus("p.endsWith('/treatment')"), 400, 'zero duration PUT returns 400')
        KBase.waitUntil({ xpEnabled(treatmentToggle('Save')) }, 8, 'Save re-enabled after zero duration')
        KBase.verifyEqual(xpValue(treatmentModalityInput(1)), 'TENS', 'edit form remains open with TENS draft')
        sess = KBase.getClinicalSession(p.id)
        KBase.verifyEqual(sess.data.treatmentProgram[0].modality, 'MAGN', 'server modality still MAGN after zero duration')
        KBase.verifyEqual(sess.data.treatmentProgram[0].durationMinutes, 20, 'server duration still 20 after zero duration')

        // Corrected duration saves and exits edit mode.
        clearAndTypeXp(treatmentDurationInput(1), '15')
        before = treatmentPutCount()
        KBase.jsClickXp(treatmentToggle('Save'))
        waitResourceIncrease({ treatmentPutCount() }, before, 'PUT valid treatment')
        KBase.verifyEqual(lastResourceStatus("p.endsWith('/treatment')"), 200, 'valid PUT returns 200')
        KBase.waitXpVisible(treatmentToggle('Edit'))
        waitXpGone(treatmentAddRow())
        KBase.waitUntil({ KBase.countXp(treatmentRows()) == 1 }, 10, 'one treatment row in view mode')
        String rowText = KBase.textXp(treatmentRow(1))
        KBase.verifyContains(rowText, 'TENS', 'saved view modality TENS')
        KBase.verifyContains(rowText, '15 min', 'saved view duration 15 min')
        sess = KBase.getClinicalSession(p.id)
        KBase.verifyEqual(sess.data.treatmentProgram[0].modality, 'TENS', 'saved modality TENS')
        KBase.verifyEqual(sess.data.treatmentProgram[0].durationMinutes, 15, 'saved duration 15')
    }

    // ------------------------------------------------------------------
    // S4-M2 Doctor Visit Notes & Acknowledgment Gate (S4-KAT-11..20)
    // ------------------------------------------------------------------

    /**
     * S4-KAT-11 Admin adds a full doctor visit note via UI; card shows Unread badge, details and Instructions, API forces unacknowledged.
     */
    static void kat11() {
        WebUI.comment('Admin adds a full doctor visit note; disabled today date, Unread card, Instructions line and API acknowledged=false are verified.')
        Map p = makePatient('KAT S4 Doctor Full', 0)
        openPatientClinical(p.id, 'admin')
        KBase.verifyContains(KBase.textXp(CARD_DOCTOR), 'No notes for this session', 'doctor card empty state')

        KBase.jsClickXp(doctorToggle('Add Doctor Visit'))
        KBase.waitXpVisible(doctorForm())
        KBase.verifyEqual(KBase.textXp(doctorToggle('Cancel')), 'Cancel', 'toggle becomes Cancel')
        KBase.verifyEqual(String.valueOf(xpEval(doctorDateInput(), 'el.disabled')), 'true', 'visit date input disabled')
        String today = KBase.jsGet('return new Date().toLocaleDateString()') ?: ''
        KBase.verifyEqual(xpValue(doctorDateInput()), today, 'visit date shows today')

        String visitBody = 'Patient shows improved range of motion'
        String instructions = 'Continue current stretching plan'
        clearAndTypeXp(doctorTypeInput(), 'Orthopedic')
        clearAndTypeXp(doctorTextarea(), visitBody)
        clearAndTypeXp(doctorInstructionsInput(), instructions)

        int before = doctorPostCount()
        KBase.jsClickXp(doctorSave())
        waitResourceIncrease({ doctorPostCount() }, before, 'POST doctor visit')
        KBase.verifyEqual(lastResourceStatus("p.endsWith('/doctor-visits')"), 201, 'POST doctor visit returns 201')

        waitXpGone(doctorForm())
        waitXpCount(doctorCards(), 1, 'doctor visit card did not appear')
        String cardText = KBase.textXp(doctorCard(1))
        // doctorType badge is CSS-uppercased in the card.
        KBase.verifyContains(cardText.toUpperCase(), 'ORTHOPEDIC', 'doctor type badge')
        KBase.verifyContains(cardText, 'Unread', 'Unread badge')
        KBase.verifyContains(cardText, visitBody, 'visit body')
        KBase.verifyContains(cardText, 'Instructions: ' + instructions, 'Instructions line')
        KBase.verifyEqual(KBase.textXp(doctorBadge(1)), 'Unread', 'badge text Unread')

        Map sess = KBase.getClinicalSession(p.id)
        KBase.verifyEqual(sess.data.doctorVisitNotes.size(), 1, 'one doctor note persisted')
        def note = sess.data.doctorVisitNotes[0]
        KBase.verifyEqual(note.doctorType, 'Orthopedic', 'stored doctor type')
        KBase.verifyEqual(note.body, visitBody, 'stored body')
        KBase.verifyEqual(note.instructions, instructions, 'stored instructions')
        KBase.verifyEqual(note.acknowledged, false, 'stored unacknowledged')
    }

    /**
     * S4-KAT-12 Empty doctor type or empty notes body is blocked silently client-side without requests.
     */
    static void kat12() {
        WebUI.comment('Submitting the doctor visit form without doctor type or without notes body is blocked silently client-side.')
        Map p = makePatient('KAT S4 Doctor Empty', 0)
        openPatientClinical(p.id, 'admin')

        KBase.jsClickXp(doctorToggle('Add Doctor Visit'))
        KBase.waitXpVisible(doctorForm())
        int before = doctorPostCount()

        // Body only, doctor type missing.
        clearAndTypeXp(doctorTextarea(), 'Note body without doctor type')
        KBase.jsClickXp(doctorSave())
        KBase.verifyEqual(doctorPostCount(), before, 'no POST request when doctor type missing')
        KBase.waitXpVisible(doctorForm())
        KBase.verifyEqual(KBase.countXp(doctorCards()), 0, 'no doctor card added')
        KBase.verifyEqual(KBase.countXp(CARD_DOCTOR + "//*[@role='alert']"), 0, 'no error alert shown')

        // Doctor type only, body empty.
        clearAndTypeXp(doctorTypeInput(), 'Orthopedic')
        clearAndTypeXp(doctorTextarea(), '')
        KBase.jsClickXp(doctorSave())
        KBase.verifyEqual(doctorPostCount(), before, 'no POST request when body empty')
        KBase.waitXpVisible(doctorForm())
        KBase.verifyEqual(KBase.countXp(doctorCards()), 0, 'still no doctor card added')

        Map sess = KBase.getClinicalSession(p.id)
        KBase.verifyEqual(sess.data.doctorVisitNotes.size(), 0, 'API still has zero doctor notes')
    }

    /**
     * S4-KAT-13 Doctor visit form Cancel works and a minimal note without instructions renders without an Instructions line.
     */
    static void kat13() {
        WebUI.comment('Doctor visit form Cancel hides the form; a minimal note without instructions renders with Unread badge and no Instructions line.')
        Map p = makePatient('KAT S4 Doctor Minimal', 0)
        openPatientClinical(p.id, 'admin')

        KBase.jsClickXp(doctorToggle('Add Doctor Visit'))
        KBase.waitXpVisible(doctorForm())
        KBase.verifyEqual(xpValue(doctorTypeInput()), '', 'doctor type initially empty')
        KBase.verifyEqual(xpValue(doctorTextarea()), '', 'notes textarea initially empty')
        KBase.jsClickXp(doctorToggle('Cancel'))
        waitXpGone(doctorForm())
        KBase.waitXpVisible(doctorToggle('Add Doctor Visit'))

        KBase.jsClickXp(doctorToggle('Add Doctor Visit'))
        KBase.waitXpVisible(doctorForm())
        clearAndTypeXp(doctorTypeInput(), 'General Practitioner')
        clearAndTypeXp(doctorTextarea(), 'Minimal visit body')
        int before = doctorPostCount()
        KBase.jsClickXp(doctorSave())
        waitResourceIncrease({ doctorPostCount() }, before, 'POST minimal doctor visit')
        KBase.verifyEqual(lastResourceStatus("p.endsWith('/doctor-visits')"), 201, 'minimal POST returns 201')

        waitXpGone(doctorForm())
        waitXpCount(doctorCards(), 1, 'minimal doctor visit card did not appear')
        String cardText = KBase.textXp(doctorCard(1))
        KBase.verifyContains(cardText.toUpperCase(), 'GENERAL PRACTITIONER', 'doctor type displayed')
        KBase.verifyContains(cardText, 'Unread', 'Unread badge')
        KBase.verifyContains(cardText, 'Minimal visit body', 'visit body')
        KBase.verifyNotContains(cardText, 'Instructions:', 'no Instructions line when empty')
        KBase.verifyEqual(KBase.textXp(doctorBadge(1)), 'Unread', 'badge text Unread')

        Map sess = KBase.getClinicalSession(p.id)
        KBase.verifyEqual(sess.data.doctorVisitNotes.size(), 1, 'one doctor note persisted')
        // UI always submits the instructions field, so an untouched field is stored as '' (API-only omission defaults to null).
        KBase.verifyEqual(sess.data.doctorVisitNotes[0].instructions, '', 'stored instructions is empty string')
        KBase.verifyEqual(sess.data.doctorVisitNotes[0].acknowledged, false, 'stored unacknowledged')
    }

    /**
     * S4-KAT-14 Unread doctor note opens blocking Clinical Requirements modal; Acknowledge enables Proceed which only closes the dialog.
     */
    static void kat14() {
        WebUI.comment('Unread doctor note blocks check-in with Clinical Requirements modal; Acknowledge clears the gate but Proceed only closes the dialog.')
        Map p = makePatient('KAT S4 Gate Block', 3)
        Map dv = KBase.addDoctorVisit(p.id, 'Unread gate note body', 'Orthopedic', 'Gate instruction')
        KBase.verifyEqual(dv.status, 201, 'fixture doctor note created')

        openCheckinPage('admin')
        int beforeCheckin = checkinPostCount()
        selectManualPatient(p.phone)
        waitResourceIncrease({ checkinPostCount() }, beforeCheckin, 'blocked check-in POST')
        KBase.verifyEqual(lastResourceStatus("p === '/api/checkins'"), 200, 'check-in HTTP 200 business response')

        String dialogText = waitDialogWithText('Clinical Requirements')
        KBase.verifyContains(dialogText, 'Action Required', 'Action Required badge')
        KBase.verifyContains(dialogText, 'Unread gate note body', 'note body in modal')
        KBase.verifyContains(dialogText, 'Orthopedic', 'doctor type in modal')
        KBase.verifyContains(dialogText, 'Acknowledge all required notes to proceed', 'blocking footer')
        KBase.verifyNotContains(dialogText, 'Ready to proceed to session', 'not ready before Acknowledge')
        KBase.waitXpVisible(dialogButton('Proceed to Session'))
        KBase.verifyEqual(String.valueOf(xpEval(dialogButton('Proceed to Session'), 'el.disabled')), 'true', 'Proceed disabled before Acknowledge')

        KBase.jsClickXp(dialogButton('Acknowledge'))
        KBase.waitUntil({
            KBase.existsCss('dialog[open]') &&
                KBase.textCss('dialog[open]').contains('Acknowledged') &&
                KBase.textCss('dialog[open]').contains('Ready to proceed to session')
        }, 15, 'dialog switched to acknowledged/ready state')
        KBase.waitUntil({ xpEnabled(dialogButton('Proceed to Session')) }, 10, 'Proceed enabled after Acknowledge')

        Map gate = KBase.api('GET', "/clinical/${p.id}/proceed-gate", KBase.tokenFor('admin').token)
        KBase.verifyEqual(gate.data.canProceed, true, 'gate canProceed true after ack')
        KBase.verify(gate.data.blockingReason == null, 'gate blockingReason null after ack')
        Map sess = KBase.getClinicalSession(p.id)
        KBase.verifyEqual(sess.data.doctorVisitNotes[0].acknowledged, true, 'note acknowledged in API')

        int checkinsBeforeProceed = checkinPostCount()
        KBase.jsClickXp(dialogButton('Proceed to Session'))
        waitNoOpenDialog()
        KBase.verifyEqual(checkinPostCount(), checkinsBeforeProceed, 'Proceed must not issue another check-in request')
        // Quirk: Proceed only closes the modal; the patient is not checked in and balance is unchanged.
        KBase.verifyEqual(KBase.getPatient(p.id).data.sessionBalance, 3, 'Proceed only closes modal; balance unchanged')
        KBase.verifyNotContains(KBase.bodyText(), 'Checked in successfully', 'no confirmation card yet')
    }

    /**
     * S4-KAT-15 Reselecting the same patient after acknowledgment completes check-in and View Profile navigates to the profile.
     */
    static void kat15() {
        WebUI.comment('After acknowledge/proceed, re-selecting the same patient completes check-in with balance 2; View Profile navigates to the patient profile.')
        Map p = makePatient('KAT S4 Gate Complete', 3)
        KBase.addDoctorVisit(p.id, 'Ack then check in UI', 'Ortho')

        openCheckinPage('admin')
        selectManualPatient(p.phone)
        waitDialogWithText('Clinical Requirements')
        KBase.jsClickXp(dialogButton('Acknowledge'))
        KBase.waitUntil({
            KBase.existsCss('dialog[open]') && KBase.textCss('dialog[open]').contains('Ready to proceed to session')
        }, 15, 'dialog ready after Acknowledge')
        KBase.waitUntil({ xpEnabled(dialogButton('Proceed to Session')) }, 10, 'Proceed enabled after Acknowledge')
        KBase.jsClickXp(dialogButton('Proceed to Session'))
        waitNoOpenDialog()

        int beforeCheckin = checkinPostCount()
        int beforeSession = sessionGetCount()
        selectManualPatient(p.phone)
        waitResourceIncrease({ checkinPostCount() }, beforeCheckin, 'successful check-in POST')
        KBase.verifyEqual(lastResourceStatus("p === '/api/checkins'"), 200, 'successful check-in HTTP 200')
        waitConfirmationCard(p.name)

        String cardText = KBase.textXp(CONFIRM_CARD)
        KBase.verifyContains(cardText, 'Checked in successfully', 'confirmation success text')
        KBase.verifyContains(cardText, 'View Profile', 'View Profile button')
        KBase.verifyContains(cardText, 'Next Check-in', 'Next Check-in button')
        KBase.verifyEqual(confirmationBalance(), '2', 'confirmation balance badge 2')

        waitResourceIncrease({ sessionGetCount() }, beforeSession, 'clinical session GET after check-in')
        KBase.verifyEqual(KBase.countCss('dialog[open]'), 0, 'modal should not reopen after already opened this session')
        KBase.verifyEqual(KBase.getPatient(p.id).data.sessionBalance, 2, 'API balance decremented to 2')

        KBase.jsClickXp(CONFIRM_CARD + "//button[normalize-space()='View Profile']")
        KBase.waitPath('/dashboard/patients/' + p.id)
        KBase.waitVisible('h1')
        KBase.waitUntil({ KBase.textCss('h1') == p.name }, 15, 'patient profile header after View Profile')
    }

    /**
     * S4-KAT-16 Next Check-in resets state and a second patient with an unread note gets the blocking modal again.
     */
    static void kat16() {
        WebUI.comment('Next Check-in dismisses the confirmation and resets state; a second patient with an unread note gets the blocking modal again.')
        Map a = makePatient('KAT S4 Gate Reset A', 3)
        Map b = makePatient('KAT S4 Gate Reset B', 3)
        KBase.addDoctorVisit(a.id, 'Unread note for patient A', 'Ortho')
        KBase.addDoctorVisit(b.id, 'Unread note for patient B', 'Neuro')

        openCheckinPage('admin')
        selectManualPatient(a.phone)
        waitDialogWithText('Clinical Requirements')
        KBase.jsClickXp(dialogButton('Acknowledge'))
        KBase.waitUntil({
            KBase.existsCss('dialog[open]') && KBase.textCss('dialog[open]').contains('Ready to proceed to session')
        }, 15, 'patient A dialog ready')
        KBase.waitUntil({ xpEnabled(dialogButton('Proceed to Session')) }, 10, 'patient A Proceed enabled')
        KBase.jsClickXp(dialogButton('Proceed to Session'))
        waitNoOpenDialog()

        int before = checkinPostCount()
        selectManualPatient(a.phone)
        waitResourceIncrease({ checkinPostCount() }, before, 'patient A check-in POST')
        waitConfirmationCard(a.name)
        KBase.jsClickXp(CONFIRM_CARD + "//button[normalize-space()='Next Check-in']")
        KBase.waitUntil({ !KBase.existsXp(CONFIRM_CARD) }, 10, 'confirmation card dismissed after Next Check-in')
        KBase.waitVisible(MANUAL_INPUT)
        KBase.verifyEqual(KBase.countCss('dialog[open]'), 0, 'no dialog after reset')

        selectManualPatient(b.phone)
        String dialogText = waitDialogWithText('Clinical Requirements')
        KBase.verifyContains(dialogText, 'Unread note for patient B', 'patient B unread note text')
        KBase.verifyContains(dialogText, 'Action Required', 'Action Required shown again')
        KBase.verifyNotContains(dialogText, 'Unread note for patient A', 'patient A note not in dialog')
        KBase.verifyEqual(KBase.existsXp(CONFIRM_CARD), false, 'no confirmation card for blocked patient B')
        KBase.verifyEqual(KBase.getPatient(b.id).data.sessionBalance, 3, 'patient B balance unchanged')
        KBase.verifyEqual(KBase.getPatient(a.id).data.sessionBalance, 2, 'patient A balance decremented to 2')
    }

    /**
     * S4-KAT-17 Defect: receptionist check-in with an unread doctor note is silently blocked with no dialog, card or balance change.
     */
    static void kat17() {
        WebUI.comment('Defect: receptionist check-in with an unread doctor note is silently blocked by the API (unread_doctor_notes) but the UI shows no dialog, card or message.')
        Map p = makePatient('KAT S4 Gate Receptionist', 3)
        KBase.addDoctorVisit(p.id, 'Receptionist unread note', 'Ortho')

        openCheckinPage('receptionist')
        int before = checkinPostCount()
        selectManualPatient(p.phone)
        waitResourceIncrease({ checkinPostCount() }, before, 'receptionist check-in POST')
        KBase.verifyEqual(lastResourceStatus("p === '/api/checkins'"), 200, 'blocked check-in HTTP 200')

        // Existence checks below poll with short timeouts, so any unexpected modal/card would surface before asserting.
        KBase.waitUntil({
            !KBase.existsCss('dialog[open]') && !KBase.existsXp(CONFIRM_CARD) && !KBase.bodyText().contains('Checked in successfully')
        }, 8, 'receptionist silent block settled without UI feedback')

        KBase.verifyEqual(KBase.countCss('dialog[open]'), 0, 'no dialog opened for receptionist')
        KBase.verifyEqual(KBase.existsXp(CONFIRM_CARD), false, 'no confirmation card shown')
        String text = KBase.bodyText()
        KBase.verifyNotContains(text, 'Clinical Requirements', 'no Clinical Requirements heading')
        KBase.verifyNotContains(text, 'Action Required', 'no Action Required badge')
        KBase.verifyNotContains(text, 'Checked in successfully', 'no success text')
        KBase.verifyNotContains(text, 'Check-in Blocked', 'no Check-in Blocked dialog')
        KBase.verifyNotContains(text, 'Unread doctor notes require acknowledgment', 'no unread-note reason shown')
        KBase.waitVisible(MANUAL_INPUT)

        KBase.verifyEqual(KBase.getPatient(p.id).data.sessionBalance, 3, 'balance unchanged for silently blocked receptionist check-in')
        Map gate = KBase.api('GET', "/clinical/${p.id}/proceed-gate", KBase.tokenFor('admin').token)
        KBase.verifyEqual(gate.data.canProceed, false, 'gate still blocked')
        KBase.verifyEqual(gate.data.blockingReason, 'UNREAD_DOCTOR_NOTES', 'gate blocking reason unread doctor notes')
        KBase.verifyEqual(KBase.getClinicalSession(p.id).data.doctorVisitNotes[0].acknowledged, false, 'doctor note still unread')
    }

    /**
     * S4-KAT-18 Zero balance takes precedence over unread note and shows Check-in Blocked dialog with Close.
     */
    static void kat18() {
        WebUI.comment('Zero balance plus unread note shows Check-in Blocked / Insufficient balance (zero balance precedence) and Close dismisses it.')
        Map p = makePatient('KAT S4 Gate Zero Balance', 0)
        KBase.addDoctorVisit(p.id, 'Unread note with zero balance', 'Ortho')

        openCheckinPage('admin')
        int before = checkinPostCount()
        selectManualPatient(p.phone)
        waitResourceIncrease({ checkinPostCount() }, before, 'zero balance check-in POST')
        KBase.verifyEqual(lastResourceStatus("p === '/api/checkins'"), 200, 'zero balance check-in HTTP 200')

        String dialogText = waitDialogWithText('Check-in Blocked')
        KBase.verifyContains(dialogText, 'Insufficient balance', 'Insufficient balance reason')
        KBase.verifyContains(dialogText, 'Please top up sessions to continue.', 'top up footer text')
        KBase.verifyNotContains(dialogText, 'Clinical Requirements', 'no Clinical Requirements modal')
        KBase.verifyNotContains(dialogText, 'Unread doctor notes require acknowledgment', 'unread reason not shown')
        KBase.verifyEqual(KBase.countCss('dialog[open]'), 1, 'exactly one dialog open')

        KBase.jsClickXp(dialogButton('Close'))
        waitNoOpenDialog()
        KBase.verifyEqual(KBase.getPatient(p.id).data.sessionBalance, 0, 'balance still 0')
        KBase.verifyEqual(KBase.getClinicalSession(p.id).data.doctorVisitNotes[0].acknowledged, false, 'doctor note still unread')
    }

    /**
     * S4-KAT-19 Successful check-in with acknowledged note, clinical note and treatment opens informational modal without Action Required.
     */
    static void kat19() {
        WebUI.comment('Check-in with only acknowledged doctor note, clinical note and treatment succeeds and opens an informational Clinical Requirements modal with Proceed enabled.')
        Map p = makePatient('KAT S4 Gate Info Modal', 3)
        KBase.addClinicalNote(p.id, 'Clinical note body for modal', 'warning')
        Map dv = KBase.addDoctorVisit(p.id, 'Acked doctor note body', 'Neuro')
        String noteId = dv.data.doctorVisitNotes[-1]._id
        Map ack = KBase.ackDoctorNote(p.id, noteId, [:])
        KBase.verifyEqual(ack.status, 200, 'fixture acknowledge 200')
        Map tr = KBase.api('PUT', "/clinical/${p.id}/treatment", KBase.tokenFor('admin').token, [[modality: 'MAGN', durationMinutes: 20, isActive: true]])
        KBase.verifyEqual(tr.status, 200, 'fixture treatment 200')

        openCheckinPage('admin')
        int before = checkinPostCount()
        selectManualPatient(p.phone)
        waitResourceIncrease({ checkinPostCount() }, before, 'successful check-in POST')
        KBase.verifyEqual(lastResourceStatus("p === '/api/checkins'"), 200, 'check-in HTTP 200')
        waitConfirmationCard(p.name)

        String dialogText = waitDialogWithText('Clinical Requirements')
        KBase.verifyContains(dialogText, 'Doctor Notes', 'Doctor Notes section')
        KBase.verifyContains(dialogText, 'Acked doctor note body', 'acknowledged note body')
        KBase.verifyContains(dialogText, 'Neuro', 'doctor type')
        KBase.verifyContains(dialogText, 'Acknowledged', 'Acknowledged label')
        KBase.verifyContains(dialogText, 'Clinical Notes', 'Clinical Notes section')
        KBase.verifyContains(dialogText, 'Clinical note body for modal', 'clinical note body')
        KBase.verifyContains(dialogText, 'Treatment Program', 'Treatment Program section')
        KBase.verifyContains(dialogText, 'MAGN', 'treatment modality')
        KBase.verifyContains(dialogText, '20 min', 'treatment duration')
        KBase.verifyContains(dialogText, 'Ready to proceed to session', 'ready footer')
        KBase.verifyNotContains(dialogText, 'Action Required', 'no Action Required badge')
        KBase.verifyNotContains(dialogText, 'Acknowledge all required notes to proceed', 'no blocking footer')
        KBase.waitUntil({ xpEnabled(dialogButton('Proceed to Session')) }, 10, 'Proceed enabled on informational modal')

        KBase.jsClickXp(dialogButton('Proceed to Session'))
        waitNoOpenDialog()
        KBase.verifyEqual(KBase.existsXp(CONFIRM_CARD), true, 'confirmation card remains after Proceed')
        KBase.verifyEqual(confirmationBalance(), '2', 'confirmation balance badge 2')
        KBase.verifyEqual(KBase.getPatient(p.id).data.sessionBalance, 2, 'API balance 2')
    }

    /**
     * S4-KAT-20 Quirk: manual search no-match shows raw common.no_results key; clean patient checks in without any clinical modal.
     */
    static void kat20() {
        WebUI.comment('Quirk: manual search no-match shows raw common.no_results; a clean patient then checks in successfully without any clinical modal.')
        Map p = makePatient('KAT S4 Clean Checkin', 3)

        openCheckinPage('admin')
        clearAndTypeCss(MANUAL_INPUT, 'zzzz-no-such-patient-424242')
        KBase.waitText('common.no_results', 15)
        KBase.verifyEqual(KBase.countCss('div.divide-y > button'), 0, 'no results for unknown query')
        KBase.verifyContains(KBase.bodyText(), 'common.no_results', 'raw missing locale key rendered')

        int beforeCheckin = checkinPostCount()
        int beforeSession = sessionGetCount()
        selectManualPatient(p.phone)
        waitResourceIncrease({ checkinPostCount() }, beforeCheckin, 'clean check-in POST')
        KBase.verifyEqual(lastResourceStatus("p === '/api/checkins'"), 200, 'clean check-in HTTP 200')
        waitConfirmationCard(p.name)

        waitResourceIncrease({ sessionGetCount() }, beforeSession, 'clinical session GET after check-in')
        KBase.waitUntil({
            !KBase.existsCss('dialog[open]') && !KBase.bodyText().contains('Session Clinical Summary')
        }, 8, 'no clinical modal for clean patient')
        KBase.verifyNotContains(KBase.bodyText(), 'Clinical Requirements', 'no Clinical Requirements dialog')
        KBase.verifyEqual(confirmationBalance(), '2', 'confirmation balance badge 2')

        Map sess = KBase.getClinicalSession(p.id)
        KBase.verifyEqual(sess.data.clinicalNotes.size(), 0, 'clean patient has no clinical notes')
        KBase.verifyEqual(sess.data.doctorVisitNotes.size(), 0, 'clean patient has no doctor notes')
        KBase.verifyEqual(sess.data.treatmentProgram.size(), 0, 'clean patient has no treatment rows')
    }
}
