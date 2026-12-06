export async function api(path, { method = 'GET', data } = {}) {
  let res;
  try {
    res = await fetch(path, {
      method,
      headers: data ? { 'Content-Type': 'application/json' } : undefined,
      body: data ? JSON.stringify(data) : undefined,
    });
  } catch {
    throw new Error('שגיאת רשת - בדקו את החיבור לאינטרנט ונסו שוב');
  }
  if (res.status === 401 && typeof window !== 'undefined') {
    window.location.href = '/login';
    throw new Error('נדרשת התחברות');
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `שגיאה (${res.status})`);
  return json;
}
