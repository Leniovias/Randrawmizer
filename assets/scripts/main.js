window._randrawmizer = {
	settings: {
		categories: {
			cat1: "Category 1",
			cat2: "Category 2",
			cat3: "Category 3"
		},
		site: {
			
		},
		randomizer: {
			pickMode: 1,
			allowReroll: 1,
			useCurses: 1,
			allowIndividualLock: 1,
			numCat1: 1,
			numCat2: 1,
			numCat3: 1,
			numCatC: 0
		},
		ids: {
			folders: 1,
			keywords: 1,
			todos: 1
		}
	},
	folders: new Map(),
	keywords: new Map(),
	todos: new Map(),
	nofolder_keywords: new Set(),
	curse_keywords: new Set(),
	folder_sort_order: [] // use like arraylist
};

// Init global control vars
let mode = "edit";

$(function() {
	console.log("Window loaded.");
	
	// Start init
	loadBrowserData();
	
	if(window._randrawmizer) {
		// Load settings
		if(window._randrawmizer.settings) {
			initSettings();
		}

		// Load saved folders
		if(window._randrawmizer.folders) {
			window._randrawmizer.folder_sort_order.forEach((id) => {
				initFolder(window._randrawmizer.folders.get(id));
			});
		}
		
		// Load saved keywords
		if(window._randrawmizer.keywords) {
			window._randrawmizer.keywords.forEach((value, key) => {
				initKeyword(value, true);
			});
			
			// Re-Organize Folders
			organizeFolder($("#nofolder"));
			window._randrawmizer.folder_sort_order.forEach((id) => {
				organizeFolder($("#f_"+id));
			});
			organizeFolder($("#curses"));
			
			// Calculate category numbers
			recountCategories();
		}

		// Load todo list
		if(window._randrawmizer.keywords) {
		
		}
	}
	
	// Initialize interactions
    $( "#folders" ).sortable({
        axis: "y",
		items: "details.accordion-item:not(.not-sortable)",
        handle: "summary > span.draggable",
        stop: function( event, ui ) {
          ui.item.children( "summary" ).triggerHandler( "focusout" );
		  
		  moveFolder(ui.item[0]);
        }
      });

	makeKeywordsSortable($(".accordion-item:not(#curses)"));
	
	// sidebar closer
	$('.sidebar-blocker').on('click', function() {
		closeSidebar();
	})
	
	// Loaded, unlock buttons and clear loading message
	$('body').removeClass('loading');
	
	console.log("Randrawmizer initialized.");
});