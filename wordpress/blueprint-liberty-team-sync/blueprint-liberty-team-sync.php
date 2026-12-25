<?php
/**
 * Plugin Name: Blueprint Liberty Team Sync
 * Description: National team registry. Each night, reads approved team files from GitHub (teams/ folder), creates each team's private BuddyPress group, and copies its members from GitHub. Shows onboarding, a GitHub work log and a county map by call sign to signed-in members; the public sees counts only. The site is read-only: the work happens in GitHub and AI.
 * Version: 0.2.1
 * Author: Lean Office Pro LLC for Runtime Republic
 * Requires Plugins: buddypress
 * License: GPL-2.0-or-later
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

require_once __DIR__ . '/includes/logic.php';

const BLTS_FIELD_NAME    = 'GitHub username';
const BLTS_COUNTY_FIELD  = 'County, State';
const BLTS_DISTRICTS     = 'My Districts';
const BLTS_SEAT_CAP      = 13;
const BLTS_CRON_HOOK     = 'blts_nightly_sync';
const BLTS_HOURLY_HOOK   = 'blts_hourly_activity';
const BLTS_LOG_OPTION    = 'blts_last_run';
const BLTS_TEAMS_OPTION  = 'blts_teams';

/** GitHub repos whose teams/ folder lists approved teams. */
function blts_registry_repos() {
	return (array) apply_filters( 'blts_registry_repos', array( 'RuntimeRepublic/Team-America' ) );
}

/** Built-in fallback so Team America keeps syncing if the teams/ folder can't be read. */
function blts_fallback_team() {
	return blts_valid_team( array(
		'slug' => 'team-america', 'name' => 'Team America', 'level' => 'federal', 'place' => 'United States',
		'topics' => array( 'fairtax', 'federal-taxes' ), 'repo' => 'RuntimeRepublic/Team-America',
		'goal' => 'Pass the FairTax (H.R. 25, and its new number in the 120th Congress) by April 15, 2028.',
	) );
}

register_activation_hook( __FILE__, function () {
	if ( ! wp_next_scheduled( BLTS_CRON_HOOK ) ) {
		// 3:17 AM site time tomorrow, then daily.
		$t = strtotime( 'tomorrow 03:17', current_time( 'timestamp' ) ) - ( (int) get_option( 'gmt_offset' ) * HOUR_IN_SECONDS );
		wp_schedule_event( $t, 'daily', BLTS_CRON_HOOK );
	}
	if ( ! wp_next_scheduled( BLTS_HOURLY_HOOK ) ) {
		wp_schedule_event( time() + 600, 'hourly', BLTS_HOURLY_HOOK );
	}
	blts_ensure_county_field();
} );

register_deactivation_hook( __FILE__, function () {
	wp_clear_scheduled_hook( BLTS_CRON_HOOK );
	wp_clear_scheduled_hook( BLTS_HOURLY_HOOK );
} );

add_action( BLTS_CRON_HOOK, 'blts_run_sync' );
add_action( BLTS_HOURLY_HOOK, 'blts_refresh_activity' );

/* ---------- GitHub reads (public data only; no key stored) ---------- */

function blts_gh_json( $url ) {
	$res = wp_remote_get( $url, array(
		'timeout' => 20,
		'headers' => array( 'Accept' => 'application/vnd.github+json', 'User-Agent' => 'BlueprintLiberty-TeamSync' ),
	) );
	if ( is_wp_error( $res ) || 200 !== (int) wp_remote_retrieve_response_code( $res ) ) {
		return null;
	}
	$data = json_decode( wp_remote_retrieve_body( $res ), true );
	return is_array( $data ) ? $data : null;
}

function blts_raw_url( $repo, $path ) {
	return 'https://raw.githubusercontent.com/' . $repo . '/main/' . $path;
}

/** Approved teams from every registry repo, keyed by slug. Null on a failed read. */
function blts_load_teams() {
	$teams = array();
	foreach ( blts_registry_repos() as $repo ) {
		$list = blts_gh_json( 'https://api.github.com/repos/' . $repo . '/contents/teams?ref=main' );
		if ( null === $list ) {
			return null;
		}
		foreach ( $list as $item ) {
			$name = (string) ( $item['name'] ?? '' );
			if ( 'file' !== ( $item['type'] ?? '' ) || ! preg_match( '/^[a-z0-9-]+\.json$/', $name ) ) {
				continue;
			}
			$team = blts_valid_team( blts_gh_json( blts_raw_url( $repo, 'teams/' . $name ) ) );
			if ( $team && ! isset( $teams[ $team['slug'] ] ) ) {
				$teams[ $team['slug'] ] = $team;
			}
		}
	}
	ksort( $teams );
	return $teams;
}

