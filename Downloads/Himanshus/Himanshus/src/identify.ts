import {
  Contact,
  findMatchingContacts,
  findCluster,
  insertContact,
  makeSecondary,
} from "./db";

export interface IdentifyResponse {
  contact: {
    primaryContatctId: number;
    emails: string[];
    phoneNumbers: string[];
    secondaryContactIds: number[];
  };
}

function resolvePrimary(contacts: Contact[]): Contact {
  let primary: Contact | null = null;

  for (const contact of contacts) {
    if (contact.linkPrecedence === "primary") {
      if (primary === null) {
        primary = contact;
      } else if (contact.createdAt < primary.createdAt) {
        primary = contact;
      }
    }
  }

  // Fallback To Oldest Contact If No Primary Was Found
  if (primary === null) {
    for (const contact of contacts) {
      if (primary === null || contact.createdAt < primary.createdAt) {
        primary = contact;
      }
    }
  }

  return primary as Contact;
}

async function collectCluster(matched: Contact[]): Promise<Contact[]> {
  const primaryIdSet = new Set<number>();

  for (const contact of matched) {
    if (contact.linkPrecedence === "primary") {
      primaryIdSet.add(contact.id);
    } else if (contact.linkedId !== null) {
      primaryIdSet.add(contact.linkedId);
    }
  }

  const contactsById = new Map<number, Contact>();

  for (const contact of matched) {
    contactsById.set(contact.id, contact);
  }

  for (const primaryId of primaryIdSet) {
    const clusterRows = await findCluster(primaryId);
    for (const row of clusterRows) {
      contactsById.set(row.id, row);
    }
  }

  return Array.from(contactsById.values());
}

function buildResponse(cluster: Contact[], primary: Contact): IdentifyResponse {
  const emails = new Set<string>();
  const phones = new Set<string>();
  const secondaryIds: number[] = [];

  // Primary Contact Values Go First
  if (primary.email !== null) {
    emails.add(primary.email);
  }
  if (primary.phoneNumber !== null) {
    phones.add(primary.phoneNumber);
  }

  for (const contact of cluster) {
    if (contact.id === primary.id) {
      continue;
    }

    secondaryIds.push(contact.id);

    if (contact.email !== null) {
      emails.add(contact.email);
    }
    if (contact.phoneNumber !== null) {
      phones.add(contact.phoneNumber);
    }
  }

  return {
    contact: {
      primaryContatctId: primary.id,
      emails: Array.from(emails),
      phoneNumbers: Array.from(phones),
      secondaryContactIds: secondaryIds,
    },
  };
}

export async function identify(
  email: string | null,
  phoneNumber: string | null
): Promise<IdentifyResponse> {
  const matched = await findMatchingContacts(email, phoneNumber);

  if (matched.length === 0) {
    const newId = await insertContact(email, phoneNumber, null, "primary");
    const emails: string[] = email !== null ? [email] : [];
    const phones: string[] = phoneNumber !== null ? [phoneNumber] : [];
    return {
      contact: {
        primaryContatctId: newId,
        emails,
        phoneNumbers: phones,
        secondaryContactIds: [],
      },
    };
  }

  let cluster = await collectCluster(matched);
  const primary = resolvePrimary(cluster);

  for (const contact of cluster) {
    if (contact.linkPrecedence === "primary" && contact.id !== primary.id) {
      await makeSecondary(contact.id, primary.id);
    }
  }

  const emailIsNew = email !== null && cluster.every((c) => c.email !== email);
  const phoneIsNew = phoneNumber !== null && cluster.every((c) => c.phoneNumber !== phoneNumber);

  if (emailIsNew || phoneIsNew) {
    await insertContact(email, phoneNumber, primary.id, "secondary");
    cluster = await collectCluster(await findMatchingContacts(email, phoneNumber));
  }

  const finalPrimary = resolvePrimary(cluster);
  return buildResponse(cluster, finalPrimary);
}
