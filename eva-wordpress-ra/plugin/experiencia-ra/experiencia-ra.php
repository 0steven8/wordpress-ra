<?php
/**
 * Plugin Name:       Experiencia de realidad aumentada
 * Description:       Muestra la experiencia "WordPress en realidad aumentada" en una página y le entrega el contenido de las láminas, que se escribe como entradas del sitio.
 * Version:           1.0.0
 * Requires at least: 7.0
 * Requires PHP:      8.3
 * Author:            Grupo Gamers
 * License:           GPL-2.0-or-later
 * Text Domain:       experiencia-ra
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

const ERA_CATEGORIA = 'laminas';
const ERA_CARPETA   = '/realidad-aumentada/';

/** Deja un fragmento de HTML como texto simple. */
function era_texto( string $html ): string {
	return trim( html_entity_decode( wp_strip_all_tags( $html, true ), ENT_QUOTES, 'UTF-8' ) );
}

/**
 * Convierte una entrada en los datos de una lámina.
 *
 * Primer párrafo: idea central. Cada encabezado con su párrafo: una parte.
 * Encabezado que empieza por "Acción:": texto de un botón de la escena.
 * Encabezado que empieza por "Pregunta:": pregunta, con sus opciones en una
 * lista (la correcta en negrita) y un párrafo final de explicación.
 */
function era_leer_lamina( WP_Post $entrada, int $numero ): array {
	$lamina = array(
		'numero'   => $numero,
		'titulo'   => era_texto( get_the_title( $entrada ) ),
		'idea'     => '',
		'partes'   => array(),
		'acciones' => array(),
		'pregunta' => array( 'texto' => '', 'opciones' => array(), 'explicacion' => '' ),
	);
	$zona = 'idea';

	foreach ( parse_blocks( $entrada->post_content ) as $bloque ) {
		$texto = era_texto( $bloque['innerHTML'] );

		switch ( $bloque['blockName'] ) {
			case 'core/heading':
				if ( str_starts_with( $texto, 'Pregunta:' ) ) {
					$zona                         = 'pregunta';
					$lamina['pregunta']['texto'] = trim( substr( $texto, strlen( 'Pregunta:' ) ) );
				} else {
					$es_accion         = str_starts_with( $texto, 'Acción:' );
					$zona              = $es_accion ? 'acciones' : 'partes';
					$lamina[ $zona ][] = array( 'titulo' => $es_accion ? trim( substr( $texto, strlen( 'Acción:' ) ) ) : $texto, 'texto' => '' );
				}
				break;

			case 'core/paragraph':
				if ( 'idea' === $zona ) {
					$lamina['idea'] = trim( $lamina['idea'] . ' ' . $texto );
				} elseif ( 'pregunta' === $zona ) {
					$lamina['pregunta']['explicacion'] = trim( $lamina['pregunta']['explicacion'] . ' ' . $texto );
				} else {
					$ultima                             = array_key_last( $lamina[ $zona ] );
					$lamina[ $zona ][ $ultima ]['texto'] = trim( $lamina[ $zona ][ $ultima ]['texto'] . ' ' . $texto );
				}
				break;

			case 'core/list':
				if ( 'pregunta' === $zona ) {
					foreach ( $bloque['innerBlocks'] as $opcion ) {
						$lamina['pregunta']['opciones'][] = array(
							'texto'    => era_texto( $opcion['innerHTML'] ),
							'correcta' => str_contains( $opcion['innerHTML'], '<strong>' ),
						);
					}
				}
				break;
		}
	}
	return $lamina;
}

/** Láminas publicadas, ordenadas por su enlace permanente (lamina-1, lamina-2...). */
function era_laminas(): array {
	$entradas = get_posts(
		array(
			'category_name'  => ERA_CATEGORIA,
			'orderby'        => 'name',
			'order'          => 'ASC',
			'posts_per_page' => 5,
		)
	);
	return $entradas ? array_map( 'era_leer_lamina', $entradas, range( 1, count( $entradas ) ) ) : array();
}

/** Dirección pública de los datos: /wp-json/experiencia-ra/v1/laminas */
add_action(
	'rest_api_init',
	function () {
		register_rest_route(
			'experiencia-ra/v1',
			'/laminas',
			array(
				'methods'             => 'GET',
				'permission_callback' => '__return_true',
				'callback'            => function () {
					$respuesta = rest_ensure_response( array( 'laminas' => array_filter( era_laminas(), fn( $l ) => $l['partes'] ) ) );
					$respuesta->header( 'Cache-Control', 'no-store' );
					return $respuesta;
				},
			)
		);
	}
);

/** Bloque "Experiencia de realidad aumentada". */
add_action(
	'init',
	function () {
		wp_register_script( 'era-editor', plugins_url( 'editor.js', __FILE__ ), array( 'wp-blocks', 'wp-element', 'wp-block-editor', 'wp-server-side-render' ), '1.0.0', true );
		wp_register_style( 'era-bloque', plugins_url( 'bloque.css', __FILE__ ), array(), '1.0.0' );
		register_block_type(
			'experiencia-ra/experiencia',
			array(
				'api_version'           => 3,
				'title'                 => 'Experiencia de realidad aumentada',
				'category'              => 'embed',
				'icon'                  => 'smartphone',
				'description'           => 'Botón para abrir la experiencia y lista de láminas publicadas.',
				'editor_script_handles' => array( 'era-editor' ),
				'style_handles'         => array( 'era-bloque' ),
				'render_callback'       => 'era_mostrar',
			)
		);
	}
);

function era_mostrar(): string {
	$enlace = add_query_arg( 'contenido', 'wordpress', home_url( ERA_CARPETA ) );
	$lista  = '';
	foreach ( era_laminas() as $lamina ) {
		$lista .= sprintf(
			'<li><span class="era-numero">%d</span><span><strong>%s</strong>%s</span></li>',
			$lamina['numero'],
			esc_html( $lamina['titulo'] ),
			esc_html( $lamina['idea'] )
		);
	}
	return sprintf(
		'<div class="wp-block-experiencia-ra-experiencia"><a class="era-boton" href="%s">Abrir la experiencia</a><ol class="era-laminas">%s</ol></div>',
		esc_url( $enlace ),
		$lista
	);
}
