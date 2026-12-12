# The Discord server and the privacy notice

The privacy notice (/privacy, section "Unser Discord-Server"; German is the original, `lib/legal-pages.test.js` pins it word for word) makes statements about the MetaBlend Discord server and its bot. They hold only while the server and the bot are as this page describes them. The bot is not in this repository.

**Change the server's roles or channels, or the bot, and the notice changes first:** German, then the twelve translations, then the deploy, then the server or the bot.

**Giving a moderator access to tickets, transcripts, reports or the log needs a privacy notice update first** (owner, 2026-12-11). The notice says that moderators see only the public channels.

## What the notice says, and what must hold for it

| The notice says | What must hold |
|---|---|
| Moderators see only the public channels. Tickets, their transcripts, reports and the log are seen only by us | No role but Developer can view the Tickets category and its ticket channels, `support-transcripts`, `bot-logs` and `support-inbox`. The bot gives a new ticket channel to its creator and to the Developer role, to no other role |
| A ticket's transcript holds time, display name, text and the names of attached files. The text file and one line beside it (who opened and closed the ticket, when, and the topic) are deleted after 90 days, earlier on request | On closing the bot posts the transcript with its summary line to `support-transcripts` and the same line to `support-inbox`. Its daily deletions after 90 days remove both. **On a request:** `/transcript-delete` removes the member's posts in `support-transcripts` only; the line in `support-inbox` is deleted by hand |
| On our computer the bot keeps for a ticket only the channel, the Discord ID, the topic and the times, and deletes the entry 25 hours after closing at the latest | The bot's table `tickets`: `prune` deletes a closed ticket's entry once 24 hours have passed since the ticket was **opened** (until then it counts toward the daily limit), and the sweep that calls it runs at the bot's start and then once an hour. A ticket is closed after it was opened, so the entry goes no later than 25 hours after the closing, and within the hour for a ticket that was open a day or longer (bot 1.8.0's code, read 2026-12-12). The bound holds while the bot runs: after a stop, or an hour in which the database refused the delete, the entry goes at the next sweep |
| `/report` sends us the link and a reason; we see who reported, moderators and members do not | The report goes to `support-inbox` only; the bot's answer to the member is visible to that member alone |
| `/weather`, `/peak` and `/compare` send only the place to metablend.app | The bot asks the site's public addresses from its own machine, with its own User-Agent |
| The log records who opened or closed a ticket, who switched the role for notices, who reached a limit, who ran which moderation command | The bot's lines in `bot-logs` |
| The log's entries and all reports are deleted after 90 days | The bot deletes every message older than 90 days in `bot-logs` and `support-inbox`, once a day, so a message goes between its day 90 and day 91 (bot 1.8.0: `LOG_DAYS = 90`, at most 500 messages per channel a day, so a channel that got more than 500 messages a day would fall behind) |
| The bot evaluates messages only in ticket channels, at the moment a ticket is closed | The bot reads message text only from a ticket channel, when it writes the transcript; where it fetches message lists elsewhere (the 90-day deletions among them) it uses only their ids and dates |
| The bot runs on our own computer in Austria | The container on the owner's own machine; it connects outwards only |
| Discord Netherlands BV is responsible for people in the European Economic Area; standard contractual clauses and the EU-US Data Privacy Framework | Discord's privacy policy as read on 2026-12-11 (effective 15 December 2026); read it again when Discord changes it |

## State on 12 December 2026: bot 1.8.0

Bot 1.8.0 runs on the owner's machine since 12 December 2026, about 13:39 CET (owner). It brought the two things the section waited for:

1. **Tickets.** A new ticket channel goes to its creator and to the Developer role, to no other role (`STAFF = ("developer",)`); a Moderator can neither see nor close a ticket.
2. **90 days for the log and the reports.** The daily deletion in `bot-logs` and `support-inbox`.

Every statement of the section was checked against that version's README and code on 12 December 2026; the table above holds the result. The bot posts transcripts, summaries, reports and log lines only while no role but Developer and its own can see the channel it posts to, and skips the post otherwise.

To check by hand in Discord after any change of roles or channels (Server Settings, Roles, "View Server As Role", the Moderator role): `support-inbox`, `bot-logs`, `support-transcripts` and the Tickets category are not visible.
