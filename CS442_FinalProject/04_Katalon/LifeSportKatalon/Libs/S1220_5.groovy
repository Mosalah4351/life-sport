import com.kms.katalon.core.logging.KeywordLogger
import com.kms.katalon.core.exception.StepFailedException
import com.kms.katalon.core.reporting.ReportUtil
import com.kms.katalon.core.main.TestCaseMain
import com.kms.katalon.core.testdata.TestDataColumn
import com.kms.katalon.core.testcase.TestCaseBinding
import com.kms.katalon.core.driver.internal.DriverCleanerCollector
import com.kms.katalon.core.model.FailureHandling
import com.kms.katalon.core.configuration.RunConfiguration
import static com.kms.katalon.core.testcase.TestCaseFactory.findTestCase
import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import static com.kms.katalon.core.testdata.TestDataFactory.findTestData


import com.katalon.execution.application.ExecutionMain

Map<String, String> suiteProperties = new HashMap<String, String>();

suiteProperties.put('rerunTestFailImmediately', 'false')
suiteProperties.put('retryCount', '0')
suiteProperties.put('name', 'S4-M2 Doctor Visit Notes & Acknowledgment Gate')
suiteProperties.put('description', 'S4-M2 Doctor Visit Notes & Acknowledgment Gate - 10 Katalon WebUI cases')
suiteProperties.put('id', 'Test Suites/S4/S4-M2 Doctor Visit Notes & Acknowledgment Gate')
 

DriverCleanerCollector.getInstance().addDriverCleaner(new com.kms.katalon.core.webui.contribution.WebUiDriverCleaner())
DriverCleanerCollector.getInstance().addDriverCleaner(new com.kms.katalon.core.mobile.contribution.MobileDriverCleaner())
DriverCleanerCollector.getInstance().addDriverCleaner(new com.kms.katalon.core.cucumber.keyword.internal.CucumberDriverCleaner())
DriverCleanerCollector.getInstance().addDriverCleaner(new com.kms.katalon.core.windows.keyword.contribution.WindowsDriverCleaner())
DriverCleanerCollector.getInstance().addDriverCleaner(new com.kms.katalon.core.llm.keyword.contribution.LlmDriverCleaner())
DriverCleanerCollector.getInstance().addDriverCleaner(new com.kms.katalon.core.testng.keyword.internal.TestNGDriverCleaner())



RunConfiguration.setExecutionSettingFile("D:\\construction quality project\\cs442\\submission\\04_Katalon\\LifeSportKatalon\\Reports\\20261220_023212\\S4\\S4-M2 Doctor Visit Notes & Acknowledgment Gate\\20261220_023212\\execution.properties")

TestCaseMain.beforeStart()

new ExecutionMain().init();

TestCaseMain.startTestSuite('Test Suites/S4/S4-M2 Doctor Visit Notes & Acknowledgment Gate', suiteProperties, new File("D:\\construction quality project\\cs442\\submission\\04_Katalon\\LifeSportKatalon\\Reports\\20261220_023212\\S4\\S4-M2 Doctor Visit Notes & Acknowledgment Gate\\20261220_023212\\testCaseBinding"))
