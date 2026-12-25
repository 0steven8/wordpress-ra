<?php
/**
 * Crea o actualiza las cinco láminas como entradas publicadas.
 * Uso: docker compose run --rm wp eval-file /contenido/cargar.php
 */
$titulos = array(
	1 => 'Qué es un CMS',
	2 => 'Cómo funciona por dentro',
	3 => 'Núcleo, temas y plugins',
	4 => 'Contenidos',
	5 => 'Usuarios y seguridad',
);

$categoria = get_category_by_slug( 'laminas' );
$categoria = $categoria ? $categoria->term_id : wp_insert_term( 'Láminas', 'category', array( 'slug' => 'laminas' ) )['term_id'];

foreach ( $titulos as $numero => $titulo ) {
	$actual = get_page_by_path( "lamina-$numero", OBJECT, 'post' );
	$id     = wp_insert_post(
		array(
			'ID'            => $actual ? $actual->ID : 0,
			'post_name'     => "lamina-$numero",
			'post_title'    => $titulo,
			'post_content'  => wp_slash( file_get_contents( __DIR__ . "/lamina-$numero.html" ) ),
			'post_status'   => 'publish',
			'post_author'   => 1,
			'post_category' => array( $categoria ),
		),
		true
	);
	is_wp_error( $id ) ? WP_CLI::error( $id ) : WP_CLI::log( ( $actual ? 'Actualizada: ' : 'Creada: ' ) . "$numero. $titulo" );
}
WP_CLI::success( 'Las cinco láminas están publicadas.' );
