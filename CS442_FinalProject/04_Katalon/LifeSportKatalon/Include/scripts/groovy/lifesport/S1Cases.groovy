package lifesport

import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import static lifesport.KBase.*

/**
 * S1 (Mohamed Salah) — Katalon WebUI cases.
 * S1-M1 Login & Account Lockout: S1-KAT-01..10
 * S1-M2 Password Change & Session Security: S1-KAT-11..20
 */
class S1Cases {

    static void run(String id) {
        KBase.caseRun(id) {
            switch (id) {
                case 'S1-KAT-01': kat01(); break
                case 'S1-KAT-02': kat02(); break
                case 'S1-KAT-03': kat03(); break
                case 'S1-KAT-04': kat04(); break
                case 'S1-KAT-05': kat05(); break
                case 'S1-KAT-06': kat06(); break
                case 'S1-KAT-07': kat07(); break
                case 'S1-KAT-08': kat08(); break
                case 'S1-KAT-09': kat09(); break
                case 'S1-KAT-10': kat10(); break
                case 'S1-KAT-11': kat11(); break
                case 'S1-KAT-12': kat12(); break
                case 'S1-KAT-13': kat13(); break
                case 'S1-KAT-14': kat14(); break
                case 'S1-KAT-15': kat15(); break
                case 'S1-KAT-16': kat16(); break
                case 'S1-KAT-17': kat17(); break
                case 'S1-KAT-18': kat18(); break
                case 'S1-KAT-19': kat19(); break
                case 'S1-KAT-20': kat20(); break
                default: throw new IllegalArgumentException('Unknown case id: ' + id)
            }
        }
    }

    // ------------------------------------------------------------------
    // S1-M1 Login & Account Lockout
    // ------------------------------------------------------------------
    static void kat01() {
        WebUI.comment('Admin logs in via /login; token and role-based landing are verified.')
        Map res = KBase.loginUi('01000000001', 'Admin@12345')
        KBase.verifyEqual(res.path, '/dashboard', 'admin landing path')
        KBase.waitText('Operations Center', 20)
        String token = KBase.jsGet("return localStorage.getItem('accessToken')") ?: ''
        KBase.verifyEqual(token.split('\\.').length, 3, 'JWT has three segments')
        String role = KBase.jsGet("return JSON.parse(localStorage.getItem('user')).role") ?: ''
        KBase.verifyEqual(role, 'admin', 'stored user role')
        KBase.verifyEqual(KBase.countCss('button[aria-label="Notifications"]'), 1, 'staff sees alert bell')
    }

    static void kat02() {
        WebUI.comment('Receptionist logs in and lands on the Check In page.')
        Map res = KBase.loginUi('01000000003', 'Recept@12345')
        KBase.verifyEqual(res.path, '/dashboard/checkins', 'receptionist landing path')
        KBase.waitText('Check In', 20)
        KBase.verifyEqual(KBase.textCss('h1'), 'Check In', 'check-in heading')
    }

    static void kat03() {
        WebUI.comment('Physiotherapist logs in and lands on Clinical Management.')
        Map res = KBase.loginUi('01000000002', 'Physio@12345')
        KBase.verifyEqual(res.path, '/dashboard/physio', 'physio landing path')
        KBase.waitText('Clinical Management', 20)
        KBase.verifyEqual(KBase.countXp("//nav//button[normalize-space()='Check-in']"), 0, 'physio nav has no Check-in')
    }

    static void kat04() {
        WebUI.comment('Patient logs in and lands on the read-only portal without an alert bell.')
        Map res = KBase.loginUi('01112345678', 'Patient@123')
        KBase.verifyEqual(res.path, '/dashboard/portal', 'patient landing path')
        KBase.waitText('REMAINING SESSIONS', 20)
        KBase.verifyContains(KBase.bodyText(), 'Ahmed Mohamed Ali', 'patient name on portal')
        KBase.verifyEqual(KBase.countCss('button[aria-label="Notifications"]'), 0, 'patient has no alert bell')
    }