/** Saved teams (from the last good read), keyed by slug. */
function blts_teams() {
	$t = get_option( BLTS_TEAMS_OPTION, array() );
	return is_array( $t ) && $t ? $t : array( 'team-america' => blts_fallback_team() );
}

/* ---------- Members ---------- */

function blts_field_id( $name ) {
	global $wpdb;
	$bp = buddypress();
	return (int) $wpdb->get_var( $wpdb->prepare( "SELECT id FROM {$bp->profile->table_name_fields} WHERE name = %s AND parent_id = 0 LIMIT 1", $name ) );
}

/** Map of user_id => lower-case GitHub login, from the private "GitHub username" profile field. */
function blts_linked_users() {
	global $wpdb;
	$bp       = buddypress();
	$field_id = blts_field_id( BLTS_FIELD_NAME );
	if ( ! $field_id ) {
		return array();
	}
	$rows = $wpdb->get_results( $wpdb->prepare( "SELECT user_id, value FROM {$bp->profile->table_name_data} WHERE field_id = %d AND value <> ''", $field_id ) );
	$out  = array();
	foreach ( $rows as $r ) {
		$login = strtolower( trim( wp_strip_all_tags( (string) $r->value ) ) );
		if ( preg_match( '/^[a-z0-9](?:[a-z0-9-]{0,38})$/', $login ) ) {
			$out[ (int) $r->user_id ] = $login;
		}
	}
	return $out;
}

/** Private "County, State" box in My Districts, for the county-level map. Created once. */
function blts_ensure_county_field() {
	if ( ! function_exists( 'xprofile_insert_field' ) || blts_field_id( BLTS_COUNTY_FIELD ) ) {
		return;
	}
	global $wpdb;
	$bp  = buddypress();
	$gid = (int) $wpdb->get_var( $wpdb->prepare( "SELECT id FROM {$bp->profile->table_name_groups} WHERE name = %s LIMIT 1", BLTS_DISTRICTS ) );
	if ( ! $gid ) {
		return;
	}
	$fid = xprofile_insert_field( array(
		'field_group_id' => $gid,
		'name'           => BLTS_COUNTY_FIELD,
		'description'    => 'Your county and state, for example: Sedgwick County, KS. Signed-in members see your call sign on a map at the county level only, never closer. Your profile never shows it.',
		'type'           => 'textbox',
		'can_delete'     => true,
		'is_required'    => false,
	) );
	if ( $fid ) {
		bp_xprofile_update_field_meta( $fid, 'default_visibility', 'adminsonly' );
		bp_xprofile_update_field_meta( $fid, 'allow_custom_visibility', 'disabled' );
	}
}

/* ---------- Sync ---------- */

/** Find or create the team's private group; keep its name and description matching GitHub. */
function blts_ensure_group( $team ) {
	$gid = (int) groups_get_id( $team['slug'] );
	$desc = $team['goal'] ? $team['goal'] : $team['name'];
	if ( ! $gid ) {
		$owner = (int) apply_filters( 'blts_group_owner', 1 );
		$gid   = (int) groups_create_group( array(
			'creator_id'   => $owner,
			'name'         => $team['name'],
			'slug'         => $team['slug'],
			'description'  => $desc,
			'status'       => 'private',
			'enable_forum' => 0,
		) );
		if ( $gid ) {
			groups_update_groupmeta( $gid, 'invite_status', 'admins' );
			groups_update_groupmeta( $gid, 'blts_created', current_time( 'mysql' ) );
		}
	} else {
		$g = groups_get_group( $gid );
		if ( $g && ( $g->name !== $team['name'] ) ) {
			groups_edit_base_group_details( array( 'group_id' => $gid, 'name' => $team['name'], 'slug' => $team['slug'], 'description' => $g->description, 'notify_members' => false ) );
		}
	}
	if ( $gid ) {
		groups_update_groupmeta( $gid, 'blts_team', wp_json_encode( $team ) );
	}
	return $gid;
}

