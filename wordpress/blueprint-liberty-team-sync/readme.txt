=== Blueprint Liberty Team Sync ===
Version: 0.2.1

Copies the Team-America GitHub roster (members/ folder) into the private BuddyPress "Team America" group each night (3:17 AM site time).

* GitHub is the source of truth. Change membership there; the site follows.
* Members are matched by the private "GitHub username" profile field (My Districts, "Only Me").
* Group admins are never removed. If the roster would put the team over 13 seats, no one is added and the log says so.
* If GitHub can't be read or the roster comes back empty, nothing changes.
* Logs keep counts only, under Tools > Team Sync, with a Run now button.

Install: Plugins > Add New > Upload Plugin > choose blueprint-liberty-team-sync.zip > Install > Activate.

0.1.1: Pre-fills the personal message on Profile > Invitations > Send Invites (only when the box is empty; editable).

0.2.0: National team registry.
* Reads approved team files from GitHub (teams/<slug>.json). A merged pull request is the approval; the site then creates that team's private group by itself and copies its members each night.
* [blts_registry] shortcode: every team's name, level, place, goal and seat count. Signed-in members also see call signs, each member's onboarding steps, the GitHub work log (newest 10) and a map of members by county. The public sees counts only.
* On a team's own group page (members only): its onboarding, work log, team map, and similar teams (shared topic tag, or same level and place) with their newest 5 activities.
* Adds a private "County, State" box to My Districts. The map pins at county centers only, never closer.
* Read-only: only site admins can invite to groups or see join buttons; membership comes from GitHub. Tools > Team Sync warns if Activity or Messages is turned on.
* Activity refreshes hourly from each team's data/activity.json (built by the team-card bot). GitHub usernames become call signs only on the site, only for signed-in members.
* Map shapes: us-atlas 3 (U.S. Census cartographic boundaries), bundled; no outside map service is called.

0.2.1: "Refresh from GitHub" button under each team's activity (signed-in members; once a minute per team). Reads the activity file fresh from the GitHub API, then clears that page's SiteGround cache. GitHub's automatic bot now shows as "Team bot."