    static void kat05() {
        WebUI.comment('Submit button enablement and password visibility toggle on the login form.')
        KBase.openLogin('en')
        KBase.verifyEqual(KBase.attrCss('#login-submit', 'disabled') != '' && KBase.jsGet("return document.querySelector('#login-submit').disabled") == 'true', true, 'submit disabled when empty')
        KBase.setCss('#login-phone', '01000000003')
        KBase.verifyEqual(KBase.jsGet("return document.querySelector('#login-submit').disabled") == 'true', true, 'submit still disabled with phone only')
        KBase.setCss('#login-password', 'Recept@12345')
        KBase.verifyEqual(KBase.jsGet("return document.querySelector('#login-submit').disabled") == 'false', true, 'submit enabled when both fields are filled')
        KBase.verifyEqual(KBase.attrCss('#login-password', 'type'), 'password', 'password initially hidden')
        KBase.jsClickXp("//input[@id='login-password']/following-sibling::button")
        KBase.waitUntil({ KBase.attrCss('#login-password', 'type') == 'text' }, WAIT_SEC, 'password revealed')
        KBase.verifyEqual(KBase.attrCss('#login-password', 'value'), 'Recept@12345', 'value preserved when revealed')
        KBase.jsClickXp("//input[@id='login-password']/following-sibling::button")
        KBase.waitUntil({ KBase.attrCss('#login-password', 'type') == 'password' }, WAIT_SEC, 'password hidden again')
    }

    static void kat06() {
        WebUI.comment('Wrong password for a disposable account and an unregistered valid phone both show the generic error.')
        Map staff = KBase.createStaff('receptionist', 'Staff@1234')
        KBase.openLogin('en')
        Map wrong = KBase.submitLogin(staff.phone, 'WrongPass@1')
        KBase.verifyEqual(wrong.path, '/login', 'wrong password stays on login')
        KBase.verifyEqual(wrong.alert, 'Invalid phone number or password', 'wrong password alert')
        Map unknown = KBase.submitLogin('01099999999', 'Staff@1234')
        KBase.verifyEqual(unknown.path, '/login', 'unknown phone stays on login')
        KBase.verifyEqual(unknown.alert, 'Invalid phone number or password', 'unknown phone alert')
        KBase.verifyEqual(KBase.jsGet("return localStorage.getItem('accessToken')") == null, true, 'no token stored')
    }

    static void kat07() {
        WebUI.comment('Invalid phone formats are rejected with the generic login error.')
        KBase.openLogin('en')
        for (String phone : ['01312345678', '0101234567', '010123456789']) {
            Map res = KBase.submitLogin(phone, 'Staff@1234')
            KBase.verifyEqual(res.path, '/login', "invalid phone ${phone} stays on login")
            KBase.verifyEqual(res.alert, 'Invalid phone number or password', "invalid phone ${phone} shows generic error")
        }
    }

    static void kat08() {
        WebUI.comment('Five wrong passwords lock a disposable account; the next correct password is refused with the lock message.')
        Map staff = KBase.createStaff('receptionist', 'Staff@1234')
        KBase.openLogin('en')
        for (int i = 1; i <= 5; i++) {
            Map res = KBase.submitLogin(staff.phone, 'BadPass@' + i)
            KBase.verifyEqual(res.path, '/login', "attempt ${i} stays on login")
            KBase.verifyEqual(res.alert, 'Invalid phone number or password', "attempt ${i} remains generic")
        }
        Map blocked = KBase.submitLogin(staff.phone, staff.password)
        KBase.verifyEqual(blocked.path, '/login', 'locked account stays on login')
        KBase.verifyContains(blocked.alert, 'Account locked. Try again in 15 minutes', 'lockout alert')
        KBase.verifyEqual(KBase.jsGet("return localStorage.getItem('accessToken')") == null, true, 'no token after locked attempt')
    }

