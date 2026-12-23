/**************************************************/
/*************** GENERAL FUNCTIONS ****************/
/**************************************************/

function toggleSidebar(elem, toggle_status = "") {
	const $sidebar = $(elem.parentElement);
	if(toggle_status == "on") {
		$('body').addClass('sidebar-open');
		$sidebar.removeClass('collapsed');
	}
	else if (toggle_status == "off") {
		$('body').removeClass('sidebar-open');
		$sidebar.addClass('collapsed');
	}
	else {
		$('body').toggleClass('sidebar-open');
		$sidebar.toggleClass('collapsed');
	}
}

function closeSidebar() {
	$('body').removeClass('sidebar-open');
	$('nav.sidebar').addClass('collapsed');
}

function getTemplate(id) {
	const template = document.querySelector(id);
	return document.importNode(template.content, true).firstElementChild;
}

function changeMode(switch_to) {
	if(switch_to !== mode) {
		$('#keyword-container').attr('mode', switch_to);
		
		// Reset selects
		$('#keyword-category-field, #keyword-folder-field').val(switch_to == "edit" ? 0 : -2);
		$('#keyword-category-field').removeClass('tag-1 tag-2 tag-3 tag-c');
		
		// adjust search bar
		$('#search-field-container').toggleClass('xl:col-10', switch_to !== "select").toggleClass('xl:col-6', switch_to === "select");
		$('#search-field-actions').toggleClass('xl:col-2', switch_to !== "select").toggleClass('xl:col-6', switch_to === "select");
		
		resetSelection();
		
		mode = switch_to;
	}
}

function categoryFieldOnChange(elem) {
	$('#keyword-folder-field').prop('disabled', (elem.value === "-1"));
	
	$(elem).toggleClass('tag-1', elem.value === "1")
	.toggleClass('tag-2', elem.value === "2")
	.toggleClass('tag-3', elem.value === "3")
	.toggleClass('tag-c', elem.value === "-1");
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
		const data_parsed = JSON.parse(data, unserializeValue);
		if(data_parsed.settings) {
			window._randrawmizer = data_parsed;
			if(window._randrawmizer.folders.size === 0) {
				window._randrawmizer.settings.ids.folders = 1;
			}
			if(window._randrawmizer.keywords.size === 0) {
				window._randrawmizer.settings.ids.keywords = 1;
			}
			if(window._randrawmizer.todos.size === 0) {
				window._randrawmizer.settings.ids.todos = 1;
			}
		}
	}
	
	checkDataUsage();
}

