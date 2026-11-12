import type { AppSyncAuthorizerFilterInput, AppSyncAuthorizerRequest } from '@latcher/appsync';
import { Authorized, Denied } from '@latcher/appsync';
import { logger } from '@latcher/base';

import { AGENT_ROLE, findGrant } from '../utils/constants.js';

// Only an agent takes the admin route. A customer naming the same operation falls through to the
// route below it and is held to the ordinary grant.
export function isAgentToken({ event }: AppSyncAuthorizerFilterInput): boolean {
  return findGrant(event.authorizationToken)?.role === AGENT_ROLE;
}

export async function authoriseAdminOperation({ authorizationToken, operationName }: AppSyncAuthorizerRequest) {
  const grant = findGrant(authorizationToken);
  if (!grant) return Denied({ ttlOverride: 0 });

  logger.info({ message: 'Admin operation authorised', operationName, token: authorizationToken });

  return Authorized({
    resolverContext: { role: grant.role, actorId: grant.actorId, admin: 'true' },
    ttlOverride: 0,
  });
}
