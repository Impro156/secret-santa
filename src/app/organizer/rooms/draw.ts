import { randomInt } from "node:crypto";

export function makeSecretSantaDraw(participantIds: string[], exclusions: Set<string>, groups?: Map<string, string | null>, avoidSameGroup = false) {
  if (participantIds.length < 2) return null;

  function shuffle<T>(items: T[]) {
    for (let index = items.length - 1; index > 0; index -= 1) {
      const swap = randomInt(index + 1);
      [items[index], items[swap]] = [items[swap], items[index]];
    }
    return items;
  }

  const givers = shuffle([...participantIds]);
  const validRecipients = new Map<string, string[]>();
  for (const giver of givers) {
    validRecipients.set(giver, shuffle(participantIds.filter((recipient) =>
      recipient !== giver && !exclusions.has(`${giver}:${recipient}`) &&
      !(avoidSameGroup && groups?.get(giver) && groups.get(giver) === groups.get(recipient)),
    )));
  }

  const giverByRecipient = new Map<string, string>();
  function assign(giver: string, visited: Set<string>): boolean {
    for (const recipient of validRecipients.get(giver) ?? []) {
      if (visited.has(recipient)) continue;
      visited.add(recipient);
      const previousGiver = giverByRecipient.get(recipient);
      if (previousGiver === undefined || assign(previousGiver, visited)) {
        giverByRecipient.set(recipient, giver);
        return true;
      }
    }
    return false;
  }

  for (const giver of givers) {
    if (!assign(giver, new Set())) return null;
  }

  const recipientByGiver = Object.fromEntries(participantIds.map((id) => [id, ""]));
  for (const [recipient, giver] of giverByRecipient) recipientByGiver[giver] = recipient;
  return recipientByGiver;
}
