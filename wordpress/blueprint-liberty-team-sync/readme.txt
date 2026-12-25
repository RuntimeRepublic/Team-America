=== Blueprint Liberty Team Sync ===
Version: 0.1.0

Copies the Team-America GitHub roster (members/ folder) into the private BuddyPress "Team America" group each night (3:17 AM site time).

* GitHub is the source of truth. Change membership there; the site follows.
* Members are matched by the private "GitHub username" profile field (My Districts, "Only Me").
* Group admins are never removed. If the roster would put the team over 13 seats, no one is added and the log says so.
* If GitHub can't be read or the roster comes back empty, nothing changes.
* Logs keep counts only, under Tools > Team Sync, with a Run now button.

Install: Plugins > Add New > Upload Plugin > choose blueprint-liberty-team-sync.zip > Install > Activate.

0.1.1: Pre-fills the personal message on Profile > Invitations > Send Invites (only when the box is empty; editable).
