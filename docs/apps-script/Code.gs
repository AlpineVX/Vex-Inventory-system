// ============================================================================
// VEX ROBOTICS INVENTORY CONTROL - GOOGLE APPS SCRIPT
// Paste this code into Extensions > Apps Script in your Google Spreadsheet.
// Then click 'Deploy' > 'New deployment' (or 'Manage deployments') > Select 'Web app'
// Set 'Execute as': 'Me'
// Set 'Who has access': 'Anyone'  <-- CRITICAL to allow web checkouts!
// ============================================================================
// NOTE: 
// 1. doGet reads from ALL pages/sheets in your spreadsheet and reads live formula results!
// 2. doPost ONLY affects and appends to LOGS, so all your ARRAYFORMULA / MAP / XLOOKUP 
//    formulas in your category sheets remain 100% intact and compute statuses automatically!
// ============================================================================

function doGet(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  
  // 1. Read all logs from LOGS sheet
  var logsSheet = ss.getSheetByName("LOGS");
  var logsData = [];
  if (logsSheet) {
    var raw = logsSheet.getDataRange().getValues();
    if (raw.length > 1) {
      logsData = raw.slice(1); // Exclude header row
    }
  }
  
  // 2. ONLY scan genuine inventory category sheets (exclude Dashboard, reports, lookups, pack list, logs, motors)
  var validInventorySheets = {
    "OPTICAL": true,
    "DISTANCE": true,
    "INERTIAL": true,
    "ROTATIONAL": true,
    "SOLENOIDS": true,
    "SOLENOID": true,
    "RADIO": true,
    "BRAIN": true
  };

  var allSheets = ss.getSheets();
  var inventory = [];
  var seenIds = {};
  
  for (var s = 0; s < allSheets.length; s++) {
    var sheet = allSheets[s];
    var sheetName = sheet.getName().trim();
    if (!validInventorySheets[sheetName.toUpperCase()]) continue;
    
    var data = sheet.getDataRange().getValues();
    if (data.length <= 1) continue;

    for (var i = 1; i < data.length; i++) {
      var row = data[i];
      var col0 = String(row[0] || "").trim(); // Item Name
      var col1 = String(row[1] || "").trim(); // Item ID
      
      var itemId = col1 || col0;
      var itemName = col0 || (sheetName + " #" + itemId);
      
      if (!itemId && !col0) continue;

      // Validate Item ID: must strictly be a genuine VEX hardware ID, never a formula, date, or word phrase
      var cleanId = itemId.replace(/s+/g, "").toUpperCase();
      if (!/^VEX(S-[A-Z0-9]+|SOL|B|R)-d+$/.test(cleanId) && !/^VEX-O-d+$/.test(cleanId)) continue;
      
      var key = cleanId;
      if (seenIds[key]) continue;
      seenIds[key] = true;

      // Sanitize Item Name against formulas, errors, or random words
      if (!itemName || itemName.indexOf("#") !== -1 || itemName.indexOf("=") !== -1 || /^(DASHBOARD|TEAM|WEEKLY|COMPETITION|LIST|AUDIT|LOG|TOTAL|FASTEST|MOST|AVERAGE|OVERDUE|RESPONSIBLE|UTILIZATION|AVAILABLE|CHECKED|STATUS|BREAKDOWN|SUMMARY|SPEED|COUNT|HOURS|DAYS|FORMULA|NOTHING|REPORT|LIVE)/i.test(itemName)) {
        itemName = sheetName + " " + cleanId;
      }

      // Status evaluated directly from your ARRAYFORMULA/XLOOKUP formulas in Google Sheets
      var status = row[3] ? String(row[3]).trim() : "Available";
      var currentUser = row[4] ? String(row[4]).trim() : "";
      var dateOut = row[5] ? row[5].toString() : "";
      var notes = row[6] ? String(row[6]).trim() : "";
      var timesCheckedOut = row[8] ? Number(row[8]) || 0 : 0;

      inventory.push({
        itemName: itemName,
        itemId: itemId,
        category: row[2] ? String(row[2]).trim() : sheetName,
        status: status,
        currentUser: currentUser,
        dateOut: dateOut,
        notes: notes,
        timesCheckedOut: timesCheckedOut,
        sheetSource: sheetName
      });
    }
  }

  var response = {
    status: "success",
    count: inventory.length,
    inventory: inventory,
    items: inventory,
    logs: logsData
  };

  return ContentService.createTextOutput(JSON.stringify(response))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    var contents = e && e.postData && e.postData.contents ? e.postData.contents : "{}";
    var requestData = JSON.parse(contents);
    var action = requestData.action || "Check Out";
    var itemId = String(requestData.itemId || "").trim();
    var team = String(requestData.team || "").trim();
    var notes = String(requestData.notes || "").trim();
    var userEmail = String(requestData.userEmail || requestData.email || "").trim();
    var category = String(requestData.category || requestData.sensorType || "").trim();
    var rawNum = requestData.number;
    var number = "";
    if (typeof rawNum === "number") {
      number = rawNum;
    } else if (typeof rawNum === "string" && /^d+$/.test(rawNum.trim())) {
      number = parseInt(rawNum.trim(), 10);
    } else {
      var match = itemId.match(/(d+)s*$/) || itemId.match(/d+/);
      number = match ? parseInt(match[1] || match[0], 10) : "";
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    
    // Ensure LOGS sheet exists and append record ONLY to LOGS
    // Leaves all category sheets and formulas 100% untouched!
    var logsSheet = ss.getSheetByName("LOGS");
    if (!logsSheet) {
      logsSheet = ss.insertSheet("LOGS");
      logsSheet.appendRow(["Timestamp", "Item ID", "Action", "Team", "Notes", "Borrower Email", "Category", "Number"]);
      logsSheet.setFrozenRows(1);
    }
    
    logsSheet.appendRow([
      new Date().toISOString(),
      itemId,
      action,
      team,
      notes,
      userEmail,
      category,
      number
    ]);

    return ContentService.createTextOutput(JSON.stringify({
      status: "success",
      message: "Recorded " + action + " for " + itemId + " in LOGS sheet",
      itemId: itemId,
      action: action
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: err.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}
