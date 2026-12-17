/**************************************************/
/*************** GENERAL FUNCTIONS ****************/
/**************************************************/

function toggleSidebar(elem, toggle_status = "") {
	const sidebar = $(elem.parentElement);
	if(toggle_status == "on") {
		$('body').addClass('sidebar-open');
		sidebar.removeClass('collapsed');
	}
	else if (toggle_status == "off") {
		$('body').removeClass('sidebar-open');
		sidebar.addClass('collapsed');
	}
	else {
		$('body').toggleClass('sidebar-open');
		sidebar.toggleClass('collapsed');
	}
}

function closeSidebar() {
	$('body').removeClass('sidebar-open');
	$('nav.sidebar').addClass('collapsed');
}

function getTemplate(id) {
	const template = document.querySelector(id);
	return document.importNode(template.content, true);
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
		const data_parsed = JSON.parse(data);
		if(data_parsed.settings) {
			window._randrawmizer = data_parsed;
		}
	}
	
	console.log(data);
	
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
	let displaypercent = Math.min(percent, 1) * 100;
	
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
	verified = false;
	// TODO
	
	
	if(verified) {
		saveBrowserData();
		window.location.reload();
	}
	else {
		// TODO show error
	}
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
/*************** FOLDER MANAGEMENT ****************/
/**************************************************/

function addFolder() {
	const input_element = $("#addfolder");
	
	if(input_element.val().trim() === "") {
		alert("FEHLERMELDUNG: ORDNERNAME LEER");
		// TODO show error
	}
	else {
		let folder = {
			id: window._randrawmizer.settings.ids.folders++,
			name: input_element.val(),
			active: 0
		}
		
		window._randrawmizer.folders[folder.id] = folder;
		window._randrawmizer.folder_sort_order.push(folder.id);
		input_element.val('');
		
		initFolder(folder);
		
		// Persist
		saveBrowserData();
	}
}

function toggleFolder(elem) {
	const folder_elem = $(elem).closest('details')[0];
	const folder_id = folder_elem.id.substring(2);
	
	window._randrawmizer.folders[folder_id].active = (elem.checked ? 1 : 0);
	$(folder_elem).toggleClass('inactive', !elem.checked);
	
	saveBrowserData();
}

function renameFolder(elem) {
	const folder_elem = $(elem).closest('details')[0];
	const folder_id = folder_elem.id.substring(2);
	
	if(elem.value.trim() === "") {
		alert("FEHLERMELDUNG: ORDNERNAME LEER");
		// TODO show error
		
		elem.value = window._randrawmizer.folders[folder_id].name;
	}
	else {
		window._randrawmizer.folders[folder_id].name = elem.value;
		
		saveBrowserData();
	}
}

function sortFolder(folder_elem) {
	const parent = folder_elem.parentNode;
	const new_ix = Array.prototype.indexOf.call(parent.children, folder_elem) - 1;
	const folder_id = parseInt(folder_elem.id.substring(2));
	
	// remove element from sort order
	const old_ix = window._randrawmizer.folder_sort_order.indexOf(folder_id);
	if (old_ix !== -1) {
		window._randrawmizer.folder_sort_order.splice(old_ix, 1);
	}
	
	// reenter element to sort order
	window._randrawmizer.folder_sort_order.splice(new_ix, 0, folder_id);
	
	saveBrowserData();
}

function removeFolder(elem) {
	if(confirm("Do you really want to remove this folder? All keywords are going to be moved to the 'No folder' section!")) {
		const folder_elem = $(elem).closest('details')[0];
		const folder_id = parseInt(folder_elem.id.substring(2));
		
		// shift keywords
		// TODO
		
		// remove element from sort order
		const old_ix = window._randrawmizer.folder_sort_order.indexOf(folder_id);
		if (old_ix !== -1) {
			window._randrawmizer.folder_sort_order.splice(old_ix, 1);
		}
		
		// remove from data
		window._randrawmizer.folders[folder_id] = null;
		while (window._randrawmizer.folders.length > 0
			&& window._randrawmizer.folders[window._randrawmizer.folders.length - 1] === null) {
			window._randrawmizer.folders.pop();
		}
		
		// remove itself
		folder_elem.remove();
		
		saveBrowserData();
	}
}

function initFolder(folder) {
	const node = getTemplate("#folder-template");
	node.querySelector("details").id = "f_"+folder.id;
	node.querySelector("input.folder-name").value = folder.name;
	node.querySelector("input.folder-active").checked = folder.active;
	
	if(!folder.active) {
		node.querySelector("details").classList.add("inactive");
	}
	
	const folders = document.querySelector("#folders");
	folders.insertBefore(node, folders.querySelector("details:last-child"));
}

function recalculateFolderData() {
	
}

function makeKeywordsSortable(folders) {
	folders.sortable({
		connectWith: ".accordion-item",
		items: "> .accordion-body > .keyword",
		handle: ".draggable",tolerance: "pointer",
		helper: "clone",
		appendTo: "#keyword-container",
		start: function (event, ui) {
			// remember source
			const $sourceDetails = ui.item.closest("details.accordion-item");
			const rect = ui.item[0].getBoundingClientRect();
			const fallbackWidth = Math.min(window.innerWidth - 32, 320);
			const width = rect.width > 10 ? rect.width : fallbackWidth;
			const height = rect.height > 10 ? rect.height : ui.item.outerHeight() || 60;
			
			ui.item.data("sourceDetails", $sourceDetails);
			
			$("body").addClass("is-dragging-keyword");
			ui.item.closest("details.accordion-item").addClass("is-drag-source");
			ui.item.addClass("is-drag-origin");
			
			// Set layout of helper
			ui.helper
			.addClass("keyword-drag-helper")
			.css({
				width: width + "px",
				minWidth: width + "px",
				maxWidth: width + "px",
				height: height + "px",
				boxSizing: "border-box",
				flex: "none",
				margin: 0
			});
			
			// close tabs
		    $("details.accordion-item").prop("open", 0);
			
			requestAnimationFrame(function () {
				$(".accordion-item").sortable("refresh");
				$(".accordion-item").sortable("refreshPositions");
			});
		},
		over: function (event, ui) {
			$(this).closest("details.accordion-item").addClass("is-drop-target");
		},
		out: function (event, ui) {
			$(this).closest("details.accordion-item").removeClass("is-drop-target");
		},
		update: function (event, ui) {
			if (!ui.sender) {
				$(this).sortable("cancel");
			}
		},
		receive: function (event, ui) {
			if (ui.sender && ui.sender[0] !== this) {
				$("> .accordion-body", this).append(ui.item);
				$(this).prop("open", 1);
			}
		},
		stop: function (event, ui) {
			// Reopen tab if not same
			const $sourceDetails = ui.item.data("sourceDetails");
			const $currentDetails = ui.item.closest("details.accordion-item");
			
			if ($currentDetails.length) {
				$currentDetails.prop("open", true);
				} else if ($sourceDetails && $sourceDetails.length) {
				$sourceDetails.prop("open", true);
			}
			
			ui.item.removeData("sourceDetails");
			
			// post process
			$("body").removeClass("is-dragging-keyword");
			$("details.accordion-item").removeClass("is-drag-source is-drop-target");
			ui.item.removeClass("is-drag-origin");
		}
	});
}

/**************************************************/
/*************** KEYWORD MANAGEMENT ***************/
/**************************************************/

function initKeyword() {
	
}

/**************************************************/
/******************* GENERATOR ********************/
/**************************************************/