/** Copy one team's GitHub roster into its group. Returns counts only. */
function blts_sync_team( $gid, $team, $linked ) {
	$list = blts_gh_json( 'https://api.github.com/repos/' . $team['repo'] . '/contents/' . $team['members_path'] . '?ref=main' );
	$roster = blts_logins_from_listing( $list );
	if ( empty( $roster ) ) {
		return array( 'team' => $team['slug'], 'ok' => false, 'note' => 'Roster empty or unreadable; nothing changed.' );
	}
	$members = groups_get_group_members( array( 'group_id' => $gid, 'per_page' => 200, 'exclude_admins_mods' => false, 'group_role' => array( 'admin', 'mod', 'member' ) ) );
	$current = array_map( 'intval', wp_list_pluck( (array) ( $members['members'] ?? array() ), 'ID' ) );
	$admins  = array_map( 'intval', wp_list_pluck( (array) groups_get_group_admins( $gid ), 'user_id' ) );
	$plan    = blts_plan( $roster, $linked, $current, $admins, BLTS_SEAT_CAP );
	$added   = 0;
	if ( ! $plan['over_cap'] ) {
		foreach ( $plan['add'] as $uid ) {
			if ( groups_join_group( $gid, $uid ) ) {
				$added++;
			}
		}
	}
	$removed = 0;
	foreach ( $plan['remove'] as $uid ) {
		if ( groups_remove_member( $uid, $gid ) || groups_leave_group( $gid, $uid ) ) {
			$removed++;
		}
	}
	return array(
		'team' => $team['slug'], 'ok' => true, 'roster' => count( $roster ), 'added' => $added, 'removed' => $removed,
		'seats' => $plan['after'], 'over_cap' => $plan['over_cap'], 'not_on_site' => $plan['unmatched'],
	);
}

/** Read each team's activity file (cheap; runs hourly too). */
function blts_refresh_activity() {
	foreach ( blts_teams() as $team ) {
		$gid = (int) groups_get_id( $team['slug'] );
		$a   = blts_gh_json( blts_raw_url( $team['repo'], $team['activity_path'] ) );
		if ( $gid && $a && 'activity/1' === ( $a['format'] ?? '' ) ) {
			groups_update_groupmeta( $gid, 'blts_activity', wp_json_encode( $a ) );
		}
	}
}

/** Refresh one team's activity straight from the GitHub API (fresh, not the cached raw file). */
function blts_refresh_one( $team ) {
	$gid = (int) groups_get_id( $team['slug'] );
	if ( ! $gid ) {
		return false;
	}
	$res = wp_remote_get( 'https://api.github.com/repos/' . $team['repo'] . '/contents/' . $team['activity_path'] . '?ref=main', array(
		'timeout' => 20,
		'headers' => array( 'Accept' => 'application/vnd.github.raw+json', 'User-Agent' => 'BlueprintLiberty-TeamSync' ),
	) );
	if ( is_wp_error( $res ) || 200 !== (int) wp_remote_retrieve_response_code( $res ) ) {
		return false;
	}
	$a = json_decode( wp_remote_retrieve_body( $res ), true );
	if ( ! is_array( $a ) || 'activity/1' !== ( $a['format'] ?? '' ) ) {
		return false;
	}
	groups_update_groupmeta( $gid, 'blts_activity', wp_json_encode( $a ) );
	return true;
}

/*
 * "Refresh from GitHub" button: any signed-in member, once a minute per team.
 * It only re-reads public GitHub data; it can't post or change anything.
 */
add_action( 'template_redirect', function () {
	if ( empty( $_POST['blts_refresh'] ) || ! is_user_logged_in() ) {
		return;
	}
	$slug  = sanitize_key( wp_unslash( $_POST['blts_refresh'] ) );
	$back  = wp_get_referer() ? wp_get_referer() : home_url( '/' );
	if ( ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['_blts'] ?? '' ) ), 'blts_refresh' ) ) {
		wp_safe_redirect( $back );
		exit;
	}
	$teams = blts_teams();
	$done  = 'wait';
	if ( isset( $teams[ $slug ] ) && ! get_transient( 'blts_refresh_' . $slug ) ) {
		set_transient( 'blts_refresh_' . $slug, 1, MINUTE_IN_SECONDS );
		$done = blts_refresh_one( $teams[ $slug ] ) ? 'ok' : 'fail';
	}
	if ( function_exists( 'sg_cachepress_purge_cache' ) ) {
		sg_cachepress_purge_cache( $back );
	}
	wp_safe_redirect( add_query_arg( 'blts_refreshed', $done, remove_query_arg( 'blts_refreshed', $back ) ) );
	exit;
} );