    static void kat09() {
        WebUI.comment('A deactivated disposable staff account is refused with the inactive-account message.')
        Map staff = KBase.createStaff('receptionist', 'Staff@1234')
        KBase.setStaffActive(staff.id, false)
        KBase.openLogin('en')
        Map res = KBase.submitLogin(staff.phone, staff.password)
        KBase.verifyEqual(res.path, '/login', 'inactive account stays on login')
        KBase.verifyContains(res.alert, 'This account is inactive', 'inactive account alert')
        KBase.verifyEqual(KBase.jsGet("return localStorage.getItem('accessToken')") == null, true, 'no token for inactive account')
    }

    static void kat10() {
        WebUI.comment('Arabic RTL default and live switch to English on the login page.')
        KBase.openLogin('ar')
        KBase.verifyEqual(KBase.jsGet('return document.documentElement.dir'), 'rtl', 'Arabic direction')
        KBase.verifyEqual(KBase.textCss('h2'), 'مرحباً بعودتك', 'Arabic welcome heading')
        KBase.verifyEqual(KBase.textCss('#login-submit'), 'دخول لوحة التحكم', 'Arabic submit label')
        KBase.clickCss('#language-toggle')
        KBase.waitUntil({ KBase.jsGet('return document.documentElement.lang') == 'en' }, WAIT_SEC, 'switch to English')
        KBase.verifyEqual(KBase.textCss('h2'), 'Welcome back', 'English welcome heading')
        KBase.verifyEqual(KBase.textCss('#login-submit'), 'Sign in to Dashboard', 'English submit label')
    }

    // ------------------------------------------------------------------
    // S1-M2 Password Change & Session Security
    // ------------------------------------------------------------------
    static void openChangeModal() {
        KBase.jsClickCss('button[aria-label="User menu"]')
        KBase.waitXpVisible("//button[normalize-space()='Change Password']")
        KBase.jsClickXp("//button[normalize-space()='Change Password']")
        KBase.waitVisible('dialog[open]')
        KBase.waitVisible('#input-current-password')
    }

    static void fillChangeForm(String currentPw, String newPw, String confirmPw) {
        KBase.setCss('#input-current-password', currentPw)
        KBase.setCss('#input-new-password', newPw)
        KBase.setCss('#input-confirm-password', confirmPw)
    }

    static String modalError() {
        KBase.waitVisible('dialog[open] p.text-red-500')
        return KBase.textCss('dialog[open] p.text-red-500')
    }

    static String modalSuccess() {
        KBase.waitVisible('dialog[open] .bg-emerald-50')
        return KBase.textCss('dialog[open] .bg-emerald-50')
    }

    static void closeModalByX() {
        KBase.clickCss('dialog[open] button[aria-label="Close"]')
        KBase.waitGoneCss('dialog[open]')
    }

    static void closeModalByButton() {
        KBase.clickXp("//dialog[@open]//button[normalize-space()='Close']")
        KBase.waitGoneCss('dialog[open]')
    }

    static void kat11() {
        WebUI.comment('Change Password modal opens from the user menu; empty submit is rejected and closing with X resets the form.')
        Map staff = KBase.createStaff('receptionist', 'Staff@1234')
        Map auth = KBase.loginApi(staff.phone, staff.password)
        KBase.openWithAuth(auth, '/dashboard/checkins')
        openChangeModal()
        KBase.verifyEqual(KBase.textCss('dialog[open] h2'), 'Change Password', 'modal title')
        KBase.verifyEqual(KBase.attrCss('#input-current-password', 'type'), 'password', 'current password masked')
        KBase.clickCss('#btn-change-password')
        KBase.verifyEqual(modalError(), 'All fields are required', 'empty form error')
        closeModalByX()
        openChangeModal()
        KBase.verifyEqual(KBase.attrCss('#input-current-password', 'value'), '', 'current password cleared after X')
        KBase.verifyEqual(KBase.attrCss('#input-new-password', 'value'), '', 'new password cleared after X')
        KBase.verifyEqual(KBase.countCss('dialog[open] p.text-red-500'), 0, 'error cleared after reopen')
    }

