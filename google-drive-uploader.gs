/**
 * Photo booth -> Google Drive uploader (birthday booth + New Year booth).
 *
 * Paste this into a Google Apps Script project (script.google.com), then
 * Deploy > New deployment > Web app, with "Execute as: Me" and
 * "Who has access: Anyone". Copy the web app link (ends in /exec) into the
 * booth's settings under "Google Drive upload link".
 *
 * Updating an existing deployment keeps the same link:
 * Deploy > Manage deployments > pencil icon > Version: New version > Deploy.
 *
 * Each booth says which folder it wants; only the folders listed below are
 * allowed. Folders are created the first time a photo arrives.
 */
const FOLDER_NAME = "Azalea's Birthday Photo Booth";   // used when a booth doesn't name a folder
const ALLOWED_FOLDERS = [FOLDER_NAME, "New Year 2027 Photo Booth"];

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const data = JSON.parse(e.postData.contents);
    if (!data.image) return reply({ ok: false, error: 'No photo in the request' });
    const target = ALLOWED_FOLDERS.indexOf(data.folder) >= 0 ? data.folder : FOLDER_NAME;
    const name = String(data.filename || 'photobooth.jpg').replace(/[^\w.-]+/g, '-');
    const type = /\.png$/i.test(name) ? 'image/png' : 'image/jpeg';
    const blob = Utilities.newBlob(Utilities.base64Decode(data.image), type, name);
    lock.waitLock(20000); // one photo at a time, so each folder is only created once
    const file = folder(target).createFile(blob);
    return reply({ ok: true, id: file.getId(), folder: target });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// "Test connection" in the booth settings calls this.
function doGet() {
  return reply({ ok: true, folder: FOLDER_NAME, folders: ALLOWED_FOLDERS });
}

function folder(name) {
  const found = DriveApp.getFoldersByName(name);
  return found.hasNext() ? found.next() : DriveApp.createFolder(name);
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