function blts_refresh_button( $slug ) {
	$msg = '';
	if ( isset( $_GET['blts_refreshed'] ) ) {
		$r   = sanitize_key( wp_unslash( $_GET['blts_refreshed'] ) );
		$msg = 'ok' === $r ? 'Updated from GitHub just now.' : ( 'wait' === $r ? 'Updated less than a minute ago; try again in a minute.' : 'GitHub could not be reached; try again later.' );
	}
	return '<form method="post" style="margin:8px 0"><input type="hidden" name="blts_refresh" value="' . esc_attr( $slug ) . '">'
		. '<input type="hidden" name="_blts" value="' . esc_attr( wp_create_nonce( 'blts_refresh' ) ) . '">'
		. '<button type="submit" style="background:#D4A017;color:#0f1a30;border:0;border-radius:8px;padding:6px 12px;font-weight:bold;cursor:pointer">Refresh from GitHub</button>'
		. ( $msg ? ' <span class="muted">' . esc_html( $msg ) . '</span>' : '' ) . '</form>';
}

/** Run one full sync. Returns the log entry. */
function blts_run_sync() {
	$log = array( 'time' => current_time( 'mysql' ), 'ok' => false );
	if ( ! function_exists( 'groups_get_id' ) ) {
		$log['error'] = 'BuddyPress Groups is not active.';
		update_option( BLTS_LOG_OPTION, $log, false );
		return $log;
	}
	blts_ensure_county_field();
	$teams = blts_load_teams();
	if ( null === $teams || empty( $teams ) ) {
		$log['note'] = 'Could not read the teams/ folder; used the saved team list. No new groups made.';
		$teams = blts_teams();
	} else {
		update_option( BLTS_TEAMS_OPTION, $teams, false );
	}
	$linked = blts_linked_users();
	$rows   = array();
	$made   = 0;
	foreach ( $teams as $team ) {
		$had = (int) groups_get_id( $team['slug'] );
		$gid = blts_ensure_group( $team );
		if ( ! $gid ) {
			$rows[] = array( 'team' => $team['slug'], 'ok' => false, 'note' => 'Could not create the group.' );
			continue;
		}
		if ( ! $had ) {
			$made++;
		}
		$rows[] = blts_sync_team( $gid, $team, $linked );
	}
	blts_refresh_activity();
	$log['ok']           = true;
	$log['teams']        = count( $teams );
	$log['groups_made']  = $made;
	$log['detail']       = $rows;
	update_option( BLTS_LOG_OPTION, $log, false );
	return $log;
}

/* ---------- Admin page: Tools > Team Sync ---------- */

add_action( 'admin_menu', function () {
	add_management_page( 'Team Sync', 'Team Sync', 'manage_options', 'blts', 'blts_admin_page' );
} );

function blts_admin_page() {
	if ( ! current_user_can( 'manage_options' ) ) {
		return;
	}
	if ( isset( $_POST['blts_run'] ) && check_admin_referer( 'blts_run' ) ) {
		blts_run_sync();
		echo '<div class="notice notice-success"><p>Sync ran.</p></div>';
	}
	$log  = get_option( BLTS_LOG_OPTION, array() );
	$next = wp_next_scheduled( BLTS_CRON_HOOK );
	echo '<div class="wrap"><h1>Team Sync</h1>';
	echo '<p>Reads approved team files from GitHub (<code>teams/</code>), creates each team\'s private group, and copies members from GitHub each night. GitHub is the source of truth. Group admins are never removed. Members are matched by the private "GitHub username" profile field.</p>';
	echo '<p>Put <code>[blts_registry]</code> on a page to show the national team registry.</p>';
	if ( function_exists( 'bp_is_active' ) && ( bp_is_active( 'activity' ) || bp_is_active( 'messages' ) ) ) {
		echo '<div class="notice notice-warning inline"><p>Activity Streams or Private Messaging is turned on, so members could post. Turn them off in Settings &gt; BuddyPress &gt; Components to keep the site read-only.</p></div>';
	}
	echo '<p>Next run: ' . ( $next ? esc_html( wp_date( 'Y-m-d H:i', $next ) ) : 'not scheduled (deactivate and reactivate the plugin)' ) . '</p>';
	echo '<h2>Last run</h2><table class="widefat" style="max-width:720px"><tbody>';
	foreach ( (array) $log as $k => $v ) {
		if ( 'detail' === $k ) {
			foreach ( (array) $v as $row ) {
				$parts = array();
				foreach ( (array) $row as $rk => $rv ) {
					$parts[] = $rk . ': ' . ( is_bool( $rv ) ? ( $rv ? 'yes' : 'no' ) : $rv );
				}
				echo '<tr><th>team</th><td>' . esc_html( implode( ' · ', $parts ) ) . '</td></tr>';
			}
			continue;
		}
		echo '<tr><th>' . esc_html( $k ) . '</th><td>' . esc_html( is_bool( $v ) ? ( $v ? 'yes' : 'no' ) : (string) $v ) . '</td></tr>';
	}
	if ( empty( $log ) ) {
		echo '<tr><td>No run yet.</td></tr>';
	}
	echo '</tbody></table><form method="post" style="margin-top:12px">';
	wp_nonce_field( 'blts_run' );
	echo '<button class="button button-primary" name="blts_run" value="1">Run now</button></form></div>';
}

