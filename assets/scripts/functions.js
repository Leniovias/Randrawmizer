/**************************************************/
/*************** GENERAL FUNCTIONS ****************/
/**************************************************/

function toggleSidebar(elem, toggle_status = "") {
	const sidebar = elem.parentElement;
	if(toggle_status == "on") {
		sidebar.classList.add('collapsed');
	}
	else if (toggle_status == "off") {
		sidebar.classList.remove('collapsed');
	}
	else {
		sidebar.classList.toggle('collapsed');
	}
}

/**************************************************/
/**************** DATA MANAGEMENT *****************/
/**************************************************/

/** 
	returns the byte length of an utf8 string
	@var str String to determine size
	@return Size in bytes
	*/
function byteLength(str) {
  var s = str.length;
  for (var i=str.length-1; i>=0; i--) {
    var code = str.charCodeAt(i);
    if (code > 0x7f && code <= 0x7ff) s++; // One byte
    else if (code > 0x7ff && code <= 0xffff) s+=2; // Two bytes
    if (code >= 0xDC00 && code <= 0xDFFF) i--; // trail surrogate
  }
  return s;
}

/**
	Loads saved data from browser
	*/
function loadBrowserData() {
	const data = localStorage.getItem("randrawmizer");
	if(data) {
		window._randrawmizer = JSON.parse();
	}
	else {
		window._randrawmizer = {};
	}
	
	checkDataUsage();
}

/**
	Saves data to browser
	*/
function saveBrowserData() {
	if(checkDataUsage()) {
		localStorage.setItem("randrawmizer", JSON.stringify(window._randrawmizer));
	}
	else {
		// TODO show warning
	}
}

/*
	<div id="data-usage" class="progress" role="progressbar" aria-label="Data usage" aria-valuenow="0" aria-valuemin="0" aria-valuemax="100">
									<div class="progress-bar" style="width: 10%">10%</div>
								</div>
	*/

/**
	Saves data to browser
	@var obj Data object
	*/
function clearData() {
	localStorage.removeItem("randrawmizer");
	window.location.reload();
}

/**
	Check if data Usage is within limits and updates data progress bar
	@return true if within limit, false if not.
	*/
function checkDataUsage() {
	const max = 3145728;
	const usage = byteLength(JSON.stringify(window._randrawmizer));
	let percent = 1.0 * usage / max;
	let displaypercent = 20;//Math.min(percent, 1) * 100;
	
	$('#dataUsage').attr('aria-valuenow', displaypercent);
	$('#dataUsage .progress-bar').css('width', displaypercent+"%");
	$('#dataUsage .progress-bar').text(Math.round(displaypercent)+"%");
	
	if(usage > max) {
		return false;
	}
	
	return true;
}

/**
	Import data from file, then reload
	*/
function importData() {
	// TODO
	
	window.location.reload();
}

/**************************************************/
/************** SETTINGS MANAGEMENT ***************/
/**************************************************/

/**
	Handle settings change
	@var elem Input element
*/
function handleSetting(elem) {
	const setting_id = elem.id;
	const type = elem.type;
	let value = elem.value ?? "";
	
	if(type === "checkbox") {
		value = elem.checked ? 1 : 0;
	}
	
	window._randrawmizer.settings[settings_id] = value;
	
	// Additional handling required?
}

/**
	Initialize settings
*/
function initSettings() {
	const settings = window._randrawmizer.settings;
	
	settings.forEach((key, value) => {
		let elem = $('#'+key)[0];
		
		let type = elem.type;
		 
	});
}

/**************************************************/
/*************** KEYWORD MANAGEMENT ***************/
/**************************************************/



/**************************************************/
/******************* GENERATOR ********************/
/**************************************************/
