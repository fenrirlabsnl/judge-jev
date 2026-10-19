# Lessons

## An unseen answer is not a go-ahead

**What happened (2026-10-16):** I asked which kind of dev container was wanted. The tool reported that the user had replied with a message, but the message wasn't visible. I picked "Both" and started building; the user stopped me because their reply was a question ("is the app service the best approach?").

**Rule:** When a question's answer doesn't come through, don't fall back to a default. Ask again in plain text, and answer any question the user may have asked, before building.

## Removing a control needs its own yes

**What happened (2026-10-16):** Asked whether to move the step navigation and delete to the top bar, I recommended moving delete, keeping Next in the footer, and removing Back. The user said "Yes", and Back was removed; they then asked for it back.

**Rule:** When a proposal bundles a removal with other changes, list the removal as a separate item and get an explicit yes for it, or keep the control and offer the removal as a follow-up. A "yes" to a bundle is not a yes to every deletion in it.

## Dialog submit goes at the bottom

**What happened (2026-10-16):** Asked for "a tick to create, an x in the right" on the category dialog, I put both in a header toolbar. The user wanted the tick at the bottom.

**Rule:** In dialogs, close (X) sits top-right on its own; the submit/confirm action goes at the bottom of the form, after the fields. Ask if a request's placement is ambiguous rather than grouping actions by default.

**Also (2026-10-16):** Moving Judge into the submission card, I put it straight under the content; the user wanted it at the bottom of the card. In a card that fills the window, "bottom" means pinned to the card's foot (`margin-top: auto` in a flex column), not just after the last field.
