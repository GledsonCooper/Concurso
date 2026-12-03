/** Busca todas as linhas paginando de 1000 em 1000 (limite padrão do Supabase). */
export async function fetchAll<T>(
  query: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<{ data: T[] }> {
  const size = 1000;
  const all: T[] = [];
  for (let from = 0; ; from += size) {
    const { data, error } = await query(from, from + size - 1);
    if (error || !data) break;
    all.push(...data);
    if (data.length < size) break;
  }
  return { data: all };
}