/* ---------- Read-only lock: membership comes from GitHub, not from buttons ---------- */

add_filter( 'bp_groups_user_can_send_invites', function ( $can ) {
	return current_user_can( 'manage_options' ) ? $can : false;
}, 99 );

add_filter( 'bp_get_group_join_button', function ( $button ) {
	return current_user_can( 'manage_options' ) ? $button : '';
}, 99 );

/* ---------- Display ---------- */

/** login (lower case) => call sign (site display name). */
function blts_callsigns() {
	static $map = null;
	if ( null === $map ) {
		$map = array();
		foreach ( blts_linked_users() as $uid => $login ) {
			$u = get_userdata( $uid );
			if ( $u ) {
				$map[ $login ] = $u->display_name;
			}
		}
	}
	return $map;
}

function blts_who( $login ) {
	if ( ! $login ) {
		return 'Team';
	}
	if ( '[bot]' === substr( (string) $login, -5 ) ) {
		return 'Team bot';
	}
	$map = blts_callsigns();
	return $map[ strtolower( $login ) ] ?? 'Not on the site yet';
}

function blts_activity( $slug ) {
	$gid = (int) groups_get_id( $slug );
	$a   = $gid ? json_decode( (string) groups_get_groupmeta( $gid, 'blts_activity' ), true ) : null;
	return is_array( $a ) ? $a : array( 'onboarding' => array(), 'events' => array(), 'counts' => array() );
}

function blts_css() {
	static $done = false;
	if ( $done ) {
		return '';
	}
	$done = true;
	return '<style>.blts{color:#fff;font-size:14px}.blts h3{color:#D4A017;margin:16px 0 6px;font-size:18px}.blts h4{color:#D4A017;margin:12px 0 4px;font-size:15px}.blts .card{background:#1b2a4a;border:1px solid #33497a;border-radius:12px;padding:12px;margin:0 0 12px}.blts .muted{color:#a9b8d6;font-size:12px}.blts table{width:100%;border-collapse:collapse;margin:4px 0;table-layout:auto}.blts td,.blts th{border:1px solid #33497a;padding:6px;text-align:left;vertical-align:top;background:#0f1a30;color:#fff;word-break:normal}.blts th{background:#22365e;color:#D4A017}.blts a{color:#D4A017}.blts svg{width:100%;height:auto;background:#0f1a30;border-radius:10px}.blts .tag{display:inline-block;background:#33497a;border-radius:6px;padding:1px 6px;margin:0 4px 0 0;font-size:12px}</style>';
}

function blts_events_html( $events, $limit ) {
	$events = array_slice( (array) $events, 0, $limit );
	if ( ! $events ) {
		return '<p class="muted">No activity in the last 90 days.</p>';
	}
	$h = '<table><tr><th>Date</th><th>Who</th><th>What</th></tr>';
	foreach ( $events as $e ) {
		$url   = blts_safe_link( $e['url'] ?? '' );
		$title = (string) ( $e['title'] ?? '' );
		$what  = esc_html( (string) ( $e['text'] ?? '' ) ) . ( $title ? ': ' . ( $url ? '<a href="' . esc_url( $url ) . '" target="_blank" rel="noopener">' . esc_html( $title ) . '</a>' : esc_html( $title ) ) : '' );
		$h    .= '<tr><td>' . esc_html( (string) ( $e['date'] ?? '' ) ) . '</td><td>' . esc_html( blts_who( $e['login'] ?? null ) ) . '</td><td>' . $what . '</td></tr>';
	}
	return $h . '</table>';
}