    static void kat12() {
        WebUI.comment('New password below 6 characters is rejected client-side.')
        Map staff = KBase.createStaff('receptionist', 'Staff@1234')
        KBase.openWithAuth(KBase.loginApi(staff.phone, staff.password), '/dashboard/checkins')
        openChangeModal()
        fillChangeForm('Staff@1234', 'Ab1@1', 'Ab1@1')
        KBase.clickCss('#btn-change-password')
        KBase.verifyEqual(modalError(), 'New password must be at least 6 characters', 'client minimum error')
        KBase.verifyEqual(KBase.countCss('dialog[open] .bg-emerald-50'), 0, 'no success panel')
    }

    static void kat13() {
        WebUI.comment('Six-character new password passes the client check but fails the server minimum of 8 characters.')
        Map staff = KBase.createStaff('receptionist', 'Staff@1234')
        KBase.openWithAuth(KBase.loginApi(staff.phone, staff.password), '/dashboard/checkins')
        openChangeModal()
        fillChangeForm('Staff@1234', 'Abc@12', 'Abc@12')
        KBase.clickCss('#btn-change-password')
        String err = modalError()
        KBase.verifyContains(err, 'shorter than the minimum allowed length (8)', 'server min-8 error')
        KBase.verifyContains(err, 'Abc@12', 'dev error names rejected value')
        KBase.verifyEqual(KBase.countCss('dialog[open] .bg-emerald-50'), 0, 'no success panel')
    }

    static void kat14() {
        WebUI.comment('Mismatched confirmation blocks password change.')
        Map staff = KBase.createStaff('receptionist', 'Staff@1234')
        KBase.openWithAuth(KBase.loginApi(staff.phone, staff.password), '/dashboard/checkins')
        openChangeModal()
        fillChangeForm('Staff@1234', 'Newpass@123', 'Newpass@124')
        KBase.clickCss('#btn-change-password')
        KBase.verifyEqual(modalError(), 'Passwords do not match', 'mismatch error')
        KBase.verifyEqual(KBase.countCss('dialog[open] .bg-emerald-50'), 0, 'no success panel')
    }

    static void kat15() {
        WebUI.comment('Wrong current password surfaces the server error and closing the modal keeps the session.')
        Map staff = KBase.createStaff('receptionist', 'Staff@1234')
        KBase.openWithAuth(KBase.loginApi(staff.phone, staff.password), '/dashboard/checkins')
        openChangeModal()
        fillChangeForm('WrongPass@1', 'Newpass@123', 'Newpass@123')
        KBase.clickCss('#btn-change-password')
        KBase.verifyEqual(modalError(), 'Current password is incorrect', 'wrong current password error')
        closeModalByX()
        KBase.verifyEqual(KBase.currentPath(), '/dashboard/checkins', 'still on dashboard after closing')
    }

    static void kat16() {
        WebUI.comment('Valid password change succeeds; after logout the old password fails and the new password logs in.')
        Map staff = KBase.createStaff('receptionist', 'Staff@1234')
        KBase.openWithAuth(KBase.loginApi(staff.phone, staff.password), '/dashboard/checkins')
        openChangeModal()
        fillChangeForm('Staff@1234', 'Zz@12345', 'Zz@12345')
        KBase.clickCss('#btn-change-password')
        KBase.verifyContains(modalSuccess(), 'Password changed successfully', 'success message')
        closeModalByButton()
        KBase.logoutViaMenu()
        KBase.openLogin('en')
        Map oldAttempt = KBase.submitLogin(staff.phone, 'Staff@1234')
        KBase.verifyEqual(oldAttempt.path, '/login', 'old password rejected')
        KBase.verifyEqual(oldAttempt.alert, 'Invalid phone number or password', 'old password alert')
        Map newAttempt = KBase.submitLogin(staff.phone, 'Zz@12345')
        KBase.verifyEqual(newAttempt.path, '/dashboard/checkins', 'new password lands on dashboard')
    }

