# The Discord server and the privacy notice

The privacy notice (/privacy, section "Unser Discord-Server"; German is the original, `lib/legal-pages.test.js` pins it word for word) makes statements about the MetaBlend Discord server and its bot. They hold only while the server and the bot are as this page describes them. The bot is not in this repository.

**Change the server's roles or channels, or the bot, and the notice changes first:** German, then the twelve translations, then the deploy, then the server or the bot.

**Giving a moderator access to tickets, transcripts, reports or the log needs a privacy notice update first** (owner, 2026-12-11). The notice says that moderators see only the public channels.

## What the notice says, and what must hold for it

| The notice says | What must hold |
|---|---|
| Moderators see only the public channels. Tickets, their transcripts, reports and the log are seen only by us | No role but Developer can view the Tickets category and its ticket channels, `support-transcripts`, `bot-logs` and `support-inbox`. The bot gives a new ticket channel to its creator and to the Developer role, to no other role |
| A ticket's transcript holds time, display name, text and the names of attached files; deleted after 90 days, earlier on request | The bot's transcript on closing, its daily deletion after 90 days, `/transcript-delete` |
| On our computer the bot keeps for a ticket only the channel, the Discord ID, the topic and the times, and deletes the entry about 25 hours after closing at the latest | The bot's table `tickets`: the entry goes at the first hourly check at least 24 hours after the ticket was opened (it counts toward the daily limit), so between the closing and about 25 hours after it (the Bot session's plan, 2026-12-11) |
| `/report` sends us the link and a reason; we see who reported, moderators and members do not | The report goes to `support-inbox` only; the bot's answer to the member is visible to that member alone |
| `/weather`, `/peak` and `/compare` send only the place to metablend.app | The bot asks the site's public addresses from its own machine, with its own User-Agent |
| The log records who opened or closed a ticket, who switched the role for notices, who reached a limit, who ran which moderation command | The bot's lines in `bot-logs` |
| The log's entries and all reports are deleted after 90 days | The bot deletes every message older than 90 days in `bot-logs` and `support-inbox`, once a day, so a message goes between its day 90 and day 91 (the Bot session's plan, 2026-12-11; from bot 1.8.0) |
| The bot evaluates messages only in ticket channels, at the moment a ticket is closed | No Server Messages intent; where the bot fetches message lists elsewhere it uses only their ids |
| The bot runs on our own computer in Austria | The container on the owner's own machine; it connects outwards only |
| Discord Netherlands BV is responsible for people in the European Economic Area; standard contractual clauses and the EU-US Data Privacy Framework | Discord's privacy policy as read on 2026-12-11 (effective 15 December 2026); read it again when Discord changes it |

## State on 11 December 2026 (bot 1.7.0): the section must not go live yet

Two statements of the notice are not true of the bot as it is. The branch with the section waits for both, which bot 1.8.0 is to bring; it stays local until that version runs on the owner's machine:

1. **Tickets.** The bot gives every new ticket channel to the Moderator role as well as to Developer (its `STAFF` roles), and lets a Moderator close tickets. The notice says moderators have no access to tickets.
2. **90 days for the log and the reports.** Nothing deletes `bot-logs` or `support-inbox`.

To check by hand in Discord before the section goes live (Server Settings, Roles, "View Server As Role", the Moderator role): `support-inbox`, `bot-logs`, `support-transcripts` and the Tickets category are not visible. The bot itself only checks that @everyone cannot see `bot-logs` and `support-transcripts`; it does not check `support-inbox` at all, and it does not check the Moderator role anywhere.