/**
	Saves data to browser
*/
function saveBrowserData() {
	if(checkDataUsage()) {
		localStorage.setItem("randrawmizer", JSON.stringify(window._randrawmizer, serializeValue));
	}
	else {
		alert('You have exceeded the 3MB limit... impressive! Unfortunately this means that you can no longer save any data. Remove some keywords and folders to continue.')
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
	if(confirm("----- DANGER -----\n\n"
		+ "This will remove all your saved data on this site!\n\n"+
		"Are you sure you want to continue?")) {
		if(confirm("!!! FINAL WARNING !!!\n\n"
			+"If you have not exported your data, it will be lost!\n\n"
			+"THIS CANNOT BE UNDONE!\n\n"
			+"Do you really wish to continue?")) {
			localStorage.removeItem("randrawmizer");
			window.location.reload();
		}
	}
}

/**
	Check if data Usage is within limits and updates data progress bar
	@return true if within limit, false if not.
*/
function checkDataUsage(data = null) {
	const max = 3145728;
	const usage = byteLength(JSON.stringify(data ?? window._randrawmizer, serializeValue));
	let percent = 1.0 * usage / max;
	let displaypercent = Math.min(percent, 1) * 100;
	
	if(data === null) {
		$('#dataUsage').attr('aria-valuenow', displaypercent);
		$('#dataUsage .progress-bar').css('width', displaypercent+"%");
		$('#dataUsage .progress-bar').text(Math.round(displaypercent)+"%");
	}
	
	if(usage > max) {
		return false;
	}
	
	return true;
}

function getFileHash(data) {
	const str = JSON.stringify(data, serializeValue);
	
	let hash = 0x811c9dc5;
	for (let i = 0; i < str.length; i++) {
		hash ^= str.charCodeAt(i);
		hash = Math.imul(hash, 0x01000193);
	}
	return (hash >>> 0).toString(16).padStart(8, '0');
}

/**
	Import data from file, then reload
*/
async function importData() {
	verified = false;
	const backup = structuredClone(window._randrawmizer);
	
	const import_settings = $('#import_settings')[0].checked;
	const import_keywords = $('#import_keywords')[0].checked;
	const import_todos = $('#import_todos')[0].checked;
	
	// Check if import is possible
	if(!import_settings && !import_keywords && !import_todos) {
		alert("Import failed: Nothing selected to be imported!");
		return;
	}
	
	const file = $('#import_file')[0].files?.[0];
	if (!file) {
		alert("Import failed: No file selected!");
		return;
	}
	
	try {
		const data_raw = await file.text();
		const data = JSON.parse(data_raw, unserializeValue);
		const hash = data.hash ?? "";
		delete data.hash;
		
		if (!data || typeof data !== 'object') {
			throw new Error('Invalid file format');
		}
		
		if(!checkDataUsage(data_raw)) {
			throw new Error('File size too large');
		}
		
		if(hash !== getFileHash(data)) {
			throw new Error('Hash could not be validated; File has been changed');
		}
		
		// So far, so good
		verified = true;
		
		// Step 1: Settings
		if(import_settings) {
			if(!import_keywords) {
				delete data.settings.ids.folders;
				delete data.settings.ids.keywords;
			}
			if(!import_todos) {
				delete data.settings.ids.todos;				
			}
			
			window._randrawmizer.settings = data.settings;
		}
		
		// Step 2: Keywords
		if(import_keywords) {
			window._randrawmizer.folders = data.folders;
			window._randrawmizer.keywords = data.keywords;
			window._randrawmizer.nofolder_keywords = data.nofolder_keywords;
			window._randrawmizer.curse_keywords = data.curse_keywords;
			window._randrawmizer.folder_sort_order = data.folder_sort_order;
		}
		
		// Step 3: To-Do List
		if(import_todos) {
			window._randrawmizer.todos = data.todos;
		}
	}
	catch (err) {
		if(err.message.includes("is not valid JSON")) {
			alert("Import failed: Invalid data");
		}
		else {
			alert("Import failed: "+err.message);
		}
		window._randrawmizer = backup;
		return;
	}
	
	if(verified) {
		saveBrowserData();
		window.location.reload();
	}
	else {
		alert('Import failed: Data could not be verified');
		window._randrawmizer = backup;
	}
}

/**
	Export data to file
*/
async function exportData() {
	const to_export = structuredClone(window._randrawmizer);
	to_export.hash = getFileHash(to_export)
	const data = JSON.stringify(to_export, serializeValue);
	const filename = 'RanDRAWmizer_data_'+(new Date(new Date().toString().split('GMT')[0]+' UTC').toISOString().split('.')[0])+'.json';
	
	// Try browser dialog first
	if ('showSaveFilePicker' in window) {
		try {
			const handle = await window.showSaveFilePicker({
				id: "RanDRAWmizer",
				suggestedName: filename,
				types: [{
					accept: { 'application/json': ['.json'] },
				}],
			});
			
			const writable = await handle.createWritable();
			await writable.write(data);
			await writable.close();
			return;
		}
		catch (err) {
			if (err?.name === 'AbortError') return;
		}
	}
	
	// Fallback: Just download
	const blob = new Blob([data], { type: 'application/json;charset=utf-8' });
	const url = URL.createObjectURL(blob);
	
	const link = document.createElement('a');
	link.href = url;
	link.download = filename;
	document.body.appendChild(link);
	link.click();
	link.remove();
	
	setTimeout(() => URL.revokeObjectURL(url), 500);
}

/**************************************************/
/*************** DATA SERIALIZATION ***************/
/**************************************************/

function serializeValue(key, value) {
	if(value instanceof Set) {
		return {__type: "Set", value: Array.from(value)};
	}
	if(value instanceof Map) {
		return {__type: "Map", value: Array.from(value.entries())};
	}
	return value;
}

function unserializeValue(key, value) {
	if(value && typeof value === "object") {
		if(value.__type === "Set") {
			return new Set(value.value);
		}
		if(value.__type === "Map") {
			return new Map(value.value);
		}
	}
	return value;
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

/**************************************************/
/*************** FOLDER MANAGEMENT ****************/
/**************************************************/

function initFolder(folder, new_folder = false) {
	const node = getTemplate("#folder-template");
	node.id = "f_"+folder.id;
	$("input.folder-name", node).val(folder.name);
	$("input.folder-active", node).prop('checked', folder.active);
	
	// Change display when inactive
	$(node).toggleClass("inactive", !folder.active);
	
	// Add to dropdown
	$('#keyword-folder-field').append('<option value="'+folder.id+'">'+folder.name+'</option>');
	
	// insert
	const folders = $("#folders")[0];
	folders.insertBefore(node, $("details:last-child", folders)[0]);
	
	// Add drag/drop functionality
	if(new_folder) {
		makeKeywordsSortable($("#f_"+folder.id));
	}
	
	organizeFolder($("#f_"+folder.id));
}

function addFolder() {
	const input_element = $("#addfolder");
	
	if(input_element.val().trim() === "") {
		alert("Error: Folder name cannot be empty!");
	}
	else {
		let folder = {
			id: window._randrawmizer.settings.ids.folders++,
			name: input_element.val().trim(),
			active: 1,
			keywords: new Set()
		}
		
		window._randrawmizer.folders.set(folder.id, folder);
		window._randrawmizer.folder_sort_order.push(folder.id);
		input_element.val('');
		
		initFolder(folder, true);
		
		// Persist
		saveBrowserData();
	}
}

function removeFolder(elem, skip_confirm = false, skip_save = false) {
	if(skip_confirm || confirm("Do you really want to remove this folder? All keywords are going to be moved to the 'No folder' section!")) {
		const folder_elem = $(elem).closest('details')[0];
		const folder_id = parseInt(folder_elem.id.substring(2));
		
		// shift keywords
		const keyword_elems = $(".keyword", $(folder_elem)).get();
		if(keyword_elems.length > 0) {
			keyword_elems.forEach((keyword_elem) => {
				$('#nofolder .accordion-body')[0].append(keyword_elem);
				moveKeyword(keyword_elem);
				
			});
			organizeFolder($('#nofolder'));
		}
		
		
		// remove element from sort order
		const old_ix = window._randrawmizer.folder_sort_order.indexOf(folder_id);
		if (old_ix !== -1) {
			window._randrawmizer.folder_sort_order.splice(old_ix, 1);
		}
		
		// remove from data
		window._randrawmizer.folders.delete(folder_id);
		
		// remove from select
		$('#keyword-folder-field option[value="'+folder_id+'"]')[0].remove();
		
		// remove itself
		folder_elem.remove();
		
		if(!skip_save) {
			saveBrowserData();
		}
	}
}

function moveFolder(folder_elem) {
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

function renameFolder(elem) {
	const folder_elem = $(elem).closest('details')[0];
	const folder_id = parseInt(folder_elem.id.substring(2));
	
	if(elem.value.trim() === "") {
		alert("Error: Folder name cannot be empty!");
		
		elem.value = window._randrawmizer.folders.get(folder_id).name;
	}
	else {
		window._randrawmizer.folders.get(folder_id).name = elem.value;
		
		saveBrowserData();
	}
}

function toggleFolder(elem) {
	const folder_elem = $(elem).closest('details')[0];
	const folder_id = parseInt(folder_elem.id.substring(2));
	
	window._randrawmizer.folders.get(folder_id).active = (elem.checked ? 1 : 0);
	$(folder_elem).toggleClass('inactive', !elem.checked);
	
	saveBrowserData();
}

/**************************************************/
/*************** KEYWORD MANAGEMENT ***************/
/**************************************************/

function initKeyword(keyword, new_keyword = false) {
	const category_settings = window._randrawmizer.settings.categories;
	const node = (new_keyword
		? getTemplate("#keyword-template")
	: document.getElementById("k_"+keyword.id));
	node.id = "k_"+keyword.id;
	$("input.keyword-name", node).val(keyword.name);
	$("input.keyword-active", node).prop('checked', keyword.active);
	
	// Set category names
	if(new_keyword) {
		$('.cat-1-name', node).text(category_settings.cat1);
		$('.cat-2-name', node).text(category_settings.cat2);
		$('.cat-3-name', node).text(category_settings.cat3);
	}
	
	// Change display when inactive
	$(node).toggleClass("inactive", !keyword.active);
	
	// Set category
	let category = (keyword.category === -1 ? "c" : keyword.category);
	$(".tag", node).removeClass("tag-active");
	$(".tag-"+category, node).addClass("tag-active");
	
	// Add to folder
	const $keyword_folder = $(getKeywordFolderId(keyword.category, keyword.folder));
	
	const keyword_folder_body = $(".accordion-body", $keyword_folder)[0];
	keyword_folder_body.append(node);
	
	return $keyword_folder;
}

function addKeyword() {
	const input_element_name = $("#keyword-name-field");
	const input_element_category = $("#keyword-category-field");
	const input_element_folder = $("#keyword-folder-field");
	
	// Checks
	if(input_element_name.val().trim() === "") {
		// Folder name empty
		alert("Error: Keyword cannot be empty!");
	}
	else if(parseInt(input_element_category.val()) === 0) {
		// No category set
		alert("Error: Select category for Keyword(s)!");
	}
	else {
		let $keyword_folder = null;
		let keywords = input_element_name.val().split(";");
		keywords.forEach((val) => {
			if(val.trim() !== "") {
				let keyword = {
					id: window._randrawmizer.settings.ids.keywords++,
					name: val.trim(),
					active: 1,
					category: parseInt(input_element_category.val()),
					folder: (parseInt(input_element_category.val()) == -1 ? 0 : parseInt(input_element_folder.val()))
				}
				
				window._randrawmizer.keywords.set(keyword.id, keyword);
				addKeywordToFolder(keyword.id, keyword.category, keyword.folder);
				
				$keyword_folder = initKeyword(keyword, true);
			}
		});
		
		// Reset input
		input_element_name.val('');
		
		// Reorganize folder
		if($keyword_folder !== null) {
			organizeFolder($keyword_folder, true);
		}
		
		// Recount categories
		recountCategories();
		
		// Persist
		saveBrowserData();
	}
}

function removeKeyword(elem, skip_confirm = false, skip_save = false) {
	if(skip_confirm || confirm("Do you really want to remove this keyword?")) {
		const keyword_elem = $(elem).closest('.keyword')[0];
		const keyword_id = parseInt(keyword_elem.id.substring(2));
		const keyword = window._randrawmizer.keywords.get(keyword_id);
		
		let folder = getKeywordFolderId(keyword.category, keyword.folder);
		
		// remove from data
		removeKeywordFromFolder(keyword_id, keyword.category, keyword.folder);
		window._randrawmizer.keywords.delete(keyword_id);
		
		// remove itself
		keyword_elem.remove();
		
		if(!skip_save) {
			organizeFolder($(folder));
			
			saveBrowserData();
		}
		
		// Return folder ID for potential further processing
		return folder;
	}
}

function moveKeyword(keyword_elem) {
	const new_folder = $(keyword_elem).closest('details.accordion-item')[0];
	const new_folder_id = (new_folder.id === "nofolder" ? 0 : parseInt(new_folder.id.substring(2)));
	const keyword_id = parseInt(keyword_elem.id.substring(2));
	const keyword = window._randrawmizer.keywords.get(keyword_id);
	
	// Move folder assignment
	removeKeywordFromFolder(keyword_id, keyword.category, keyword.folder);
	addKeywordToFolder(keyword_id, keyword.category, new_folder_id);
	
	// update element
	window._randrawmizer.keywords.get(keyword_id).folder = new_folder_id;
	
	saveBrowserData();
}

function renameKeyword(elem) {
	const keyword_elem = $(elem).closest('.keyword')[0];
	const keyword_id = parseInt(keyword_elem.id.substring(2));
	const keyword = window._randrawmizer.keywords.get(keyword_id);
	
	if(elem.value.trim() === "") {
		alert("Error: Keyword cannot be empty!");
		
		elem.value = keyword.name;
	}
	else {
		keyword.name = elem.value;
		
		organizeFolder($(getKeywordFolderId(keyword.category, keyword.folder)));
		
		saveBrowserData();
	}
}

function toggleKeyword(elem) {
	const keyword_elem = $(elem).closest('.keyword')[0];
	const keyword_id = parseInt(keyword_elem.id.substring(2));
	
	window._randrawmizer.keywords.get(keyword_id).active = (elem.checked ? 1 : 0);
	$(keyword_elem).toggleClass('inactive', !elem.checked);
	
	saveBrowserData();
}

function categorizeKeyword(elem, category, skip_save = false) {
	const keyword_elem = $(elem).closest('.keyword')[0];
	const keyword_id = parseInt(keyword_elem.id.substring(2));
	const keyword = window._randrawmizer.keywords.get(keyword_id);
	
	if(keyword.category !== category) {
		$('.tag', keyword_elem).removeClass('tag-active');
		$(elem).addClass('tag-active');
		
		// Special case: Move from/to Curse
		if((keyword.category > 0 && category < 0) || (keyword.category < 0 && category > 0)) {
			// Physical move
			let new_folder_id = getKeywordFolderId(category, 0);
			$('.accordion-body', new_folder_id)[0].append(keyword_elem);
			organizeFolder($(new_folder_id));
			
			// Data
			removeKeywordFromFolder(keyword_id, keyword.category, keyword.folder);
			addKeywordToFolder(keyword_id, category, 0);
			keyword.folder = 0;
		}
		
		keyword.category = category;
		
		if(!skip_save) {
			saveBrowserData();
		}
	}
}

function recountCategories() {
	let count = [];
	
	window._randrawmizer.keywords.forEach((value, key, map) => {
		count[value.category] = (count[value.category] ?? 0) + 1;
	});
	
	$('#cat-1-total').text("("+(count[1] ?? 0)+")");
	$('#cat-2-total').text("("+(count[2] ?? 0)+")");
	$('#cat-3-total').text("("+(count[3] ?? 0)+")");
	$('#cat-c-total').text("("+(count[-1] ?? 0)+")");
}

/**************************************************/
/*********** KEYWORD-FOLDER-INTERACTION ***********/
/**************************************************/

function getKeywordFolderId(category_id, folder_id) {
	if(category_id === -1) {
		return '#curses';
	}
	
	if(folder_id === 0) {
		return '#nofolder';
	}
	
	return '#f_'+folder_id;
}

function getKeywordsByFolderName(folder_name) {
	if(folder_name === "curses") {
		return window._randrawmizer.curse_keywords;
	}
	
	if(folder_name === "nofolder") {
		return window._randrawmizer.nofolder_keywords;
	}
	
	const folder_id = parseInt(folder_name.substring(2));
	return window._randrawmizer.folders.get(folder_id).keywords;
}

function addKeywordToFolder(keyword_id, category_id, folder_id) {
	if(category_id === -1) {
		window._randrawmizer.curse_keywords.add(keyword_id);
	}
	else if(folder_id === 0) {
		window._randrawmizer.nofolder_keywords.add(keyword_id);
	}
	else {
		window._randrawmizer.folders.get(folder_id).keywords.add(keyword_id);
	}
}

function removeKeywordFromFolder(keyword_id, category_id, folder_id) {
	if(category_id === -1) {
		window._randrawmizer.curse_keywords.delete(keyword_id);
	}
	else if(folder_id === 0) {
		window._randrawmizer.nofolder_keywords.delete(keyword_id);
	}
	else {
		window._randrawmizer.folders.get(folder_id).keywords.delete(keyword_id);
	}
}

function makeKeywordsSortable(folders) {
	// TODO after adding new element the whole drag position shifts?
	folders.sortable({
		connectWith: ".accordion-item",
		cursorAt: { top: 20, left: 12 },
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
				$(".accordion-item:not(#curses)").sortable("refresh");
				$(".accordion-item:not(#curses)").sortable("refreshPositions");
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
				
				organizeFolder($(this), true);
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
			
			moveKeyword(ui.item[0]);
			
			organizeFolder($sourceDetails);
		}
	});
}

function organizeFolder($folder_elem, open_folder = false) {
	// Sort by keywords
	const $body = $(".accordion-body", $folder_elem);
	const $keywords = $body.children(".keyword");
	
	if($keywords.length > 0) {
		const sorted = $keywords.get().sort((a, b) => {
			const nameA = $(a).find("input.keyword-name").val() || "";
			const nameB = $(b).find("input.keyword-name").val() || "";
			
			return nameA.trim().localeCompare(nameB.trim(), undefined, {
				sensitivity: "base",
				numeric: true
			});
		});
		
		$(sorted).appendTo($body);
	}
	
	// Edit number of elements
	let num_elements = $('.keyword', $folder_elem).length;
	$('.entries', $folder_elem).text(num_elements);
	$('.entries', $folder_elem).text(num_elements);
	
	// Open folder
	if(open_folder) {
		$folder_elem.prop("open", 1);
	}
}

/**************************************************/
/************ SEARCH BAR & CONVENIENCE ************/
/**************************************************/

function pinToolbar() {
	$('#toolbar-container').toggleClass('pinned');
}

function filterKeywords() {
	const filter_val = String($("#search-field").val() ?? "").trim().toLowerCase();
	const $folders = $("#folders details.accordion-item");
	const $keywords = $folders.find(".keyword");
	
	if (filter_val === "") {
		$keywords.removeClass("hide");
		return;
	}
	
	const $matches = $keywords.filter(function () {
		const input = this.querySelector("input.keyword-name");
		const val = input ? input.value : "";
		return val.toLowerCase().includes(filter_val);
	});
	
	$keywords.addClass("hide");
	$matches.removeClass("hide");
	
	const $matchedFolders = $matches.closest("details.accordion-item");
	$folders.not($matchedFolders).prop("open", false);
	$matchedFolders.prop("open", true);
}

function clearSearch() {
	if($('#search-field').val() !== '') {
		$('#search-field').val('');
		
		$('#folders details.accordion-item .keyword').removeClass('hide');
	}
}

function expandOrCollapse(expand = null) {
	if(expand === null) {
		expand = $('#folders details.accordion-item:open').length == 0;
	}
	
	$('#folders details.accordion-item').prop('open', expand);
}

/**************************************************/
/****************** MASS ACTIONS ******************/
/**************************************************/

function getSelection() {
	return $('.keyword:has(.selectable:checked)');
}

function resetSelection() {
	$('.selectable').prop('checked', 0);
	$('#keyword-select-count').text(0);
}

function selectFolder(elem) {
	const folder_elem = $(elem).closest('details')[0];
	const folder_keywords = getKeywordsByFolderName(folder_elem.id);
	
	if(elem.checked) {
		// Update keywords within folder
		$('.selectable', $(folder_elem)).prop('checked', true);
	}
	else {
		// Update keywords within folder
		$('.selectable', $(folder_elem)).prop('checked', false);
	}
	
	// Update text
	$('#keyword-select-count').text(getSelection().length);
}

function selectKeyword(elem) {
	const keyword_elem = $(elem).closest('.keyword')[0];
	const keyword_id = parseInt(keyword_elem.id.substring(2));
	
	if(!elem.checked) {
		// Update folder
		$('summary .selectable', $(keyword_elem).closest('details')).prop('checked', false);
	}
	
	// Update text
	$('#keyword-select-count').text(getSelection().length);
}

function selectVisible() {
	const visible = $(".keyword:not(.hide)");
	const ids = visible.map((_, el) => parseInt(el.id.replace(/^k_/, "")));
	
	// Update checkboxes
	$(".selectable", visible).prop('checked', 1);
	$("details.accordion-item:has(.keyword):not(:has(.keyword:has(.selectable:not(:checked)))) > summary .selectable").prop('checked', 1);
	
	// Update text
	$('#keyword-select-count').text(getSelection().length);
}

function clearVisible() {
	const visible = $(".keyword:not(.hide)");
	const ids = visible.map((_, el) => parseInt(el.id.replace(/^k_/, "")));
	
	// Update checkboxes
	$(".selectable", visible).prop('checked', 0);
	$("details.accordion-item:has(.keyword:has(.selectable:not(:checked))) > summary .selectable").prop('checked', 0);
	$("details.accordion-item:not(:has(.keyword)) > summary .selectable").prop('checked', 0);
	
	// Update text
	$('#keyword-select-count').text(getSelection().length);
}

function editSelectedKeywords() {
	let $selection = getSelection();
	if($selection.length > 0) {
		const category_action = parseInt($('#keyword-category-field').val());
		const folder_action = parseInt($('#keyword-folder-field').val());
		const status_action = parseInt($('#keyword-status-field').val());
		
		let changes_strings = [];
		
		if(category_action === -2 && folder_action === -2 && status_action === -2) {
			alert("Nothing to change selected!");
			return;
		}
		
		/* -- Check which changes will be made -- */
		// Category changes
		let category_changes = 0;
		if(category_action !== -2) {
			let cat_tag = category_action;
			if(category_action === -1) {
				cat_tag = "c";
			}
			
			category_changes = $(".tag-active:not(.tag-"+cat_tag+")", $selection).length;
			changes_strings.push(category_changes+" keywords with CATEGORY changes");
		}
		
		// Folder changes
		let folder_changes = 0;
		if(folder_action !== -2 && category_action !== -1) {
			let folder = getKeywordFolderId(category_action, folder_action);
			folder_changes = $("details.accordion-item:not("+folder+") .keyword:not(:has(.selectable:not(:checked)))").length;
			
			if(category_action !== -1) {
				changes_strings.push(folder_changes+" keywords with FOLDER changes");
			}
		}
		
		// Status changes
		let status_changes = 0;
		if(status_action !== -2) {
			let status_string = (status_action === 1 ? ":not(:checked)" : ":checked");
			status_changes = $(".keyword-active"+status_string, $selection).length;
			
			changes_strings.push(status_changes+" keywords with STATUS changes");
		}
		
		if(category_changes + folder_changes + status_changes === 0) {
			alert("No changes detected!");
			return;
		}
		
		// Start processing (After confirmation)
		if(confirm("Are you sure you want to edit "+$selection.length+" keyword(s)?\n\n"
		+ "The following changes will be made:\n"+changes_strings.join("\n"))) {
		let affected_folders = new Set();
		$.each($selection, (ix, keyword_elem) => {
			let keyword_id = parseInt(keyword_elem.id.substring(2));
			let keyword = window._randrawmizer.keywords.get(keyword_id);
			
			// Remove from old folder preemptively
			removeKeywordFromFolder(keyword.id, keyword.category, keyword.folder);
			
			// apply changes
			if(category_action !== -2) {
				keyword.category = category_action;
			}
			if(folder_action !== -2) {
				keyword.folder = (category_action === -1 ? 0 : folder_action);
			}
			if(status_action !== -2) {
				keyword.active = status_action;
			}
			
			// Manage folder
			addKeywordToFolder(keyword.id, keyword.category, keyword.folder);
			affected_folders.add(getKeywordFolderId(keyword.category, keyword.folder));
			
			// reinitialize keyword
			initKeyword(keyword);
		});
		
		// Reset Selected & update folders
		$("details.accordion-item:not(:has(.keyword)) > summary .selectable").prop('checked', 0);
		$("details.accordion-item:has(.keyword):not(:has(.keyword:has(.selectable:not(:checked)))) > summary .selectable").prop('checked', 1);
		
		saveBrowserData();
		}
	}
}

function cloneSelectedKeywords() {
	let $selection = getSelection();
	if($selection.length > 0 && confirm("Are you sure you want to clone "+$selection.length+" keyword(s)?\n\n"
	+ "The cloned keywords will be marked with [copy]")) {
	let affected_folders = new Set();
	$.each($selection, (ix, keyword_elem) => {
		let keyword_id = parseInt(keyword_elem.id.substring(2));
		
		// Clone
		let clone = structuredClone(window._randrawmizer.keywords.get(keyword_id));
		clone.id = window._randrawmizer.settings.ids.keywords++;
		clone.name = clone.name + " [copy]";
		
		// Manage data & folder
		window._randrawmizer.keywords.set(clone.id, clone);
		addKeywordToFolder(clone.id, clone.category, clone.folder);
		affected_folders.add(getKeywordFolderId(clone.category, clone.folder));
		
		initKeyword(clone, true);
	});
	
	// Update folders
	affected_folders.forEach((val) => {
		organizeFolder($(val));
	});
	$("details.accordion-item:has(.keyword:not(:has(.selectable:not(:checked)))) > summary .selectable").prop('checked', 0);
	
	saveBrowserData();
	}
}

function removeSelectedKeywords() {
	let $selection = getSelection();
	if($selection.length > 0 && confirm("Are you sure you want to delete "+$selection.length+" keyword(s)?\n\n"
	+ "-- This cannot be undone! --")) {
	$.each($selection, (ix, keyword_elem) => {
		removeKeyword($(keyword_elem)[0], true, true);
	});
	
	// Reset Selection
	resetSelection();
	
	saveBrowserData();
	}
}

/**************************************************/
/******************** SETTINGS ********************/
/**************************************************/

function initSettings() {
	const settings = window._randrawmizer.settings;
	
	// Site settings init
	
	
	// Category settings init
	$('#category-1-name').val(settings.categories.cat1 ?? "Category 1");
	$('#category-2-name').val(settings.categories.cat2 ?? "Category 2");
	$('#category-3-name').val(settings.categories.cat3 ?? "Category 3");
	$('.cat-1-name').text(settings.categories.cat1 ?? "Category 1");
	$('.cat-2-name').text(settings.categories.cat2 ?? "Category 2");
	$('.cat-3-name').text(settings.categories.cat3 ?? "Category 3");
	
	// Randomizer Settings init
	// Toggles
	$('#pick-mode').prop('checked', settings.randomizer.pickMode ?? 1);
	$('#allow-reroll').prop('checked', settings.randomizer.allowReroll ?? 1);
	$('#use-curses').prop('checked', settings.randomizer.useCurses ?? 1);
	$('#allow-individual-lock').prop('checked', settings.randomizer.allowIndividualLock ?? 1);
	$('#use-curses, #allow-individual-lock').prop('disabled', !(settings.randomizer.allowReroll ?? 1));
	
	// Sliders
	$('#num-cat-1').val(settings.randomizer.numCat1 ?? 1);
	$('#num-cat-2').val(settings.randomizer.numCat2 ?? 1);
	$('#num-cat-3').val(settings.randomizer.numCat3 ?? 1);
	$('#num-cat-c').val(settings.randomizer.numCatC ?? 0);
	$('#num-cat-1').closest(".form-range").css("--bs-range-fill", ((settings.randomizer.numCat1 ?? 1) / 5.0));
	$('#num-cat-2').closest(".form-range").css("--bs-range-fill", ((settings.randomizer.numCat2 ?? 1) / 5.0));
	$('#num-cat-3').closest(".form-range").css("--bs-range-fill", ((settings.randomizer.numCat3 ?? 1) / 5.0));
	$('#num-cat-c').closest(".form-range").css("--bs-range-fill", ((settings.randomizer.numCatC ?? 0) / 5.0));
	$('#num-cat-1 + .tooltip .tooltip-inner').text(settings.randomizer.numCat1 ?? 1);
	$('#num-cat-2 + .tooltip .tooltip-inner').text(settings.randomizer.numCat2 ?? 1);
	$('#num-cat-3 + .tooltip .tooltip-inner').text(settings.randomizer.numCat3 ?? 1);
	$('#num-cat-c + .tooltip .tooltip-inner').text(settings.randomizer.numCatC ?? 0);
}

function toggleSetting(elem, setting_category, setting_name) {
	const settings = window._randrawmizer.settings;
	
	settings[setting_category][setting_name] = (elem.checked ? 1 : 0);
	
	if(setting_name === "allowReroll") {
		$('#use-curses, #allow-individual-lock').prop('disabled', !elem.checked);
	}
	
	saveBrowserData();
}

function changeCategoryName(elem, category) {
	const new_name = elem.value.trim();
	const category_settings = window._randrawmizer.settings.categories;
	let to_change = "cat"+category;
	
	// Check if empty
	if(new_name === "") {
		alert("Error: Category name cannot be empty!");
		elem.value = settings[to_change];
		return;
	}
	
	// Check for duplicate
	let check_1 = "cat" + ((category) % 3 + 1);
	let check_2 = "cat" + ((category + 1) % 3 + 1);
	if(new_name === category_settings[check_1] || new_name === category_settings[check_2]) {
		alert("Error: Category name already in use!");
		elem.value = category_settings[to_change];
		return;
	}
	
	// Execute and save
	category_settings[to_change] = new_name;
	elem.value = new_name;
	$('.cat-'+category+'-name').text(new_name);
	
	saveBrowserData();
}

function setNumPicked(elem, category) {
	const randomizer_settings = window._randrawmizer.settings.randomizer;
	const new_num = parseInt(elem.value);
	
	let to_change = "numCat"+(category === -1 ? "C" : category);
	
	// Check if valid
	if(category > 0) {
		let check_1 = "numCat" + ((category) % 3 + 1);
		let check_2 = "numCat" + ((category + 1) % 3 + 1);
		
		if((randomizer_settings[check_1] ?? 1) + (randomizer_settings[check_2] ?? 1) + new_num === 0) {
			alert('Error: Need at least one non-curse category with at least one pick');
			elem.value = (randomizer_settings[to_change] ?? 1);
			return;
		}
	}
	
	// Save
	randomizer_settings[to_change] = new_num;
	
	saveBrowserData();
}

/**************************************************/
/******************* GENERATOR ********************/
/**************************************************/

/**************************************************/
/******************* TODO LIST ********************/
/**************************************************/
