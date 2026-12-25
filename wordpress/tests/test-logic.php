<?php
require __DIR__ . '/../blueprint-liberty-team-sync/includes/logic.php';
$fail = 0;
function check( $name, $ok ) { global $fail; echo ( $ok ? 'ok   ' : 'FAIL ' ) . $name . "\n"; if ( ! $ok ) { $fail++; } }

$listing = array(
	array( 'type' => 'file', 'name' => 'FAIRTaxFrank.md' ),
	array( 'type' => 'file', 'name' => 'jhodges07.md' ),
	array( 'type' => 'dir',  'name' => 'test' ),
	array( 'type' => 'file', 'name' => 'README.md' ),
	array( 'type' => 'file', 'name' => '../evil.md' ),
	array( 'type' => 'file', 'name' => 'notes.txt' ),
);
check( 'logins: files only, lower case, no README, no dirs, no odd names', blts_logins_from_listing( $listing ) === array( 'fairtaxfrank', 'jhodges07' ) );
check( 'logins: bad input gives empty list', blts_logins_from_listing( 'nope' ) === array() );

// user 1 = James (admin), 2 = Frank (linked, not yet in group), 3 = in group but left GitHub, 4 = in group, no GitHub username set.
$plan = blts_plan( array( 'fairtaxfrank', 'jhodges07' ), array( 1 => 'jhodges07', 2 => 'FAIRTaxFrank', 3 => 'oldmember' ), array( 1, 3, 4 ), array( 1 ) );
check( 'plan: adds the linked GitHub member', $plan['add'] === array( 2 ) );
check( 'plan: removes members not on GitHub, keeps admins', $plan['remove'] === array( 3, 4 ) );
check( 'plan: count after sync', $plan['after'] === 2 );
check( 'plan: no one unmatched', $plan['unmatched'] === 0 );

$roster = array();
$linked = array();
for ( $i = 1; $i <= 14; $i++ ) { $roster[] = 'm' . $i; $linked[ $i ] = 'm' . $i; }
$big = blts_plan( $roster, $linked, array(), array() );
check( 'plan: flags over the 13-seat cap', $big['over_cap'] === true );

exit( $fail ? 1 : 0 );
