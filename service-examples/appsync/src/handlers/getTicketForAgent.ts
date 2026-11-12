import type { AppSyncResolverFilterInput, AppSyncResolverRequest } from '@latcher/appsync';
import { isObject, logger } from '@latcher/base';

import { AGENT_ROLE } from '../utils/constants.js';
import type { TTicketId } from '../utils/schemas.js';
import { findTicket, type Ticket } from '../utils/supportDesk.js';

// The role comes from the authorizer's `resolverContext`, which AppSync copies onto `identity`.
export function hasAgentRole(identity: unknown): boolean {
  const resolverContext = isObject(identity) ? identity.resolverContext : undefined;

  return isObject(resolverContext) && resolverContext.role === AGENT_ROLE;
}

export function isAgent({ event }: AppSyncResolverFilterInput): boolean {
  return hasAgentRole(event.identity);
}

export async function getTicketForAgent({
  arguments: args,
}: AppSyncResolverRequest<{ arguments: TTicketId }>): Promise<Ticket | null> {
  const ticket = findTicket(args.id);

  logger.info({ message: 'Ticket read by agent', ticketId: args.id, found: Boolean(ticket) });

  return ticket ?? null;
}
