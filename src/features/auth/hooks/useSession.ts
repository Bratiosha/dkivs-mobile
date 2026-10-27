import { useAuthStore } from "../store";

/**
 * Grąžina prisijungusio naudotojo sesiją. Naudoti tik ekranuose,
 * kurie yra (app) grupėje — ten sesija visada egzistuoja.
 */
export function useSession() {
  const session = useAuthStore((s) => s.session);
  if (!session) {
    throw new Error("useSession naudojamas be aktyvios sesijos");
  }
  return session;
}