function blts_onboarding_html( $rows ) {
	if ( ! $rows ) {
		return '<p class="muted">No members yet.</p>';
	}
	$h = '<table><tr><th>Call sign</th><th>Onboarding</th><th>Next step</th></tr>';
	foreach ( $rows as $r ) {
		$total = (int) ( $r['total'] ?? 0 );
		$done  = (int) ( $r['done'] ?? 0 );
		$state = $total ? $done . ' of ' . $total . ' steps' : ( 'admin' === ( $r['role'] ?? '' ) ? 'Team admin' : 'No checklist' );
		$next  = $total && $done < $total ? (string) ( $r['next'] ?? '' ) : 'Done';
		$h    .= '<tr><td>' . esc_html( blts_who( $r['login'] ?? '' ) ) . '</td><td>' . esc_html( $state ) . '</td><td>' . esc_html( $next ) . '</td></tr>';
	}
	return $h . '</table>';
}

/** County map. $logins: GitHub logins to place. Signed-in members only. */
function blts_map_html( $logins ) {
	static $map = null;
	if ( null === $map ) {
		$map = json_decode( (string) file_get_contents( __DIR__ . '/assets/us-map.json' ), true );
	}
	if ( ! is_array( $map ) ) {
		return '';
	}
	$by_login = array_flip( blts_linked_users() );
	$people   = array();
	foreach ( array_unique( array_map( 'strtolower', $logins ) ) as $login ) {
		if ( isset( $by_login[ $login ] ) ) {
			$uid      = $by_login[ $login ];
			$people[] = array( blts_who( $login ), blts_county_key( (string) xprofile_get_field_data( BLTS_COUNTY_FIELD, $uid ) ) );
		}
	}
	$r   = blts_pins( $people, $map['counties'] );
	$svg = '<svg viewBox="0 0 975 610" role="img" aria-label="Team members by county"><path d="' . esc_attr( $map['nation'] ) . '" fill="#22365e"/><path d="' . esc_attr( $map['states'] ) . '" fill="none" stroke="#4a6396" stroke-width="1"/>';
	$list = '';
	foreach ( $r['pins'] as $p ) {
		list( $st, $county ) = explode( '|', $p['key'] );
		$label = ucwords( $county ) . ', ' . $st;
		$svg  .= '<circle cx="' . (int) $p['x'] . '" cy="' . (int) $p['y'] . '" r="7" fill="#D4A017" stroke="#0f1a30" stroke-width="2"><title>' . esc_html( $label . ': ' . implode( ', ', $p['names'] ) ) . '</title></circle>';
		$list .= '<li>' . esc_html( $label ) . ': ' . esc_html( implode( ', ', $p['names'] ) ) . '</li>';
	}
	$svg .= '</svg>';
	$note = $r['unplaced'] ? '<p class="muted">' . (int) $r['unplaced'] . ' member(s) not on the map yet (no "County, State" in My Districts).</p>' : '';
	return $svg . ( $list ? '<ul>' . $list . '</ul>' : '' ) . $note;
}

/** One team block. $full: signed-in view. */
function blts_team_html( $team, $full, $events_limit = 10 ) {
	$a     = blts_activity( $team['slug'] );
	$seats = count( (array) ( $a['onboarding'] ?? array() ) );
	$h     = '<div class="card"><h3>' . esc_html( $team['name'] ) . '</h3>';
	$h    .= '<p class="muted">' . esc_html( ucfirst( $team['level'] ) . ( $team['place'] ? ' · ' . $team['place'] : '' ) ) . ' · ' . (int) $seats . ' of ' . BLTS_SEAT_CAP . ' seats filled</p>';
	if ( $team['goal'] ) {
		$h .= '<p>' . esc_html( $team['goal'] ) . '</p>';
	}
	foreach ( $team['topics'] as $tp ) {
		$h .= '<span class="tag">' . esc_html( $tp ) . '</span>';
	}
	if ( ! $full ) {
		$counts = (array) ( $a['counts'] ?? array() );
		$total  = array_sum( array_map( 'intval', $counts ) );
		$h     .= '<p>' . (int) $total . ' team actions in the last 90 days. <a href="' . esc_url( 'https://github.com/' . $team['repo'] ) . '" target="_blank" rel="noopener">See the work on GitHub</a>.</p>';
		return $h . '</div>';
	}
	$h .= '<h4>Onboarding</h4>' . blts_onboarding_html( (array) ( $a['onboarding'] ?? array() ) );
	$h .= '<h4>Activity</h4>' . blts_events_html( $a['events'] ?? array(), $events_limit );
	$h .= '<p class="muted">Updated ' . esc_html( (string) ( $a['updated'] ?? '' ) ) . ' from <a href="' . esc_url( 'https://github.com/' . $team['repo'] ) . '" target="_blank" rel="noopener">GitHub</a>. Work happens there; this page is read-only.</p>';
	$h .= blts_refresh_button( $team['slug'] );
	return $h . '</div>';
}

