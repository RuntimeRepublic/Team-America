<?php
/**
 * Plugin Name: Blueprint Liberty Team Sync
 * Description: Each night, copies team membership from the public Team-America GitHub repo (members/ folder) into the private BuddyPress "Team America" group. GitHub is the source of truth. Counts only in logs; no names leave the site.
 * Version: 0.1.1
 * Author: Lean Office Pro LLC for Runtime Republic
 * Requires Plugins: buddypress
 * License: GPL-2.0-or-later
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

require_once __DIR__ . '/includes/logic.php';

const BLTS_GROUP_SLUG   = 'team-america';
const BLTS_MEMBERS_API  = 'https://api.github.com/repos/RuntimeRepublic/Team-America/contents/members?ref=main';
const BLTS_FIELD_NAME   = 'GitHub username';
const BLTS_SEAT_CAP     = 13;
const BLTS_CRON_HOOK    = 'blts_nightly_sync';
const BLTS_LOG_OPTION   = 'blts_last_run';

register_activation_hook( __FILE__, function () {
	if ( ! wp_next_scheduled( BLTS_CRON_HOOK ) ) {
		// 3:17 AM site time tomorrow, then daily.
		$t = strtotime( 'tomorrow 03:17', current_time( 'timestamp' ) ) - ( (int) get_option( 'gmt_offset' ) * HOUR_IN_SECONDS );
		wp_schedule_event( $t, 'daily', BLTS_CRON_HOOK );
	}
} );

register_deactivation_hook( __FILE__, function () {
	wp_clear_scheduled_hook( BLTS_CRON_HOOK );
} );

add_action( BLTS_CRON_HOOK, 'blts_run_sync' );

/** Map of user_id => lower-case GitHub login, from the private "GitHub username" profile field. */
function blts_linked_users() {
	global $wpdb;
	$bp = buddypress();
	$field_id = (int) $wpdb->get_var( $wpdb->prepare( "SELECT id FROM {$bp->profile->table_name_fields} WHERE name = %s AND parent_id = 0 LIMIT 1", BLTS_FIELD_NAME ) );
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

/** Run one sync. Returns the log entry. */
function blts_run_sync() {
	$log = array( 'time' => current_time( 'mysql' ), 'ok' => false );

	if ( ! function_exists( 'groups_get_id' ) ) {
		$log['error'] = 'BuddyPress Groups is not active.';
		update_option( BLTS_LOG_OPTION, $log, false );
		return $log;
	}
	$group_id = (int) groups_get_id( BLTS_GROUP_SLUG );
	if ( ! $group_id ) {
		$log['error'] = 'Group "' . BLTS_GROUP_SLUG . '" not found.';
		update_option( BLTS_LOG_OPTION, $log, false );
		return $log;
	}

	$res = wp_remote_get( BLTS_MEMBERS_API, array(
		'timeout' => 20,
		'headers' => array( 'Accept' => 'application/vnd.github+json', 'User-Agent' => 'BlueprintLiberty-TeamSync' ),
	) );
	if ( is_wp_error( $res ) || 200 !== (int) wp_remote_retrieve_response_code( $res ) ) {
		$log['error'] = 'Could not read the GitHub roster; nothing changed.';
		update_option( BLTS_LOG_OPTION, $log, false );
		return $log;
	}
	$roster = blts_logins_from_listing( json_decode( wp_remote_retrieve_body( $res ), true ) );
	if ( empty( $roster ) ) {
		// Never empty a team because of a bad read.
		$log['error'] = 'GitHub roster came back empty; nothing changed.';
		update_option( BLTS_LOG_OPTION, $log, false );
		return $log;
	}

	$members = groups_get_group_members( array( 'group_id' => $group_id, 'per_page' => 200, 'exclude_admins_mods' => false, 'group_role' => array( 'admin', 'mod', 'member' ) ) );
	$current = array_map( 'intval', wp_list_pluck( (array) ( $members['members'] ?? array() ), 'ID' ) );
	$admins  = array_map( 'intval', wp_list_pluck( (array) groups_get_group_admins( $group_id ), 'user_id' ) );

	$plan = blts_plan( $roster, blts_linked_users(), $current, $admins, BLTS_SEAT_CAP );

	$added = 0;
	if ( ! $plan['over_cap'] ) {
		foreach ( $plan['add'] as $uid ) {
			if ( groups_join_group( $group_id, $uid ) ) {
				$added++;
			}
		}
	}
	$removed = 0;
	foreach ( $plan['remove'] as $uid ) {
		if ( groups_remove_member( $uid, $group_id ) || groups_leave_group( $group_id, $uid ) ) {
			$removed++;
		}
	}

	$log = array(
		'time'          => current_time( 'mysql' ),
		'ok'            => true,
		'roster'        => count( $roster ),
		'added'         => $added,
		'removed'       => $removed,
		'seats'         => $plan['after'],
		'over_cap'      => $plan['over_cap'],
		'not_on_site'   => $plan['unmatched'],
		'note'          => $plan['over_cap'] ? 'Over the 13-seat cap: no one was added. A co-lead needs to look.' : '',
	);
	update_option( BLTS_LOG_OPTION, $log, false );
	return $log;
}

/* Tools > Team Sync: last run (counts only) and a Run now button. Admins only. */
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
	echo '<p>Copies the Team-America GitHub roster (members/ folder) into the private <b>Team America</b> group each night. GitHub is the source of truth. Group admins are never removed. Members are matched by the private "GitHub username" profile field.</p>';
	echo '<p>Next run: ' . ( $next ? esc_html( wp_date( 'Y-m-d H:i', $next ) ) : 'not scheduled (deactivate and reactivate the plugin)' ) . '</p>';
	echo '<h2>Last run</h2><table class="widefat" style="max-width:520px"><tbody>';
	foreach ( (array) $log as $k => $v ) {
		echo '<tr><th>' . esc_html( $k ) . '</th><td>' . esc_html( is_bool( $v ) ? ( $v ? 'yes' : 'no' ) : (string) $v ) . '</td></tr>';
	}
	if ( empty( $log ) ) {
		echo '<tr><td>No run yet.</td></tr>';
	}
	echo '</tbody></table><form method="post" style="margin-top:12px">';
	wp_nonce_field( 'blts_run' );
	echo '<button class="button button-primary" name="blts_run" value="1">Run now</button></form></div>';
}

/*
 * Pre-fill the personal message on Profile > Invitations > Send Invites (0.1.1).
 * Only fills an empty box; the sender can still edit or clear it.
 */
function blts_default_invite_message() {
	$msg = "Here's your invitation to BlueprintLiberty.com, the home of our Runtime Republic teams.\n\n"
		. "When you sign up:\n"
		. "1. Use your call sign as your username. It shows on team lists instead of your real name, and it can't be changed later.\n"
		. "2. After you sign in, open Profile > Edit > My Districts and put your GitHub username in the \"GitHub username\" box. That's how the site adds you to your team's private group each night.\n"
		. "3. While you're there, add your district numbers from your state's voter lookup (in Kansas: myvoteinfo.voteks.org/VoterView, then Districts). Only you can see them.\n\n"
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
