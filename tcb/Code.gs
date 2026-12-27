/**
 * ICSSR-RMC Submission Backend (Google Apps Script)
 * 1. Create a Google Sheet & Google Drive Folder for uploaded PDFs.
 * 2. Paste your FOLDER_ID below.
 * 3. Deploy > New Deployment > Web App (Execute as: Me, Who has access: Anyone).
 * 4. Copy the Web App URL into SUBMISSION_ENDPOINT_URL inside assets/js/main.js.
 */

const FOLDER_ID = "PASTE_YOUR_GOOGLE_DRIVE_FOLDER_ID_HERE";
const SHEET_NAME = "Applications";

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
      sheet.appendRow([
        "Timestamp", "Reference ID", "Full Name", "Email", "Phone", "Gender",
        "Category", "State", "Quota", "Academic Status", "Discipline", "Reg Year",
        "Institution", "Supervisor", "Research Topic", "Software Level", "Prev RMC",
        "Accommodation", "Laptop", "SOP", "PDF Drive Link", "Review Status"
      ]);
    }

    let fileUrl = "No file attached";
    if (data.pdfBase64 && FOLDER_ID !== "PASTE_YOUR_GOOGLE_DRIVE_FOLDER_ID_HERE") {
      const blob = Utilities.newBlob(
        Utilities.base64Decode(data.pdfBase64),
        "application/pdf",
        `${data.referenceId}_${data.fullName.replace(/\s+/g, "_")}.pdf`
      );
      const file = DriveApp.getFolderById(FOLDER_ID).createFile(blob);
      fileUrl = file.getUrl();
    }

    sheet.appendRow([
      new Date(), data.referenceId, data.fullName, data.email, data.phone, data.gender,
      data.socialCategory, data.state, data.quota, data.academicStatus, data.discipline, data.regYear,
      data.institution, data.supervisor, data.researchTopic, data.softwareLevel, data.prevRmc,
      data.accommodation, data.laptop, data.sop, fileUrl, "Received"
    ]);

    if (data.email) {
      MailApp.sendEmail({
        to: data.email,
        subject: `ICSSR-RMC Application Received | Ref: ${data.referenceId}`,
        htmlBody: `
          <p>Dear <strong>${data.fullName}</strong>,</p>
          <p>Thank you for applying to the <strong>10-Day ICSSR-Sponsored Research Methodology Course (TCB – RMC)</strong> hosted by the Department of Geography, Shri Baldev Post Graduate College, Baragaon, Varanasi.</p>
          <p><strong>Reference ID:</strong> ${data.referenceId}<br>
          <strong>Quota Category:</strong> ${data.quota}<br>
          <strong>Institution:</strong> ${data.institution}</p>
          <p>Shortlisted scholars will be intimated via email after Screening Committee review.</p>
          <p>Warm regards,<br><strong>Dr. Uma Kant Singh</strong><br>Course Director, ICSSR-RMC<br>Department of Geography, Shri Baldev P.G. College, Baragaon, Varanasi</p>
        `
      });
    }

    return ContentService
      .createTextOutput(JSON.stringify({ status: "success", referenceId: data.referenceId }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: "error", message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