    static void kat17() {
        WebUI.comment('Logout clears local session and a protected route redirects back to login.')
        KBase.loginUi('01000000003', 'Recept@12345')
        KBase.waitPath('/dashboard/checkins')
        KBase.logoutViaMenu()
        KBase.verifyEqual(KBase.jsGet("return localStorage.getItem('accessToken')") == null, true, 'access token removed')
        KBase.verifyEqual(KBase.jsGet("return localStorage.getItem('user')") == null, true, 'user removed')
        KBase.navigate('/dashboard')
        KBase.waitPath('/login')
        KBase.waitVisible('#login-phone')
    }

    static void kat18() {
        WebUI.comment('Patient changes password from the portal key icon and logs in with the new password.')
        Map patient = KBase.createPatient()
        Map first = KBase.loginUi(patient.phone, 'Patient@123')
        KBase.verifyEqual(first.path, '/dashboard/portal', 'patient lands on portal')
        KBase.jsClickCss('button[title="Change Password"]')
        KBase.waitVisible('dialog[open]')
        fillChangeForm('Patient@123', 'PatNew@9876', 'PatNew@9876')
        KBase.clickCss('#btn-change-password')
        KBase.verifyContains(modalSuccess(), 'Password changed successfully', 'portal change success')
        closeModalByButton()
        KBase.logoutViaMenu()
        KBase.openLogin('en')
        Map oldAttempt = KBase.submitLogin(patient.phone, 'Patient@123')
        KBase.verifyEqual(oldAttempt.path, '/login', 'old patient password rejected')
        Map newAttempt = KBase.submitLogin(patient.phone, 'PatNew@9876')
        KBase.verifyEqual(newAttempt.path, '/dashboard/portal', 'new patient password logs in')
        KBase.waitText(patient.name, 20)
    }

    static void kat19() {
        WebUI.comment('Reusing the current password is accepted (no password-history rule).')
        Map staff = KBase.createStaff('receptionist', 'Staff@1234')
        KBase.openWithAuth(KBase.loginApi(staff.phone, staff.password), '/dashboard/checkins')
        openChangeModal()
        fillChangeForm('Staff@1234', 'Staff@1234', 'Staff@1234')
        KBase.clickCss('#btn-change-password')
        KBase.verifyContains(modalSuccess(), 'Password changed successfully', 'same-password change succeeds')
    }

    static void kat20() {
        WebUI.comment('After a successful change the user stays signed in and the new password works for a fresh API login.')
        Map staff = KBase.createStaff('receptionist', 'Staff@1234')
        KBase.openWithAuth(KBase.loginApi(staff.phone, staff.password), '/dashboard/checkins')
        String tokenBefore = KBase.jsGet("return localStorage.getItem('accessToken')")
        openChangeModal()
        fillChangeForm('Staff@1234', 'Newpass@123', 'Newpass@123')
        KBase.clickCss('#btn-change-password')
        KBase.verifyContains(modalSuccess(), 'Password changed successfully', 'success message')
        closeModalByButton()
        KBase.verifyEqual(KBase.currentPath(), '/dashboard/checkins', 'still signed in after close')
        KBase.verifyEqual(KBase.jsGet("return localStorage.getItem('accessToken')"), tokenBefore, 'access token unchanged')
        Map newLogin = KBase.loginApi(staff.phone, 'Newpass@123')
        KBase.verifyEqual(newLogin.user.phone, staff.phone, 'new password API login works')
        Map oldLogin = KBase.api('POST', '/auth/login', null, [phone: staff.phone, password: 'Staff@1234'])
        KBase.verifyEqual(oldLogin.status, 500, 'old password API login rejected')
    }
}