function blts_logins( $team ) {
	return wp_list_pluck( (array) ( blts_activity( $team['slug'] )['onboarding'] ?? array() ), 'login' );
}

/** [blts_registry]: the national team registry. */
add_shortcode( 'blts_registry', function () {
	$teams = blts_teams();
	$full  = is_user_logged_in();
	$h     = blts_css() . '<div class="blts">';
	if ( ! $full ) {
		$h .= '<p class="muted">Members sign in to see call signs, onboarding, activity and the team map. The public sees counts only.</p>';
	}
	$all_logins = array();
	foreach ( $teams as $team ) {
		$h         .= blts_team_html( $team, $full, 10 );
		$all_logins = array_merge( $all_logins, blts_logins( $team ) );
	}
	if ( $full ) {
		$h .= '<div class="card"><h3>Members by county</h3>' . blts_map_html( $all_logins ) . '</div>';
	}
	return $h . '</div>';
} );

/* On a team's own group page (members only, since groups are private): its block, its map, and similar teams. */
add_action( 'bp_before_group_home_content', function () {
	if ( ! is_user_logged_in() || ! function_exists( 'bp_get_current_group_slug' ) ) {
		return;
	}
	$teams = blts_teams();
	$slug  = bp_get_current_group_slug();
	if ( ! isset( $teams[ $slug ] ) ) {
		return;
	}
	$team = $teams[ $slug ];
	$h    = blts_css() . '<div class="blts">' . blts_team_html( $team, true, 10 );
	$h   .= '<div class="card"><h3>Team map</h3>' . blts_map_html( blts_logins( $team ) ) . '</div>';
	$similar = blts_similar_slugs( $team, array_values( $teams ) );
	if ( $similar ) {
		$h .= '<h3>Similar teams</h3>';
		foreach ( $similar as $s ) {
			$h .= blts_team_html( $teams[ $s ], true, 5 );
		}
	}
	echo $h . '</div>'; // phpcs:ignore WordPress.Security.EscapeOutput -- built from escaped parts above.
} );

/*
 * Pre-fill the personal message on Profile > Invitations > Send Invites (0.1.1).
 * Only fills an empty box; the sender can still edit or clear it.
 */
function blts_default_invite_message() {
	$msg = "Here's your invitation to BlueprintLiberty.com, the home of our Runtime Republic teams.\n\n"
		. "When you sign up:\n"
		. "1. Use your call sign as your username. It shows on team lists instead of your real name, and it can't be changed later.\n"
		. "2. After you sign in, open Profile > Edit > My Districts and put your GitHub username in the \"GitHub username\" box. That's how the site adds you to your team's private group each night.\n"
		. "3. While you're there, add your county and state (for example: Sedgwick County, KS) and your district numbers from your state's voter lookup (in Kansas: myvoteinfo.voteks.org/VoterView, then Districts). Your profile never shows them; signed-in members see your call sign on a county map only.\n\n"
		. "Questions? Reply to the person who invited you.";
	return apply_filters( 'blts_default_invite_message', $msg );
}

add_action( 'wp_footer', function () {
	if ( ! function_exists( 'bp_is_user' ) || ! bp_is_user() || ! bp_is_current_action( 'send-invites' ) ) {
		return;
	}
	$sender = wp_get_current_user();
	$msg    = blts_default_invite_message() . "\n\n" . ( $sender && $sender->exists() ? $sender->display_name : '' );
	?>
	<script>
	(function () {
		var t = document.querySelector('#buddypress textarea[name="content"]');
		if (t && !t.value.trim()) { t.value = <?php echo wp_json_encode( $msg ); ?>; }
	})();
	</script>
	<?php
} );
