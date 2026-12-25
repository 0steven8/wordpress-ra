// Muestra el bloque dentro del editor tal como se verá en la página.
( function ( wp ) {
	const { createElement: crear } = wp.element;
	wp.blocks.registerBlockType( 'experiencia-ra/experiencia', {
		edit: () =>
			crear(
				'div',
				wp.blockEditor.useBlockProps(),
				crear( wp.serverSideRender, { block: 'experiencia-ra/experiencia' } )
			),
		save: () => null,
	} );
} )( window.wp );
