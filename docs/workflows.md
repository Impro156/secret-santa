# Organizer and participant workflows

## Organizer

1. Create or sign in to an organizer account.
2. Create a room with name, date, budget/currency, optional instructions, and a room PIN.
3. Create an invitation and distribute its private link with the room PIN through the organizer’s preferred channel.
4. Review participant count and wishlist completion. Add directed exclusions where needed. Exclusions mean the giver may not be assigned that recipient.
5. Generate a draw preview. If the exclusions make a full assignment impossible, revise them and retry. A preview is not published to participants.
6. Reroll as needed while the room remains unlocked. Lock only after the roster and rules are final.
7. Participants reveal privately from their own session. The organizer may inspect the complete mapping in the room dashboard.
8. Mark the room complete after the exchange. Before lock, organizers can remove participants, revoke invites, or reset the room; destructive operations require confirmation in the UI.

## Participant

1. Open the organizer’s invite link, enter the room PIN and a nickname, and join.
2. The browser exchanges the invite for a participant session cookie; the bearer token is not exposed to page scripts after exchange.
3. Review the room details and save a wishlist. Update the nickname and wishlist until the organizer locks the draw.
4. After lock, open the private reveal view to see only the assigned recipient and that recipient’s wishlist. The browser never receives the full draw mapping.

## State transitions

Rooms move from open to locked and then completed. A locked draw cannot be edited or rerolled. Reset is an organizer-only lifecycle operation that removes the prior participant/draw state and returns the room to open. Invite revocation blocks future joins using that invite. Participant removal invalidates the participant’s access and is permitted only before the draw is locked.

## UI behavior

Forms show pending and validation states; critical lifecycle actions ask for confirmation. Draw reveal includes a reduced-motion-friendly animation. Core pages are responsive and support keyboard-operable native form controls. Mobile layout, keyboard navigation, and reduced-motion settings should be included in the release smoke review.
