<?php
/**
 * Pure helpers for Blueprint Liberty Team Sync. No WordPress calls here, so they can be tested alone.
 */
if ( ! defined( 'BLTS_LOGIC' ) ) {
	define( 'BLTS_LOGIC', 1 );

	/** Turn a GitHub contents listing into a list of lower-case GitHub logins (one per members/<login>.md file). */
	function blts_logins_from_listing( $listing ) {
		$out = array();
		if ( ! is_array( $listing ) ) {
			return $out;
		}
		foreach ( $listing as $item ) {
			if ( ! is_array( $item ) || ( $item['type'] ?? '' ) !== 'file' ) {
				continue;
			}
			$name = (string) ( $item['name'] ?? '' );
			if ( ! preg_match( '/^([A-Za-z0-9](?:[A-Za-z0-9-]{0,38}))\.md$/', $name, $m ) ) {
				continue;
			}
			if ( strtolower( $m[1] ) === 'readme' ) {
				continue;
			}
			$out[] = strtolower( $m[1] );
		}
		$out = array_values( array_unique( $out ) );
		sort( $out );
		return $out;
	}

	/**
	 * Decide who to add and remove.
	 * $roster: lower-case logins from GitHub. $linked: map user_id => lower-case login (site members with a GitHub username).
	 * $current: user_ids now in the group. $admins: user_ids who are group admins (never removed).
	 */
	function blts_plan( $roster, $linked, $current, $admins, $cap = 13 ) {
		$want = array();
		foreach ( $linked as $uid => $login ) {
			if ( in_array( strtolower( $login ), $roster, true ) ) {
				$want[] = (int) $uid;
			}
		}
		$current = array_map( 'intval', $current );
		$admins  = array_map( 'intval', $admins );
		$add     = array_values( array_diff( $want, $current ) );
		$remove  = array_values( array_diff( array_diff( $current, $want ), $admins ) );
		$after   = count( array_unique( array_merge( array_diff( $current, $remove ), $add ) ) );
		$unmatched = array_values( array_diff( $roster, array_map( 'strtolower', array_values( $linked ) ) ) );
		sort( $add );
		sort( $remove );
		return array(
			'add'       => $add,
			'remove'    => $remove,
			'after'     => $after,
			'over_cap'  => $after > $cap,
			'unmatched' => count( $unmatched ),
		);
	}
}
