window._randrawmizer = {};

$(function() {
	console.log("Window loaded.");
	
	// Start init
	loadBrowserData();
	
	if(window._randrawmizer) {
		// Load settings
		

		// Load saved assets


		// Load todo list
		
	}
	
	// Initialize interactions
    $( "#folders" ).sortable({
        axis: "y",
		items: "div.group:not(.not-sortable)",
        handle: "h3",
        stop: function( event, ui ) {
          ui.item.children( "h3" ).triggerHandler( "focusout" );
 
          // Refresh accordion to handle new order
          $( this ).accordion( "refresh" );
        }
      });
	 $("#folders .group").accordion({
        header: "h3",
		collapsible: true,
		active: false
      })
	
	// Initialize events
	
	// Loaded, unlock buttons and clear loading message
	$('body').removeClass('loading');
	
	console.log("Randrawmizer initialized.");
});