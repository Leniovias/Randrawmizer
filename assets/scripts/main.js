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
			
		},
		ids: {
			folders: 1,
			keywords: 1,
			todos: 1
		}
	},
	folders: [],
	keywords: [],
	todos: [],
	folder_sort_order: [] // use like arraylist
};

$(function() {
	console.log("Window loaded.");
	
	// Start init
	loadBrowserData();
	
	if(window._randrawmizer) {
		// Load settings
		if(window._randrawmizer.settings) {
		
		}

		// Load saved folders
		if(window._randrawmizer.folders) {
			window._randrawmizer.folder_sort_order.forEach((id) => {
				initFolder(window._randrawmizer.folders[id]);
			});
		}
		
		
		// Load saved keywords
		if(window._randrawmizer.keywords) {
		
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
		  
		  sortFolder(ui.item[0]);
        }
      });

	makeKeywordsSortable($(".accordion-item"));
	
	// Initialize events
	
	// sidebar closer
	$('.sidebar-blocker').on('click', function() {
		closeSidebar();
	})
	
	// Loaded, unlock buttons and clear loading message
	$('body').removeClass('loading');
	
	console.log("Randrawmizer initialized.");
});