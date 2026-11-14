const WITHDRAWN_PROGRAMME = 'msc-withdrawn';

export function isWithdrawn(userAttributes: Record<string, string | undefined>): boolean {
  return userAttributes['custom:programme'] === WITHDRAWN_PROGRAMME;
}
