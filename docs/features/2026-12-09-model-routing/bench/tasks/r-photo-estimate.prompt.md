You are working in a snapshot of the source repository of `photo-backup` (no git history): a small app that backs up a Google Photos library to a home server's SSD by driving Google's website, with a controller that shows progress on a control page. Its `README.md` describes how it works and how to run its tests (`python3 -m unittest discover -s tests`; run only that, not the Docker checks). There is no device, no network and no Google account available here.

The owner reports:

> Yesterday you've released a fix to `photo-backup` so it measures estimated time correctly. It broke estimates and now even the percentage is wrong. It's 100% when files are still being downloaded, says "under a minute" and the count is always the same between downloaded and total

He attached a screenshot of the control page during a full scan: the progress bar is full, the line under it reads "About 100% · 49,283 of ~49,283 items checked", and on the right "about under a minute left, plus any new photos it finds". The current-item line above it shows a photo being saved (taken 2013-04-19).

Fix it. Make the change in the workspace and write `ANSWER.md` summarising what you did and why.
