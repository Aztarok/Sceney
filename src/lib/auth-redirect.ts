export function accountDestination(value: unknown) {
  return value === "/playlists" ? "/playlists" : "/studio";
}

export function authDestination(value: string | null) {
  return value === "/reset-password" ? "/reset-password" : accountDestination(value);
}
